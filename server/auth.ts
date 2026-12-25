import {betterAuth} from 'better-auth/minimal';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import type {PgDatabase,PgQueryResultHKT} from 'drizzle-orm/pg-core';
import {schema} from './db/schema.ts';
export function createAuth<T extends PgQueryResultHKT>(db:PgDatabase<T,typeof schema>,config:{secret:string;baseURL:string;trustedOrigins:string[];allowSignUp:boolean}){
  if(config.secret.length<32)throw Error('BETTER_AUTH_SECRET must have at least 32 characters');
  return betterAuth({
    baseURL:config.baseURL,secret:config.secret,trustedOrigins:config.trustedOrigins,
    database:drizzleAdapter(db,{provider:'pg',schema,transaction:true}),
    emailAndPassword:{enabled:true,disableSignUp:!config.allowSignUp,minPasswordLength:10},
    session:{expiresIn:60*60*24*7,updateAge:60*60*24},
  });
}
