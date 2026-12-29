import {useEffect,useRef,useState} from 'react';
import {createRequestCache} from '../../../lib/request-cache';
import {EXERCISES} from '../core/curriculum';
import type {Attempt,ExerciseId,TutorVoice} from '../core/curriculum';
import {PLAN_REASONS} from '../core/adaptive-plan';
import type {PlanReason} from '../core/adaptive-plan';
export type Language='gu-IN'|'hi-IN'|'en-IN';
export type Progress={saHz:number|null;goal:string;language:Language;exercise:ExerciseId;lastPracticed:string|null;completed:boolean;passingAttempts:number;tutorVoice:TutorVoice;planReason:PlanReason};
type PracticeRecord={id:string;exerciseId:ExerciseId;recordedAt:string;accuracy:number|null;targetSaHz?:number|null};
type PendingAttempt={clientAttemptId:string;exerciseId:ExerciseId;result:Attempt['result'];targetSaHz:number|null};
const initial:Progress={saHz:null,goal:'',language:'gu-IN',exercise:'hold-sa',lastPracticed:null,completed:false,passingAttempts:0,tutorVoice:'female',planReason:'start'};
const profileCache=createRequestCache<Progress>();
const historyCache=createRequestCache<PracticeRecord[]>();
const jsonHeaders={'content-type':'application/json','x-swaram-guru':'local-v1'};
function read(key:string){try{return localStorage.getItem(key)}catch{return null}}
function write(key:string,value:string){try{localStorage.setItem(key,value)}catch{}}
function remove(key:string){try{localStorage.removeItem(key)}catch{}}
function loadHistory(key:string):PracticeRecord[]{
 try{
  const items=JSON.parse(read(key)||'[]');
  if(!Array.isArray(items))return [];
  return items.filter((item):item is PracticeRecord=>item&&typeof item.id==='string'&&Object.prototype.hasOwnProperty.call(EXERCISES,item.exerciseId)&&typeof item.recordedAt==='string'&&Number.isFinite(Date.parse(item.recordedAt))&&(item.accuracy===null||typeof item.accuracy==='number'&&item.accuracy>=0&&item.accuracy<=1)).slice(0,10);
 }catch{return []}
}
function recordFor(id:string,exerciseId:ExerciseId,result:Attempt['result'],recordedAt:string,targetSaHz?:number|null):PracticeRecord{
 return {id,exerciseId,recordedAt,targetSaHz,accuracy:result.status==='measured'?result.withinTolerance:null};
}
function load(key:string):Progress{
 try{
  const p=JSON.parse(read(key)||'null');
  if(!p)return initial;
  return {saHz:typeof p.saHz==='number'&&p.saHz>=50&&p.saHz<=2000?p.saHz:null,goal:typeof p.goal==='string'?p.goal.slice(0,500):'',language:['gu-IN','hi-IN','en-IN'].includes(p.language)?p.language:'gu-IN',exercise:p.completed===true&&p.exercise==='tap-pulse'?'sargam':Object.prototype.hasOwnProperty.call(EXERCISES,p.exercise)?p.exercise:'hold-sa',lastPracticed:typeof p.lastPracticed==='string'?p.lastPracticed:null,completed:p.completed===true&&p.exercise!=='tap-pulse',passingAttempts:p.passingAttempts===1?1:0,tutorVoice:p.tutorVoice==='male'?'male':'female',planReason:PLAN_REASONS.includes(p.planReason)?p.planReason:'start'};
 }catch{return initial}
}
export function usePracticeProfile(userId:string,authenticated:boolean){
 const key='swaram-guru:v1:'+userId,pendingKey=key+':pending-attempts',dirtyKey=key+':dirty',historyKey=key+':history';
 const [recentAttempts,setRecentAttempts]=useState<PracticeRecord[]>(()=>loadHistory(historyKey));
 const [progress,setProgress]=useState<Progress>(()=>load(key));
 const [cloudReady,setCloudReady]=useState(false),[accountLoading,setAccountLoading]=useState(authenticated);
 const [syncMessage,setSyncMessage]=useState(authenticated?'Loading saved progress':'Guest mode, local practice only');
 const localSnapshot=useRef(JSON.stringify(progress));
 const enqueue=<T>(task:()=>Promise<T>)=>profileCache.run(userId,task);
 async function writeProfile(value:Progress){
  if(profileCache.fresh(userId)&&JSON.stringify(profileCache.peek(userId))===JSON.stringify(value))return;
  const update=profileCache.commit(userId);
  const res=await fetch('/api/guru/profile',{method:'PUT',headers:jsonHeaders,body:JSON.stringify(value)});
  if(!res.ok)throw Error('Could not save account progress');
  update(value);
 }
 function pending():PendingAttempt[]{
  try{const p=JSON.parse(read(pendingKey)||'[]');return Array.isArray(p)?p:[]}catch{return []}
 }
 async function loadAccountHistory(force=false){
  if(!profileCache.lease(userId)())throw Error('Account changed');
  const remote=await historyCache.load(userId,async()=>{
   const res=await fetch('/api/guru/attempts');
   if(!res.ok)throw Error('Could not load practice history');
   const rows=await res.json() as Array<{id:string;exerciseId:ExerciseId;createdAt:string;targetSaHz:number|null;evidence:Attempt['result']}>;
   return rows.filter(row=>row.evidence&&(row.evidence.status==='retry'||row.evidence.status==='measured'&&Number.isFinite(row.evidence.withinTolerance))).map(row=>recordFor(row.id,row.exerciseId,row.evidence,row.createdAt,row.targetSaHz));
  },force);
  const pendingIds=new Set(pending().map(item=>item.clientAttemptId));
  const local=loadHistory(historyKey).filter(item=>pendingIds.has(item.id));
  const combined=[...local,...remote.filter(item=>!local.some(record=>record.id===item.id))].slice(0,10);
  write(historyKey,JSON.stringify(combined));return loadHistory(historyKey);
 }
 async function flushAttempts(){
  const queued=pending(),active=profileCache.lease(userId);
  if(!active())throw Error('Account changed');
  for(const item of queued){
   if(!active())throw Error('Account changed');
   const res=await fetch('/api/guru/attempts',{method:'POST',headers:jsonHeaders,body:JSON.stringify(item)});
   if(!res.ok)throw Error('Could not save practice attempt');
   if(!active())throw Error('Account changed');
   write(pendingKey,JSON.stringify(pending().filter(x=>x.clientAttemptId!==item.clientAttemptId)));
  }
  return queued.length>0;
 }
 useEffect(()=>{
  if(!authenticated)return;
  let alive=true;
  void (async()=>{
   try{
    const remote=await profileCache.load(userId,async()=>{
     const res=await fetch('/api/guru/profile');if(!res.ok)throw Error();
     const value=await res.json() as Progress;
     return {saHz:value.saHz,goal:value.goal,language:value.language,exercise:value.exercise,lastPracticed:value.lastPracticed,completed:value.completed,passingAttempts:value.passingAttempts===1?1:0,tutorVoice:value.tutorVoice==='male'?'male':'female',planReason:PLAN_REASONS.includes(value.planReason)?value.planReason:'start'};
    });
    if(!alive)return;
    if(read(dirtyKey)){
     const local=load(key),snapshot=JSON.stringify(local);
     await enqueue(()=>writeProfile(local));
     if(alive&&read(dirtyKey)===snapshot)remove(dirtyKey);
    }else{
     const snapshot=JSON.stringify(remote);localSnapshot.current=snapshot;write(key,snapshot);setProgress(remote);
    }
    if(!alive)return;
    setCloudReady(true);setAccountLoading(false);setSyncMessage('Account progress synced');
    await enqueue(async()=>{const recovered=await flushAttempts();const items=await loadAccountHistory(recovered);if(alive)setRecentAttempts(items)}).catch(()=>{if(alive)setSyncMessage('Practice history is saved locally. Account sync pending')});
   }catch{if(alive)setSyncMessage('Sync unavailable. Local practice still works')}
   finally{if(alive)setAccountLoading(false)}
  })();
  return()=>{alive=false};
 },[authenticated,key,userId]);
 useEffect(()=>{
  if(accountLoading)return;
  const snapshot=JSON.stringify(progress);
  if(localSnapshot.current!==snapshot){
   localSnapshot.current=snapshot;write(key,snapshot);
   if(authenticated)write(dirtyKey,snapshot);
  }
  if(!authenticated||!cloudReady||!read(dirtyKey))return;
  const timer=window.setTimeout(()=>{
   void enqueue(()=>writeProfile(progress)).then(()=>{
    if(read(dirtyKey)===snapshot)remove(dirtyKey);
    setSyncMessage('Account progress synced');
   },()=>setSyncMessage('Saved locally. Sync pending'));
  },400);
  return()=>window.clearTimeout(timer);
 },[progress,cloudReady,accountLoading,authenticated,key]);
 function saveAttempt(attempt:Attempt){
  const targetSaHz=attempt.exerciseId==='tap-pulse'?null:progress.saHz;
  const id=crypto.randomUUID();
  const items=[recordFor(id,attempt.exerciseId,attempt.result,new Date().toISOString(),targetSaHz),...loadHistory(historyKey)].slice(0,10);
  write(historyKey,JSON.stringify(items));setRecentAttempts(items);
  if(!authenticated)return;
  write(pendingKey,JSON.stringify([...pending(),{clientAttemptId:id,...attempt,targetSaHz}]));
  if(historyCache.peek(userId)!==undefined)historyCache.commit(userId)(items);
  if(cloudReady)void enqueue(flushAttempts).catch(()=>setSyncMessage('Attempt saved locally. Sync pending'));
 }
 async function syncBeforeVoice(){
  if(!cloudReady)throw Error('Sync your account before asking Guru.');
  const snapshot=JSON.stringify(progress);
  await enqueue(async()=>{await writeProfile(progress);await flushAttempts();if(read(dirtyKey)===snapshot)remove(dirtyKey)});
 }
 return {progress,setProgress,cloudReady,accountLoading,syncMessage,saveAttempt,syncBeforeVoice,recentAttempts};
}
