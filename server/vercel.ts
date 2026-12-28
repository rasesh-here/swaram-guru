import pg from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import {schema} from './db/schema.ts';
import {createAuth} from './auth.ts';
import {createApp} from './app.ts';
import {createRepository} from './db/repository.ts';
import {createLabsRepository} from './labs/repository.ts';
import {createSarvamProvider} from './providers/sarvam.ts';

type ServerEnv=Partial<Pick<NodeJS.ProcessEnv,'DATABASE_URL'|'BETTER_AUTH_SECRET'|'SARVAM_API_KEY'|'APP_ORIGIN'|'ALLOW_PUBLIC_SIGN_UP'|'VERCEL_PROJECT_PRODUCTION_URL'|'VERCEL_URL'>>;
function httpsOrigin(value:string|undefined){
 if(!value)return null;
 try{const url=new URL(value.includes('://')?value:'https://'+value);return url.protocol==='https:'&&url.pathname==='/'&&!url.search&&!url.hash&&!url.username&&!url.password?url.origin:null}catch{return null}
}
export function deploymentOrigins(env:ServerEnv){
 return [...new Set([env.APP_ORIGIN,env.VERCEL_PROJECT_PRODUCTION_URL,env.VERCEL_URL].map(httpsOrigin).filter((origin):origin is string=>!!origin))];
}
const routeParam='__swaram_path';
export function routedRequest(request:Request){
 const url=new URL(request.url),rewritten=url.searchParams.get(routeParam);
 if(url.pathname==='/api/index'){
  if(!rewritten||!/^[-a-zA-Z0-9_]+(?:\/[-a-zA-Z0-9_]+)*$/.test(rewritten))return null;
  url.pathname='/api/'+rewritten;
 }
 if(!url.pathname.startsWith('/api/'))return null;
 if(rewritten!==null){url.searchParams.delete(routeParam);return new Request(url,request)}
 return request;
}

const json=(body:unknown,status:number)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export function createVercelHandler(env:ServerEnv=process.env){
 // Keep the same portable app; cache only server-owned resources per instance.
 const origins=deploymentOrigins(env);
 const apps=new Map<string,ReturnType<typeof createApp>>();
 let pool:pg.Pool|undefined;
 return async (incoming:Request)=>{
  const request=routedRequest(incoming);
  if(!request)return json({error:'not found'},404);
  const origin=new URL(request.url).origin;
  if(!origins.includes(origin))return json({error:'forbidden origin'},403);
  if(!env.DATABASE_URL||!env.BETTER_AUTH_SECRET||env.BETTER_AUTH_SECRET.length<32)return json({error:'server not configured'},503);
  try{
   let app=apps.get(origin);
   if(!app){
    pool??=new pg.Pool({connectionString:env.DATABASE_URL,max:2,idleTimeoutMillis:5000,connectionTimeoutMillis:5000,statement_timeout:7000,allowExitOnIdle:true});
    const db=drizzle(pool,{schema});
    const allowSignUp=env.ALLOW_PUBLIC_SIGN_UP==='true';
    app=createApp({auth:createAuth(db,{baseURL:origin,secret:env.BETTER_AUTH_SECRET,trustedOrigins:origins,allowSignUp}),repo:createRepository(db),labsRepo:createLabsRepository(db),provider:env.SARVAM_API_KEY?createSarvamProvider({apiKey:env.SARVAM_API_KEY}):undefined,origins,perUserTurns:10,globalTurns:30,signUpEnabled:allowSignUp});
    app.notFound(c=>c.json({error:'not found'},404,{'Cache-Control':'no-store'}));
    apps.set(origin,app);
   }
   return await app.fetch(request);
  }catch{return json({error:'server unavailable'},503)}
 };
}