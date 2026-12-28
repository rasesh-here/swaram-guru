import pg from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import {schema} from './db/schema.ts';
import {createRepository} from './db/repository.ts';
import {createLabsRepository} from './labs/repository.ts';
import {createAuth} from './auth.ts';
import {createApp} from './app.ts';
import {createSarvamProvider} from './providers/sarvam.ts';
// Optional deployment adapter. Same business code, standard Postgres connection.
// Bind Hyperdrive and the static assets or use a same-origin reverse proxy.
// Public sign-up disabled by default. Enable only for an explicitly approved demo.
type Env={HYPERDRIVE:{connectionString:string};APP_ORIGIN:string;BETTER_AUTH_SECRET:string;SARVAM_API_KEY?:string;ALLOW_PUBLIC_SIGN_UP?:string;ASSETS?:{fetch(request:Request):Promise<Response>}};
export default {
  async fetch(request:Request,env:Env):Promise<Response>{
    const path=new URL(request.url).pathname;
    if(!path.startsWith('/api/')){
      if(!env.ASSETS)return new Response('Not found',{status:404});
      const asset=await env.ASSETS.fetch(request);
      if(asset.status!==404)return asset;
      const page=await env.ASSETS.fetch(new Request(new URL('/404.html',request.url)));
      return new Response(page.body,{status:404,headers:page.headers});
    }
    const pool=new pg.Pool({connectionString:env.HYPERDRIVE.connectionString,max:1});
    try{
      const db=drizzle(pool,{schema});
      const allowSignUp=env.ALLOW_PUBLIC_SIGN_UP==='true';
      const app=createApp({auth:createAuth(db,{baseURL:env.APP_ORIGIN,secret:env.BETTER_AUTH_SECRET,trustedOrigins:[env.APP_ORIGIN],allowSignUp}),repo:createRepository(db),labsRepo:createLabsRepository(db),provider:env.SARVAM_API_KEY?createSarvamProvider({apiKey:env.SARVAM_API_KEY}):undefined,origins:[env.APP_ORIGIN],perUserTurns:10,globalTurns:30,signUpEnabled:allowSignUp});
      return await app.fetch(request);
    }finally{await pool.end()}
  }
};
