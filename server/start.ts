import {createAdaptorServer} from '@hono/node-server';
import {drizzle} from 'drizzle-orm/node-postgres';
import pg from 'pg';
import {createApp} from './app.ts';
import {createAuth} from './auth.ts';
import {createRepository} from './db/repository.ts';
import {createLabsRepository} from './labs/repository.ts';
import {schema} from './db/schema.ts';
import {createSarvamProvider} from './providers/sarvam.ts';
import {createSiteApp} from './site.ts';

const databaseUrl=process.env.DATABASE_URL;
const secret=process.env.BETTER_AUTH_SECRET;
const appOrigin=process.env.APP_ORIGIN;
const key=process.env.SARVAM_API_KEY;
const port=Number(process.env.PORT??8787);
if(!databaseUrl||!secret||secret.length<32||!appOrigin)throw Error('Set DATABASE_URL, BETTER_AUTH_SECRET and APP_ORIGIN before production startup.');
const origin=new URL(appOrigin);
if(origin.origin!==appOrigin||origin.protocol!=='https:')throw Error('APP_ORIGIN must be an HTTPS origin without a trailing slash.');
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
const allowSignUp=process.env.ALLOW_PUBLIC_SIGN_UP==='true';
const pool=new pg.Pool({connectionString:databaseUrl,max:5,connectionTimeoutMillis:5000,statement_timeout:5000});
try{
  // Read-only readiness check; migrations are always explicit.
  await pool.query('select passing_attempts,tutor_voice,plan_reason from practice_profile limit 0');
  await pool.query('select target_sa_hz from practice_attempt limit 0');
  const tables=['labs_workspace','labs_song','labs_collection','labs_collection_song','labs_event','labs_event_song','labs_note'];
  const ready=await pool.query<{ready:boolean}>('select bool_and(to_regclass(name) is not null) as ready from unnest(::text[]) as name',[tables]);
  if(ready.rows[0]?.ready!==true)throw Error('Labs schema is not migrated');
  await pool.query('select 1 from guru_daily_usage limit 0');
  const db=drizzle(pool,{schema});
  const api=createApp({auth:createAuth(db,{baseURL:appOrigin,secret,trustedOrigins:[appOrigin],allowSignUp}),repo:createRepository(db),labsRepo:createLabsRepository(db),provider:key?createSarvamProvider({apiKey:key}):undefined,origins:[appOrigin],perUserTurns:10,globalTurns:30,signUpEnabled:allowSignUp});
  const site=createSiteApp(api);
  const server=createAdaptorServer({fetch:site.fetch});
  server.once('error',()=>{console.error('Unable to listen on the configured port.');void pool.end();process.exitCode=1});
  server.listen(port,process.env.HOST??'127.0.0.1',()=>console.log('Swaram Guru serving on port '+port));
  for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>server.close(()=>{void pool.end()}));
}catch{
  await pool.end();
  console.error('Production startup failed. Check the built dist and migrated PostgreSQL connection.');
  process.exitCode=1;
}
