import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGuruHandler} from '../server/guru.ts';
import type {GuruVoiceProvider} from '../server/providers/sarvam.ts';
const calls:string[]=[];
const provider:GuruVoiceProvider={transcribe:async()=>{calls.push('Saaras');return{transcript:'spoken test'}},coach:async input=>{calls.push('105B');return{feedback:'Try again',nextExerciseId:input.allowedExercises[0]}},speak:async()=>{calls.push('Bulbul');return{base64:'AQID',mimeType:'audio/mpeg'}}};
function req(voice=false,header=true,intent?:string){
 const f=new FormData();if(intent)f.set('intent',intent);f.set('language','gu-IN');f.set('exercise','hold-sa');f.set('evidence','{"status":"retry","reason":"insufficient_signal"}');f.set('goal','');
 if(voice){f.set('audio',new Blob([new Uint8Array([1,2,3])],{type:'audio/webm'}),'test.webm');f.set('durationMs','1000')}else f.set('question','Practice question');
 return new Request('http://localhost/api/guru/turn',{method:'POST',headers:header?{'x-swaram-guru':'local-v1'}:{},body:f});
}
test('spoken turn invokes all three products in sequence',async()=>{calls.length=0;const h=createGuruHandler(provider);const r=await h(req(true));assert.equal(r.status,200);assert.deepEqual(calls,['Saaras','105B','Bulbul']);assert.equal((await r.json()).question,'spoken test')});
test('typed turn skips speech recognition and validates local request header',async()=>{calls.length=0;const h=createGuruHandler(provider);assert.equal((await h(req(false,false))).status,403);assert.equal((await h(req())).status,200);assert.deepEqual(calls,['105B','Bulbul'])});
test('guided turn distinguishes saved evidence from current exercise',async()=>{
 const h=createGuruHandler({...provider,coach:async input=>{assert.equal(input.evidence.lastExerciseId,'hold-sa');assert.equal(input.evidence.saHz,220);assert.deepEqual(input.allowedExercises,['steady-sa']);return {feedback:'Hold steadily',nextExerciseId:'steady-sa'}}},{maxTurns:1,trustedContext:async()=>({language:'gu-IN',exercise:'steady-sa',goal:'Steady voice',evidence:{calibrated:true,saHz:220,lastExerciseId:'hold-sa',status:'measured',withinTolerance:.8}})});
 assert.equal((await h(req(false,true,'review'))).status,200);
});
test('guide uses trusted intent rather than learner-supplied prompt',async()=>{
 const h=createGuruHandler({...provider,coach:async input=>{assert.equal(input.intent,'guide');assert.equal(input.question,'Guide my next exercise.');return {feedback:'Begin gently',nextExerciseId:input.allowedExercises[0]}}});
 assert.equal((await h(req(false,true,'guide'))).status,200);
 assert.equal((await h(req(true,true,'guide'))).status,400);
 assert.equal((await h(req(false,true,'invalid'))).status,400);
});
test('review rejects missing assessment before spending credits',async()=>{
 const h=createGuruHandler(provider,{maxTurns:1,trustedContext:async()=>({language:'gu-IN',exercise:'hold-sa',goal:'',evidence:{calibrated:false}})});
 assert.equal((await h(req(false,true,'review'))).status,400);
 assert.equal((await h(req(false,true,'guide'))).status,200);
});
test('quota counts upstream attempts and prevents repeated paid calls',async()=>{const h=createGuruHandler(provider,{maxTurns:1});assert.equal((await h(req())).status,200);assert.equal((await h(req())).status,429)});

test('trusted profile chooses the tutor voice and invalid choices spend no credits',async()=>{
 let selected='';
 const h=createGuruHandler({...provider,speak:async(_text,_language,voice)=>{selected=voice??'';return {base64:'AQID',mimeType:'audio/mpeg'}}},{maxTurns:1,trustedContext:async()=>({language:'gu-IN',exercise:'palta',goal:'',tutorVoice:'male',evidence:{calibrated:true}})});
 assert.equal((await h(req())).status,200);assert.equal(selected,'male');
 const form=new FormData();form.set('language','gu-IN');form.set('exercise','palta');form.set('goal','');form.set('question','Practice');form.set('evidence','{}');form.set('tutorVoice','unlisted');
 const bad=await createGuruHandler(provider)(new Request('http://localhost/api/guru/turn',{method:'POST',headers:{'x-swaram-guru':'local-v1'},body:form}));
 assert.equal(bad.status,400);
});
