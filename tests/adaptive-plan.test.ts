import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allowedPlanExercises,evidenceReason,comparePractice} from '../src/features/guru/core/adaptive-plan.ts';
import {createGuruHandler} from '../server/guru.ts';
import type {GuruVoiceProvider} from '../server/providers/sarvam.ts';
import {createSarvamProvider} from '../server/providers/sarvam.ts';

const facts={priorPassPair:true,calibrated:true,foundationCompleted:false,passingAttempts:0,status:'measured',lastExerciseId:'hold-sa',withinTolerance:.81};
test('adaptive choices keep the current exercise or previous measured pass only',()=>{
 assert.deepEqual(allowedPlanExercises('steady-sa',facts,true),['steady-sa','hold-sa']);
 assert.deepEqual(allowedPlanExercises('steady-sa',facts,false),['steady-sa']);
 for(const evidence of [{...facts,status:'retry'},{...facts,priorPassPair:false},{...facts,calibrated:false},{...facts,withinTolerance:.74},{...facts,lastExerciseId:'palta'},{...facts,passingAttempts:1},{...facts,foundationCompleted:true}])
  assert.deepEqual(allowedPlanExercises('steady-sa',evidence,true),['steady-sa']);
 assert.equal(evidenceReason('steady-sa','hold-sa',facts),'review');
 assert.equal(evidenceReason('steady-sa','steady-sa',facts),'advance');
});
test('comparisons skip unmatched exercises, failed attempts and different Sa',()=>{
 const h=[{exerciseId:'hold-sa' as const,accuracy:.82,targetSaHz:220},{exerciseId:'tap-pulse' as const,accuracy:.96,targetSaHz:null},{exerciseId:'hold-sa' as const,accuracy:.99,targetSaHz:196},{exerciseId:'hold-sa' as const,accuracy:null,targetSaHz:220},{exerciseId:'hold-sa' as const,accuracy:.62,targetSaHz:220}];
 assert.deepEqual(comparePractice(h),{exerciseId:'hold-sa',previous:.62,latest:.82,change:20});
 assert.equal(comparePractice(h.slice(0,4)),null);
});
const context=async()=>({language:'en-IN',exercise:'steady-sa',goal:'Revisit my pitch stability',evidence:facts});
function request(intent:string,audio=false){
 const form=new FormData();form.set('intent',intent);form.set('question','Test');
 if(audio){form.set('audio',new Blob([new Uint8Array([1,2,3])],{type:'audio/wav'}));form.set('durationMs','1000')}
 return new Request('http://localhost/api/guru/turn',{method:'POST',headers:{'x-swaram-guru':'local-v1'},body:form});
}
test('dictation returns a draft from Saaras without coaching or saving the goal',async()=>{
 const calls:string[]=[];
 const provider:GuruVoiceProvider={transcribe:async()=>{calls.push('Saaras');return {transcript:'Keep a steady Sa'}},coach:async()=>{throw Error('not needed')},speak:async()=>{throw Error('not needed')}};
 const handler=createGuruHandler(provider,{maxTurns:1,trustedContext:context});
 assert.equal((await handler(request('goal'))).status,400);
 const response=await handler(request('goal',true));
 assert.deepEqual(await response.json(),{goalDraft:'Keep a steady Sa'});assert.deepEqual(calls,['Saaras']);
});
test('105B selects from bounded candidates and handler returns deterministic evidence reason',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(url,init)=>{
  const body=JSON.parse(init!.body as string);
  if(String(url).includes('chat/completions')){
   assert.deepEqual(body.response_format.json_schema.schema.properties.nextExerciseId.enum,['steady-sa','hold-sa']);
   const user=JSON.parse(body.messages[1].content);
   assert.equal(user.confirmedGoal,'Revisit my pitch stability');assert.equal(user.evidence.withinTolerance,.81);assert.equal(user.availableExercises.length,2);
   return Response.json({choices:[{message:{content:'{"feedback":"Repeat your comfortable Sa.","nextExerciseId":"hold-sa"}'}}]});
  }
  assert.ok(body.text.includes('last measured, passed exercise')); assert.ok(body.text.includes('sustain your calibrated Sa'));
  return Response.json({audios:['AQID']});
 }});
 const response=await createGuruHandler(provider,{maxTurns:2,trustedContext:context})(request('guide'));
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).lessonPlan,{exerciseId:'hold-sa',reason:'review'});
 const invalid:GuruVoiceProvider={transcribe:provider.transcribe,coach:async()=>({feedback:'Skip',nextExerciseId:'palta'}),speak:async()=>{throw Error('must not synthesize')}};
 assert.equal((await createGuruHandler(invalid,{maxTurns:1,trustedContext:context})(request('guide'))).status,502);
});
