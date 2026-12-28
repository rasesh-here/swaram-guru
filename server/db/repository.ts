import {and,desc,eq,lt,sql} from 'drizzle-orm';
import type {PgDatabase, PgQueryResultHKT} from 'drizzle-orm/pg-core';
import {z} from 'zod';
import {schema,practiceProfile,practiceAttempt,usage} from './schema.ts';
import {PLAN_REASONS} from '../../src/features/guru/core/adaptive-plan.ts';
const exerciseId=z.enum(['hold-sa','steady-sa','tap-pulse','sargam','palta']);
const language=z.enum(['gu-IN','hi-IN','en-IN']);
export const profileInput=z.object({
  saHz:z.number().min(50).max(2000).nullable(),goal:z.string().max(500),language,
  exercise:exerciseId,completed:z.boolean(),lastPracticed:z.iso.date().nullable(),
  passingAttempts:z.number().int().min(0).max(1).default(0),tutorVoice:z.enum(['female','male']).default('female'),planReason:z.enum(PLAN_REASONS).default('start'),
}).strict();
const common=z.object({status:z.literal('measured'),coverage:z.number().min(0).max(1),medianSignedCents:z.number().min(-10000).max(10000),medianAbsoluteCents:z.number().min(0).max(10000),withinTolerance:z.number().min(0).max(1),toleranceCents:z.number().min(10).max(100),correction:z.enum(['raise','lower','steady','on_target'])}).strict();
const pattern=common.extend({notesMatched:z.number().int().min(0).max(12),notesTotal:z.number().int().min(1).max(12),weakestNote:z.string().max(20),weakestDirection:z.enum(['raise','lower','steady','retry','none'])}).refine(p=>p.notesMatched<=p.notesTotal);
const rhythm=z.object({status:z.literal('measured'),intervals:z.number().int().min(5).max(99),estimatedBpm:z.number().min(15).max(600),medianAbsoluteErrorMs:z.number().min(0).max(4000),withinTolerance:z.number().min(0).max(1),toleranceMs:z.number().min(0).max(200),correction:z.enum(['faster','slower','steadier','on_target'])}).strict();
const retry=z.object({status:z.literal('retry'),reason:z.enum(['insufficient_signal','unstable_sa','invalid_input']),coverage:z.number().min(0).max(1).optional()}).strict();
export const attemptInput=z.object({clientAttemptId:z.uuid(),exerciseId,targetSaHz:z.number().min(50).max(2000).nullable().optional(),result:z.union([common,rhythm,pattern,retry])}).strict().refine(x=>x.result.status==='retry'||(x.exerciseId==='tap-pulse'?'intervals' in x.result:x.exerciseId==='sargam'||x.exerciseId==='palta'?'notesTotal' in x.result:'medianAbsoluteCents' in x.result&&!('notesTotal' in x.result)),'Measurement does not match exercise');
type ProfileInput=z.infer<typeof profileInput>;
type AttemptInput=z.infer<typeof attemptInput>;
const initial:ProfileInput={saHz:null,goal:'',language:'gu-IN',exercise:'hold-sa',completed:false,lastPracticed:null,passingAttempts:0,tutorVoice:'female',planReason:'start'};
export interface GuruRepository {
  getProfile(userId:string):Promise<ProfileInput>;
  saveProfile(userId:string,input:ProfileInput):Promise<ProfileInput>;
  saveAttempt(userId:string,input:AttemptInput):Promise<boolean>;
  history(userId:string):Promise<Array<{id:string;exerciseId:string;status:string;evidence:unknown;targetSaHz:number|null;createdAt:Date}>>;
  reserveTurn(userId:string,perUser:number,global:number):Promise<boolean>;
}
class QuotaExceeded extends Error {}
export function createRepository<T extends PgQueryResultHKT>(db:PgDatabase<T,typeof schema>):GuruRepository {
  return {
    async getProfile(userId){
      const [p]=await db.select().from(practiceProfile).where(eq(practiceProfile.userId,userId)).limit(1);
      if(!p)return initial;
      return profileInput.parse({saHz:p.saHz,goal:p.goal,language:p.language,exercise:p.exercise,completed:p.completed,lastPracticed:p.lastPracticed,passingAttempts:p.passingAttempts,tutorVoice:p.tutorVoice,planReason:p.planReason});
    },
    async saveProfile(userId,input){
      const value=profileInput.parse(input);
      await db.insert(practiceProfile).values({...value,userId}).onConflictDoUpdate({target:practiceProfile.userId,set:{...value,updatedAt:new Date()}});
      return value;
    },
    async saveAttempt(userId,input){
      const data=attemptInput.parse(input);
      const inserted=await db.insert(practiceAttempt).values({userId,clientAttemptId:data.clientAttemptId,exerciseId:data.exerciseId,status:data.result.status,targetSaHz:data.exerciseId==='tap-pulse'?null:data.targetSaHz??null,evidence:data.result}).onConflictDoNothing({target:[practiceAttempt.userId,practiceAttempt.clientAttemptId]}).returning({id:practiceAttempt.id});
      return inserted.length===1;
    },
    async history(userId){
      return db.select({id:practiceAttempt.id,exerciseId:practiceAttempt.exerciseId,status:practiceAttempt.status,evidence:practiceAttempt.evidence,targetSaHz:practiceAttempt.targetSaHz,createdAt:practiceAttempt.createdAt}).from(practiceAttempt).where(eq(practiceAttempt.userId,userId)).orderBy(desc(practiceAttempt.createdAt)).limit(30);
    },
    async reserveTurn(userId,perUser,global){
      if(!Number.isSafeInteger(perUser)||perUser<1||!Number.isSafeInteger(global)||global<1)return false;
      const day=new Date().toISOString().slice(0,10);
      try {
        await db.transaction(async tx=>{
          // Global row first, identical order everywhere to avoid deadlocks.
          for(const [scope,limit] of [['global',global],['user:'+userId,perUser]] as const){
            const row=await tx.insert(usage).values({scope,day,turns:1}).onConflictDoUpdate({target:[usage.scope,usage.day],set:{turns:sql`${usage.turns}+1`},setWhere:lt(usage.turns,limit)}).returning({turns:usage.turns});
            if(row.length!==1)throw new QuotaExceeded();
          }
        });
        return true;
      }catch(err){if(err instanceof QuotaExceeded)return false;throw err;}
    }
  };
}
