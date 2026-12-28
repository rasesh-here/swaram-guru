import {GuruProviderError} from './providers/sarvam.ts';
import type {GuruExercise,GuruIntent,GuruLanguage,GuruVoiceProvider} from './providers/sarvam.ts';
import {allowedPlanExercises,evidenceReason,reasonCopy} from '../src/features/guru/core/adaptive-plan.ts';
import {EXERCISES} from '../src/features/guru/core/curriculum.ts';
import {localizedCue} from '../src/features/guru/core/lesson-copy.ts';
import {lessonUi} from '../src/features/guru/core/lesson-ui.ts';
const ids=new Set(['hold-sa','steady-sa','tap-pulse','sargam','palta']);
const voices=new Set(['female','male']);
const languages=new Set(['gu-IN','hi-IN','en-IN']);
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const evidenceKeys=new Set(['status','reason','coverage','withinTolerance','medianAbsoluteCents','medianSignedCents','estimatedBpm','medianAbsoluteErrorMs','correction','toleranceCents','toleranceMs','intervals','calibrated','saHz','lastExerciseId','lastPracticed','foundationCompleted','passingAttempts','notesMatched','notesTotal','weakestNote','weakestDirection','priorPassPair']);
export function createGuruHandler(provider:GuruVoiceProvider,options:{maxTurns:number;reserveTurn?:()=>Promise<boolean>;trustedContext?:()=>Promise<{language:string;exercise:string;goal:string;tutorVoice?:string;evidence:unknown}>}={maxTurns:20}){
  let consumed=0;
  return async (request:Request):Promise<Response>=>{
    if(request.method!=='POST')return json({error:'method'},405);
    if(request.headers.get('x-swaram-guru')!=='local-v1')return json({error:'forbidden'},403);
    if(!options.reserveTurn&&consumed>=options.maxTurns)return json({error:'local quota reached; restart only when you intend to use more credits'},429);
    let form:FormData;try{form=await request.formData()}catch{return json({error:'invalid request'},400)}
    const trusted=options.trustedContext?await options.trustedContext():null;
    const language=trusted?trusted.language:form.get('language'),exercise=trusted?trusted.exercise:form.get('exercise'),goal=trusted?trusted.goal:form.get('goal');
    const voice=trusted?trusted.tutorVoice??'female':form.get('tutorVoice')??'female';
    if(typeof language!=='string'||!languages.has(language)||typeof exercise!=='string'||!ids.has(exercise)||typeof goal!=='string'||goal.length>500||typeof voice!=='string'||!voices.has(voice))return json({error:'invalid practice context'},400);
    let evidence:Record<string,number|string|boolean|null>={};
    try{
      const raw=trusted?JSON.stringify(trusted.evidence):form.get('evidence'); if(typeof raw!=='string'||raw.length>2048)throw Error();
      const value=JSON.parse(raw);
      if(!value||typeof value!=='object'||Array.isArray(value))throw Error();
      for(const [key,v] of Object.entries(value)){
        if(!evidenceKeys.has(key)||!(typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&v.length<=100||typeof v==='boolean'||v===null))throw Error();
        evidence[key]=v as number|string|boolean|null;
      }
    }catch{return json({error:'invalid measurement context'},400)}
    const intent=form.get('intent')??'question';
    if(intent!=='guide'&&intent!=='review'&&intent!=='question'&&intent!=='goal')return json({error:'invalid guidance intent'},400);
    if(intent==='review'&&evidence.status!=='measured'&&evidence.status!=='retry')return json({error:'Complete a practice attempt first'},400);
    const spoken=form.get('audio'),q=intent==='guide'?'Guide my next exercise.':intent==='review'?'Review my last attempt.':form.get('question');
    if(intent==='goal'&&!(spoken instanceof Blob))return json({error:'Record your learning goal first'},400);
    if(intent!=='question'&&intent!=='goal'&&spoken instanceof Blob)return json({error:'invalid recording intent'},400);
    const duration=Number(form.get('durationMs'));
    if(spoken instanceof Blob){
      if(spoken.size>2_000_000||!Number.isFinite(duration)||duration<150||duration>20000)return json({error:'invalid recording'},400);
    }else if(typeof q!=='string'||q.trim().length<1||q.length>2000)return json({error:'enter a question'},400);
    if(options.reserveTurn){if(!await options.reserveTurn())return json({error:'daily quota reached'},429);}else consumed++; // count before network, never retry
    try{
      const question=spoken instanceof Blob?(await provider.transcribe({audio:spoken,durationMs:duration,language:language as GuruLanguage})).transcript:(q as string).trim();
      if(intent==='goal')return json({goalDraft:question.slice(0,500)});
      const current=exercise as GuruExercise;
      const allowed=trusted&&(intent==='guide'||intent==='review')?allowedPlanExercises(current,evidence,!!goal.trim()):[current];
      const answer=await provider.coach({language:language as GuruLanguage,question,intent:intent as GuruIntent,evidence,allowedExercises:allowed,confirmedGoal:goal.trim()||undefined,tutorVoice:voice as 'female'|'male'});
      if(!allowed.includes(answer.nextExerciseId))return json({error:'bad_response'},502);
      const lessonPlan=intent==='question'?undefined:{exerciseId:answer.nextExerciseId,reason:evidenceReason(current,answer.nextExerciseId,evidence)};
      // 105B chooses the lesson. For multi-choice planning, exact practice cues are sourced from the selected exercise, not generated durations.
      if(allowed.length>1&&lessonPlan){const lang=language as GuruLanguage,selected=EXERCISES[lessonPlan.exerciseId];
        answer.feedback=reasonCopy[lessonPlan.reason][lang]+' '+lessonUi(lang).afterExample+' '+localizedCue(lang,selected.id,selected.instruction);
      }
      try{
        const audio=await provider.speak(answer.feedback,language as GuruLanguage,voice as 'female'|'male');
        return json({question,...answer,lessonPlan,audio});
      }catch(e){return json({question,...answer,lessonPlan,speechError:e instanceof GuruProviderError?e.code:'unavailable'})}
    }catch(e){return json({error:e instanceof GuruProviderError?e.code:'unavailable'},e instanceof GuruProviderError&&e.code==='quota'?402:502)}
  };
}
