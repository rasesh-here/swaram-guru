import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {migrate} from 'drizzle-orm/pglite/migrator';
import {schema,user} from '../server/db/schema.ts';
import {createRepository} from '../server/db/repository.ts';
import {createAuth} from '../server/auth.ts';
import {createApp} from '../server/app.ts';
const origin='http://localhost:5180';
test('PostgreSQL migrations, isolation, duplicate attempts and atomic quotas',async()=>{
  const client=new PGlite();const db=drizzle(client,{schema});
  try{
    await migrate(db,{migrationsFolder:'./drizzle'});
    await db.insert(user).values([{id:'a',name:'A',email:'a@example.test'},{id:'b',name:'B',email:'b@example.test'}]);
    const repo=createRepository(db),p=await repo.getProfile('a');
    await repo.saveProfile('a',{...p,goal:'steady voice',saHz:220,passingAttempts:1});
    assert.equal((await repo.getProfile('a')).goal,'steady voice');assert.equal((await repo.getProfile('a')).passingAttempts,1);assert.equal((await repo.getProfile('b')).passingAttempts,0);assert.equal((await repo.getProfile('b')).goal,'');
    const attempt={clientAttemptId:'00000000-0000-4000-8000-000000000001',exerciseId:'hold-sa' as const,result:{status:'retry' as const,reason:'insufficient_signal' as const}};
    assert.equal(await repo.saveAttempt('a',attempt),true);assert.equal(await repo.saveAttempt('a',attempt),false);
    assert.equal((await repo.history('a')).length,1);assert.equal((await repo.history('b')).length,0);
    assert.equal(await repo.reserveTurn('a',1,2),true);assert.equal(await repo.reserveTurn('a',1,2),false);
    assert.equal(await repo.reserveTurn('b',1,2),true);assert.equal(await repo.reserveTurn('b',1,2),false);
  }finally{await client.close()}
});
test('real Better Auth account flow and protected Hono routes with embedded PostgreSQL',async()=>{
  const client=new PGlite();const db=drizzle(client,{schema});
  try{
    await migrate(db,{migrationsFolder:'./drizzle'});
    const auth=createAuth(db,{secret:'local-integration-test-only-1234567890abcdef',baseURL:origin,trustedOrigins:[origin],allowSignUp:true});
    const app=createApp({auth,repo:createRepository(db),origins:[origin],perUserTurns:2,globalTurns:4,signUpEnabled:true});
    assert.equal((await (await app.request(origin+"/api/status")).json()).signUpEnabled,true);
    const unauth=await app.request(origin+'/api/guru/profile');assert.equal(unauth.status,401);
    const signup=await app.request(origin+'/api/auth/sign-up/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({name:'Fixture User',email:'fixture@example.test',password:'fixture-only-password-123'})});
    assert.equal(signup.status,200,await signup.clone().text());
    const cookies=signup.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
    assert.ok(cookies);
    const get=await app.request(origin+'/api/guru/profile',{headers:{cookie:cookies}});assert.equal(get.status,200);
    const p=await get.json();assert.equal(p.goal,'');
    const saved=await app.request(origin+'/api/guru/profile',{method:'PUT',headers:{cookie:cookies,origin,'content-type':'application/json','x-swaram-guru':'local-v1'},body:JSON.stringify({...p,goal:'practice daily',passingAttempts:1})});assert.equal(saved.status,200);
    const after=await app.request(origin+'/api/guru/profile',{headers:{cookie:cookies}});const resumed=await after.json();assert.equal(resumed.goal,'practice daily');assert.equal(resumed.passingAttempts,1);
    const missing=await app.request(origin+'/api/guru/turn',{method:'POST',headers:{cookie:cookies,'x-swaram-guru':'local-v1'}});assert.equal(missing.status,503);
    const cross=await app.request(origin+'/api/guru/profile',{headers:{origin:'https://evil.example',cookie:cookies}});assert.equal(cross.status,403);
    const credentials={email:'fixture@example.test',password:'fixture-only-password-123'};
    const authPost=(path:string,body:unknown,cookie?:string)=>app.request(origin+'/api/auth/'+path,{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
    const bad=await authPost('sign-in/email',{...credentials,password:'incorrect-password'});assert.ok(bad.status>=400);
    const short=await authPost('sign-up/email',{name:'Short Password',email:'short@example.test',password:'short'});assert.ok(short.status>=400);
    const logout=await authPost('sign-out',{},cookies);assert.equal(logout.status,200);
    assert.equal((await app.request(origin+'/api/guru/profile',{headers:{cookie:cookies}})).status,401);
    const login=await authPost('sign-in/email',credentials);assert.equal(login.status,200);
    const newCookies=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.ok(newCookies);
    assert.equal((await app.request(origin+'/api/guru/profile',{headers:{cookie:newCookies}})).status,200);
    const closedAuth=createAuth(db,{secret:'local-integration-test-only-1234567890abcdef',baseURL:origin,trustedOrigins:[origin],allowSignUp:false});
    const closedApp=createApp({auth:closedAuth,repo:createRepository(db),origins:[origin],perUserTurns:2,globalTurns:4,signUpEnabled:false});
    assert.equal((await (await closedApp.request(origin+'/api/status')).json()).signUpEnabled,false);
    const closedSignup=await closedApp.request(origin+'/api/auth/sign-up/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({name:'Blocked',email:'blocked@example.test',password:'fixture-only-password-123'})});
    assert.ok(closedSignup.status>=400);
    const existingLogin=await closedApp.request(origin+'/api/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(credentials)});
    assert.equal(existingLogin.status,200);

  }finally{await client.close()}
});

test('Day 2 migration preserves a Day 1 learner and defaults the new streak',async()=>{
 const client=new PGlite();
 try{
  const sql=(name:string)=>readFileSync('drizzle/'+name,'utf8').replaceAll('--> statement-breakpoint','');
  await client.exec(sql('0000_initial.sql'));
  await client.exec("insert into app_user (id,name,email) values ('legacy','Legacy','legacy@example.test'); insert into practice_profile (user_id,sa_hz,goal,language,exercise,last_practiced) values ('legacy',220,'Daily riyaz','hi-IN','steady-sa','2026-12-25')");
  await client.exec("insert into app_user (id,name,email) values ('finished','Finished','finished@example.test'); insert into practice_profile (user_id,sa_hz,exercise,completed) values ('finished',220,'tap-pulse',true)");
  await client.exec(sql('0001_practice_streak.sql'));
  await client.exec(sql('0002_tutor_and_swar_patterns.sql'));
  await client.exec(sql('0003_adaptive_plan.sql'));
  const repo=createRepository(drizzle(client,{schema})),p=await repo.getProfile('legacy');
  const finished=await repo.getProfile('finished');assert.equal(finished.exercise,'sargam');assert.equal(finished.completed,false);
  assert.equal(p.saHz,220);assert.equal(p.exercise,'steady-sa');assert.equal(p.language,'hi-IN');assert.equal(p.goal,'Daily riyaz');assert.equal(p.passingAttempts,0);assert.equal(p.tutorVoice,'female');
  await repo.saveProfile('legacy',{...p,passingAttempts:1,tutorVoice:'male'});
  const updated=await repo.getProfile('legacy');assert.equal(updated.passingAttempts,1);assert.equal(updated.tutorVoice,'male');
  await assert.rejects(repo.saveProfile('legacy',{...p,passingAttempts:2}));
 }finally{await client.close()}
});
