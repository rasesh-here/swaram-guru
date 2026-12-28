import {pgTable,text,boolean,timestamp,uuid,doublePrecision,jsonb,integer,date,primaryKey,index,check,uniqueIndex} from 'drizzle-orm/pg-core';
import {sql} from 'drizzle-orm';
import {user} from './user-schema.ts';
import {labsSchema} from './labs-schema.ts';
export {user};
export {labsWorkspace,labsSong,labsCollection,labsCollectionSong,labsEvent,labsEventSong,labsNote} from './labs-schema.ts';

// Better Auth tables, managed by our own PostgreSQL schema, not hosted Auth.
export const session=pgTable('auth_session',{
  id:text('id').primaryKey(),token:text('token').notNull().unique(),expiresAt:timestamp('expires_at',{withTimezone:true}).notNull(),
  createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow(),updatedAt:timestamp('updated_at',{withTimezone:true}).notNull().defaultNow(),
  ipAddress:text('ip_address'),userAgent:text('user_agent'),userId:text('user_id').notNull().references(()=>user.id,{onDelete:'cascade'}),
},t=>[index('auth_session_user_idx').on(t.userId)]);
export const account=pgTable('auth_account',{
  id:text('id').primaryKey(),accountId:text('account_id').notNull(),providerId:text('provider_id').notNull(),userId:text('user_id').notNull().references(()=>user.id,{onDelete:'cascade'}),
  accessToken:text('access_token'),refreshToken:text('refresh_token'),idToken:text('id_token'),
  accessTokenExpiresAt:timestamp('access_token_expires_at',{withTimezone:true}),refreshTokenExpiresAt:timestamp('refresh_token_expires_at',{withTimezone:true}),
  scope:text('scope'),password:text('password'),
  createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow(),updatedAt:timestamp('updated_at',{withTimezone:true}).notNull().defaultNow(),
},t=>[uniqueIndex('auth_account_provider_idx').on(t.providerId,t.accountId),index('auth_account_user_idx').on(t.userId)]);
export const verification=pgTable('auth_verification',{
  id:text('id').primaryKey(),identifier:text('identifier').notNull(),value:text('value').notNull(),
  expiresAt:timestamp('expires_at',{withTimezone:true}).notNull(),createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow(),updatedAt:timestamp('updated_at',{withTimezone:true}).notNull().defaultNow(),
},t=>[index('auth_verification_identifier_idx').on(t.identifier)]);
export const practiceProfile=pgTable('practice_profile',{
  userId:text('user_id').primaryKey().references(()=>user.id,{onDelete:'cascade'}),
  saHz:doublePrecision('sa_hz'),goal:text('goal').notNull().default(''),language:text('language').notNull().default('gu-IN'),
  exercise:text('exercise').notNull().default('hold-sa'),completed:boolean('completed').notNull().default(false),
  passingAttempts:integer('passing_attempts').notNull().default(0),
  tutorVoice:text('tutor_voice').notNull().default('female'),
  planReason:text('plan_reason').notNull().default('start'),
  lastPracticed:date('last_practiced'),updatedAt:timestamp('updated_at',{withTimezone:true}).notNull().defaultNow()
},t=>[check('profile_sa_range',sql`${t.saHz} is null or ${t.saHz} between 50 and 2000`),check('profile_language',sql`${t.language} in ('gu-IN','hi-IN','en-IN')`),check('profile_exercise',sql`${t.exercise} in ('hold-sa','steady-sa','tap-pulse','sargam','palta')`),check('profile_tutor_voice',sql`${t.tutorVoice} in ('female','male')`),check('profile_streak_range',sql`${t.passingAttempts} between 0 and 1`),check('profile_plan_reason',sql`${t.planReason} in ('start','calibrate','signal','accuracy','confirm','advance','review','continue','complete')`),check('profile_goal_len',sql`char_length(${t.goal}) <= 500`)]);
export const practiceAttempt=pgTable('practice_attempt',{
  id:uuid('id').defaultRandom().primaryKey(),userId:text('user_id').notNull().references(()=>user.id,{onDelete:'cascade'}),
  clientAttemptId:uuid('client_attempt_id').notNull(),exerciseId:text('exercise_id').notNull(),status:text('status').notNull(),
  targetSaHz:doublePrecision('target_sa_hz'),
  evidence:jsonb('evidence').$type<Record<string,number|string|boolean|null>>().notNull(),
  createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow(),
},t=>[uniqueIndex('attempt_user_client_idx').on(t.userId,t.clientAttemptId),index('attempt_user_created_idx').on(t.userId,t.createdAt),check('attempt_exercise',sql`${t.exerciseId} in ('hold-sa','steady-sa','tap-pulse','sargam','palta')`),check('attempt_target_range',sql`${t.targetSaHz} is null or ${t.targetSaHz} between 50 and 2000`),check('attempt_status',sql`${t.status} in ('measured','retry')`)]);
// Atomic daily limits prevent even multiple worker instances from overspending.
export const usage=pgTable('guru_daily_usage',{
  scope:text('scope').notNull(),day:date('day').notNull(),turns:integer('turns').notNull().default(0)
},t=>[primaryKey({columns:[t.scope,t.day]}),check('usage_nonnegative',sql`${t.turns} >= 0`)]);
export const schema={user,session,account,verification,practiceProfile,practiceAttempt,usage,...labsSchema};
