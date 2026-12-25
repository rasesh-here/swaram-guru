import {drizzle} from 'drizzle-orm/node-postgres';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import {schema} from './schema.ts';
// Explicit command only. Never run this automatically on remote startup.
const url=process.env.DATABASE_URL;
if(!url)throw Error('DATABASE_URL is required for an explicit PostgreSQL migration');
const pool=new pg.Pool({connectionString:url,max:1});
try{await migrate(drizzle(pool,{schema}),{migrationsFolder:'./drizzle'});console.log('PostgreSQL migrations complete')}finally{await pool.end()}
