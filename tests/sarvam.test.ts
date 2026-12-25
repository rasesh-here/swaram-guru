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
  const body=JSON.parse(init!.body as string);assert.equal(body.model,'sarvam-105b');assert.deepEqual(body.response_format.json_schema.schema.properties.nextExerciseId.enum,['hold-sa']);assert.equal(body.reasoning_effort,'none');const context=JSON.parse(body.messages[1].content);assert.equal(context.intent,'question');assert.equal(context.currentExercise.durationSeconds,4);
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
test('Bulbul selects a dedicated language persona',async()=>{
 const expected={'gu-IN':'pooja_gu_conversational','hi-IN':'mani_hi_conversational','en-IN':'aparna_en_edtech'};
 const provider=createSarvamProvider({apiKey:'mock-key',fetcher:async(_url,init)=>{const body=JSON.parse(init!.body as string);assert.equal(body.speaker,expected[body.language_code as keyof typeof expected]);return Response.json({audios:['AQID']})}});
 for(const language of ['gu-IN','hi-IN','en-IN'] as const)await provider.speak('Practice gently',language);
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
