import {createAdaptorServer} from '@hono/node-server';
import {once} from 'node:events';
import {drizzle as pgDrizzle} from 'drizzle-orm/node-postgres';
import pg from 'pg';
import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {schema} from './db/schema.ts';
import {createRepository} from './db/repository.ts';
import {createLabsRepository} from './labs/repository.ts';
import {createAuth} from './auth.ts';
import {createApp} from './app.ts';
import {createSarvamProvider} from './providers/sarvam.ts';
export async function startDevApi(localDatabase=false){
  const origin=process.env.APP_ORIGIN||'http://localhost:5180';
  const origins=[origin,'http://localhost:5180','http://127.0.0.1:5180'];
  const url=localDatabase?undefined:process.env.DATABASE_URL;
  let secret=process.env.BETTER_AUTH_SECRET;
  if(!secret){
    if(url)throw Error('Set BETTER_AUTH_SECRET for external PostgreSQL');
    const path='.guru-dev-secret';
    if(!existsSync(path))writeFileSync(path,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
    secret=readFileSync(path,'utf8');
  }
  const provider=process.env.SARVAM_API_KEY?createSarvamProvider({apiKey:process.env.SARVAM_API_KEY}):undefined;
  const authConfig={secret,baseURL:origin,trustedOrigins:origins,allowSignUp:true};
  const options={provider,origins,perUserTurns:16,globalTurns:40,signUpEnabled:true};
  let app:ReturnType<typeof createApp>;
  let closeDb:()=>Promise<void>;
  if(url){
    const pool=new pg.Pool({connectionString:url,max:5,connectionTimeoutMillis:5000,statement_timeout:5000});
    closeDb=()=>pool.end();
    const tables=["app_user","auth_session","auth_account","auth_verification","practice_profile","practice_attempt","guru_daily_usage","labs_workspace","labs_song","labs_collection","labs_collection_song","labs_event","labs_event_song","labs_note"];
    let ready=false;
    try{
      const result=await pool.query<{ready:boolean}>("select bool_and(to_regclass(name) is not null) and exists(select 1 from information_schema.columns where table_schema=current_schema() and table_name='practice_profile' and column_name='passing_attempts') and exists(select 1 from information_schema.columns where table_schema=current_schema() and table_name='practice_profile' and column_name='tutor_voice') and exists(select 1 from information_schema.columns where table_schema=current_schema() and table_name='practice_profile' and column_name='plan_reason') and exists(select 1 from information_schema.columns where table_schema=current_schema() and table_name='practice_attempt' and column_name='target_sa_hz') as ready from unnest($1::text[]) as name",[tables]);
      ready=result.rows[0]?.ready===true;
    }catch(error){
      await closeDb();
      const code=typeof error==="object"&&error!==null&&"code" in error?String(error.code):"connection failed";
      throw Error("Configured PostgreSQL is unavailable ("+code+"). Check DATABASE_URL or use pnpm dev:local for local testing.");
    }
    if(!ready){await closeDb();throw Error("Configured PostgreSQL is missing the current Swaram schema. Verify the target before running pnpm db:migrate, or use pnpm dev:local.")}
    const db=pgDrizzle(pool,{schema});
    // Hosted databases must be explicitly migrated, never implicitly on startup.
    app=createApp({...options,auth:createAuth(db,authConfig),repo:createRepository(db),labsRepo:createLabsRepository(db)});
  }else{
    const [{PGlite},{drizzle},{migrate}]=await Promise.all([import('@electric-sql/pglite'),import('drizzle-orm/pglite'),import('drizzle-orm/pglite/migrator')]);
    const client=new PGlite('./.guru-pg');
    closeDb=()=>client.close();
    const db=drizzle(client,{schema});
    try{await migrate(db,{migrationsFolder:'./drizzle'})}catch(error){await closeDb();throw error}
    app=createApp({...options,auth:createAuth(db,authConfig),repo:createRepository(db),labsRepo:createLabsRepository(db)});
  }
  const server=createAdaptorServer({fetch:app.fetch});
  try{server.listen(8787,'127.0.0.1');await once(server,'listening')}catch(error){await closeDb();throw error}
  console.log('Guru API on http://127.0.0.1:8787 ('+(url?'PostgreSQL':'local PGlite')+', Sarvam '+(provider?'configured':'key missing')+')');
  return async()=>{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));await closeDb()};
}
