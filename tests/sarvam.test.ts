import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSarvamProvider, GuruProviderError} from '../server/providers/sarvam.ts';
const speech={audio:new Blob([new Uint8Array([1,2,3])],{type:'audio/webm;codecs=opus'}),durationMs:2000,language:'gu-IN' as const};
const lesson={language:'gu-IN' as const,question:'What should I practice?',evidence:{coverage:0.8,medianAbsoluteCents:38},allowedExercises:['hold-sa'] as const};
test('Saaras REST contract: real multipart and actual audio MIME',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(url,init)=>{
  assert.equal(url,'https://api.sarvam.ai/speech-to-text');assert.equal(new Headers(init!.headers).get('api-subscription-key'),'mock-key');
  assert.equal(new Headers(init!.headers).get('content-type'),null);
  const form=init!.body as FormData;assert.equal(form.get('model'),'saaras:v4');assert.equal(form.get('language_code'),'gu-IN');assert.equal((form.get('file') as File).name,'question.webm');
  return Response.json({transcript:'ગુજરાતી mock',request_id:'fixture'});
 }});
 assert.equal((await provider.transcribe(speech)).requestId,'fixture');
});
test('105B REST contract: schema-bounded single allowed lesson',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(url,init)=>{
  assert.equal(url,'https://api.sarvam.ai/v2/chat/completions');assert.equal(new Headers(init!.headers).get('authorization'),'Bearer mock-key');
  const body=JSON.parse(init!.body as string);assert.equal(body.model,'sarvam-105b');assert.deepEqual(body.response_format.json_schema.schema.properties.nextExerciseId.enum,['hold-sa']);assert.equal(body.reasoning_effort,'none');assert.ok(body.messages[0].content.includes('visible three-second count-in'));const context=JSON.parse(body.messages[1].content);assert.equal(context.intent,'question');assert.equal(context.currentExercise.durationSeconds,4);assert.equal(context.currentExercise.name,'સા પકડી રાખવો');assert.ok(!('allowedExercises' in context));
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({feedback:'Retry gently',nextExerciseId:'hold-sa'})}}]});
 }});
 assert.deepEqual(await provider.coach(lesson),{feedback:'Retry gently',nextExerciseId:'hold-sa'});
});
test('Bulbul REST contract: prose, persona, codec and language',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(url,init)=>{
  assert.equal(url,'https://api.sarvam.ai/text-to-speech');const body=JSON.parse(init!.body as string);
  assert.equal(body.model,'bulbul:v4-flash');assert.equal(body.language_code,'gu-IN');assert.equal(body.speaker,'pooja_gu_conversational');assert.equal(body.pace,0.88);assert.equal(body.speech_sample_rate,24000);assert.equal(body.text,'Practice gently');assert.equal(body.output_audio_codec,'mp3');
  return Response.json({audios:['AQID'],request_id:'fixture'});
 }});
 assert.equal((await provider.speak('Practice gently','gu-IN')).mimeType,'audio/mpeg');
});
test('Bulbul selects both dedicated personas for each supported language',async()=>{
 const expected=['pooja_gu_conversational','bhavik_gu_conversation','roopa_hi_companion','mani_hi_conversational','aparna_en_edtech','dev_en_conversational'];
 let index=0;
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(_url,init)=>{const body=JSON.parse(init!.body as string);assert.equal(body.speaker,expected[index++]);return Response.json({audios:['AQID']})}});
 for(const language of ['gu-IN','hi-IN','en-IN'] as const)for(const voice of ['female','male'] as const)await provider.speak('Practice gently',language,voice);
 assert.equal(index,6);
});
test('oversized/invalid input fails before any upstream fetch',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async()=>{throw Error('unexpected fetch')}});
 await assert.rejects(provider.transcribe({...speech,durationMs:21000}),{code:'invalid_input'});
 await assert.rejects(provider.coach({...lesson,allowedExercises:[]}),{code:'invalid_input'});
});
test('model cannot promote outside authoritative allowed set',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async()=>Response.json({choices:[{message:{content:'{"feedback":"go","nextExerciseId":"tap-pulse"}'}}]})});
 await assert.rejects(provider.coach(lesson),{code:'bad_response'});
});
test('credit error stays quota; no automatic retry or body leak',async()=>{
 let calls=0;const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async()=>{calls++;return Response.json({error:'private body'},{status:402})}});
 await assert.rejects(provider.transcribe(speech),(e:unknown)=>e instanceof GuruProviderError&&e.code==='quota'&&!e.message.includes('private body'));assert.equal(calls,1);
});
test('malformed responses fail safely',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async()=>Response.json({choices:[{finish_reason:'length',message:{content:''}}]})});
 await assert.rejects(provider.coach(lesson),{code:'bad_response'});
 await assert.rejects(provider.speak('Practice','gu-IN'),{code:'bad_response'});
});

test('native coach never reads exercise IDs aloud and ends a completed lesson',async()=>{
 let calls=0;
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(_url,init)=>{
  calls++;
  const body=JSON.parse(init!.body as string),context=JSON.parse(body.messages[1].content);
  assert.equal(context.evidence.lastExercise,'સરખો તાલ રાખવો');
  assert.ok(!('lastExerciseId' in context.evidence));
  return Response.json({choices:[{message:{content:JSON.stringify({feedback:'ફરીથી tap-pulse કરો.',nextExerciseId:'tap-pulse'})}}]});
 }});
 const input={...lesson,allowedExercises:['tap-pulse'] as const,intent:'review' as const,evidence:{lastExerciseId:'tap-pulse',status:'measured',foundationCompleted:false}};
 const corrected=await provider.coach(input);assert.ok(!corrected.feedback.includes('tap-pulse'));assert.equal(calls,1);
 const finished=await provider.coach({...input,evidence:{...input.evidence,foundationCompleted:true}});
 assert.ok(finished.feedback.includes('પૂરો થયો'));assert.equal(calls,1);
});

test('pattern feedback uses measured note and direction, never an LLM guess',async()=>{
 let calls=0;
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async()=>{calls++;throw Error('pattern review must use measured correction')}});
 const answer=await provider.coach({...lesson,intent:'review',tutorVoice:'male',allowedExercises:['sargam'],evidence:{status:'measured',notesMatched:6,notesTotal:7,weakestNote:'Ga',weakestDirection:'lower'}});
 assert.ok(answer.feedback.includes('ગા સ્વર થોડો ઊંચો હતો'));
 assert.ok(answer.feedback.includes('નીચો લેવાનો'));
 assert.equal(calls,0);
});


test('the first guide refers to finding Sa rather than an already calibrated hold',async()=>{
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(_url,init)=>{
  const body=JSON.parse(init!.body as string),context=JSON.parse(body.messages[1].content);
  assert.equal(context.currentExercise.name,'Find your Sa');
  assert.equal(context.currentExercise.durationSeconds,4);
  assert.equal(context.evidence.calibrated,false);
  return Response.json({choices:[{message:{content:JSON.stringify({feedback:'Wait for the countdown, then hold a comfortable note.',nextExerciseId:'hold-sa'})}}]});
 }});
 await provider.coach({...lesson,language:'en-IN',intent:'guide',evidence:{calibrated:false}});
});
