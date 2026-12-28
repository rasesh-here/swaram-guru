import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {migrate} from 'drizzle-orm/pglite/migrator';
import {schema,user} from '../server/db/schema.ts';
import {createLabsRepository} from '../server/labs/repository.ts';
import {createLabsRoutes} from '../server/labs/routes.ts';
import {blank,forms,sampleWorkspace} from '../src/features/labs/repertoire/workspace.ts';

test('Independent Labs samples, CRUD, linked setlist order and account isolation',async()=>{
 const client=new PGlite(),db=drizzle(client,{schema});
 try{
  await migrate(db,{migrationsFolder:'./drizzle'});
  await db.insert(user).values([{id:'labs-a',name:'Demo A',email:'lab-a@example.test'},{id:'labs-b',name:'Demo B',email:'lab-b@example.test'}]);
  const repo=createLabsRepository(db);
  const guest=sampleWorkspace(),a=await repo.get('labs-a'),b=await repo.get('labs-b');
  assert.ok(guest.songs.length>=8);
  assert.equal(a.songs.length,guest.songs.length);assert.equal(b.songs.length,guest.songs.length);
  assert.notEqual(a.songs[0]!.id,b.songs[0]!.id);assert.notEqual(a.songs[0]!.id,guest.songs[0]!.id);
  assert.equal((await repo.get('labs-a')).songs.length,guest.songs.length);
  let next=await repo.save('labs-a','songs',null,{...blank.songs,title:'Original exercise',tempo:96});
  const id=next.songs.find(song=>song.title==='Original exercise')!.id;
  next=await repo.save('labs-a','songs',id,{...blank.songs,title:'Original edited study',tempo:80});
  assert.equal(next.songs.find(song=>song.id===id)?.tempo,80);
  assert.ok(!(await repo.get('labs-b')).songs.some(song=>song.id===id));
  await assert.rejects(repo.save('labs-b','songs',id,{...blank.songs,title:'Not mine'}),/not found/i);
  await assert.rejects(repo.remove('labs-b','songs',id),/not found/i);
  await assert.rejects(repo.save('labs-b','collections',null,{title:'Foreign',description:'',songIds:[id]}),/own repertoire/i);
  await assert.rejects(repo.save('labs-b','events',null,{title:'Foreign',description:'',songIds:[id],date:null,venue:''}),/own repertoire/i);
  await assert.rejects(repo.save('labs-b','notes',null,{title:'Foreign',description:'',songId:id,archived:false,pinned:false}),/own repertoire/i);
  next=await repo.save('labs-a','collections',null,{title:'Set one',description:'Demo',songIds:[id,a.songs[0]!.id]});
  const coll=next.collections.find(row=>row.title==='Set one')!;
  assert.deepEqual(coll.songIds,[id,a.songs[0]!.id]);
  next=await repo.save('labs-a','collections',coll.id,{title:'Set one',description:'Reordered',songIds:[a.songs[0]!.id,id]});
  assert.deepEqual(next.collections.find(row=>row.id===coll.id)?.songIds,[a.songs[0]!.id,id]);
  next=await repo.save('labs-a','events',null,{title:'Sample rehearsal',description:'',songIds:[id],date:'2027-01-01',venue:'Sample room'});
  const event=next.events.find(row=>row.title==='Sample rehearsal')!;
  assert.deepEqual(event.songIds,[id]);
  next=await repo.save('labs-a','notes',null,{title:'Study note',description:'Steady pulse',songId:id,pinned:true,archived:false});
  const note=next.notes.find(row=>row.title==='Study note')!;
  assert.equal(note.songId,id);
  next=await repo.save('labs-a','notes',note.id,{title:'Study note',description:'Updated',songId:id,pinned:false,archived:true});
  assert.equal(next.notes.find(row=>row.id===note.id)?.archived,true);
  next=await repo.remove('labs-a','songs',id);
  assert.ok(!next.songs.some(song=>song.id===id));
  assert.deepEqual(next.collections.find(row=>row.id===coll.id)?.songIds,[a.songs[0]!.id]);
  assert.deepEqual(next.events.find(row=>row.id===event.id)?.songIds,[]);
  assert.equal(next.notes.find(row=>row.id===note.id)?.songId,null);
  await repo.remove('labs-a','collections',coll.id);await repo.remove('labs-a','events',event.id);await repo.remove('labs-a','notes',note.id);
  next=await repo.get('labs-a');assert.equal(next.collections.length,guest.collections.length);assert.equal(next.events.length,guest.events.length);assert.equal(next.notes.length,guest.notes.length);
  for(const song of next.songs)await repo.remove('labs-a','songs',song.id);
  assert.equal((await repo.get('labs-a')).songs.length,0,'deleted demo content never re-seeded');

  const app=createLabsRoutes(repo,async headers=>headers.get('x-test-session')==='a'?{user:{id:'labs-a'}}:null);
  assert.equal((await app.request('/workspace')).status,401);
  const auth={'x-test-session':'a','x-swaram-guru':'local-v1','content-type':'application/json'};
  assert.equal((await app.request('/workspace',{headers:auth})).status,200);
  assert.equal((await app.request('/songs',{method:'POST',headers:{'x-test-session':'a','content-type':'application/json'},body:JSON.stringify(blank.songs)})).status,403);
  assert.equal((await app.request('/songs',{method:'POST',headers:auth,body:JSON.stringify(blank.songs)})).status,400);
  assert.equal((await app.request('/songs',{method:'POST',headers:auth,body:JSON.stringify({...blank.songs,title:'Route-created sample'})})).status,201);
  const response=await app.request('/songs/'+b.songs[0]!.id,{method:'DELETE',headers:auth});assert.equal(response.status,404);
 }finally{await client.close()}
});

test('Fictional sample library validates all links and native-script records',()=>{
 const sample=sampleWorkspace(),ids=new Set(sample.songs.map(song=>song.id));
 for(const song of sample.songs){
  const {id,...fields}=song;assert.ok(id);assert.ok(forms.songs.safeParse(fields).success);
 }
 for(const collection of sample.collections){
  const {id,...fields}=collection;assert.ok(id);assert.ok(forms.collections.safeParse(fields).success);assert.ok(collection.songIds.every(songId=>ids.has(songId)));
 }
 for(const event of sample.events){
  const {id,...fields}=event;assert.ok(id);assert.ok(forms.events.safeParse(fields).success);assert.ok(event.songIds.every(songId=>ids.has(songId)));
 }
 for(const note of sample.notes){
  const {id,...fields}=note;assert.ok(id);assert.ok(forms.notes.safeParse(fields).success);assert.ok(note.songId===null||ids.has(note.songId));
 }
 assert.ok(sample.notes.some(note=>note.pinned));
 assert.ok(sample.notes.some(note=>note.archived));
 assert.ok(sample.songs.some(song=>song.language==='Gujarati'&&/\p{Script=Gujarati}/u.test(song.lyrics)));
 assert.ok(sample.songs.some(song=>song.language==='Hindi'&&/\p{Script=Devanagari}/u.test(song.lyrics)));
});
