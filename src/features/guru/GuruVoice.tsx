import {useEffect,useImperativeHandle,useRef,useState} from 'react';
import type {Ref} from 'react';
import {Mic,Volume2,Send,ArrowRight,Keyboard,X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {ExerciseId} from './core/curriculum';

type Intent='guide'|'review'|'question';
type Clip={audio:Blob;durationMs:number};
export type GuruVoiceHandle={review:()=>void};
type Props={ref?:Ref<GuruVoiceHandle>;onPractice:()=>void;language:'gu-IN'|'hi-IN'|'en-IN';exercise:ExerciseId;goal:string;evidence:unknown;disabled:boolean;authorized:boolean;authenticated:boolean;beforeAsk:()=>Promise<void>;onBusyChange:(x:boolean)=>void;onSignIn:()=>void};
type Answer={intent:Intent;question:string;feedback:string;audio?:{base64:string;mimeType:string};speechError?:string};
export function GuruVoice({ref,onPractice,language,exercise,goal,evidence,disabled,authorized,authenticated,beforeAsk,onBusyChange,onSignIn}:Props){
  const [question,setQuestion]=useState(''),[clip,setClip]=useState<Clip|null>(null),[recording,setRecording]=useState(false),[loading,setLoading]=useState(false),[answer,setAnswer]=useState<Answer|null>(null),[error,setError]=useState('');
  const [askingPermission,setAskingPermission]=useState(false),[typing,setTyping]=useState(false),[playing,setPlaying]=useState(false);
  const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<number|null>(null),mounted=useRef(true),request=useRef<AbortController|null>(null);
  const audioRef=useRef<HTMLAudioElement>(null),inFlight=useRef(false),stopMode=useRef<'save'|'send'|'discard'>('save');
  const busy=!authorized||disabled||recording||loading||askingPermission||playing;
  const draft=!!clip||!!question.trim();
  useEffect(()=>{onBusyChange(recording||loading||askingPermission||playing);},[recording,loading,askingPermission,playing,onBusyChange]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stopMode.current='discard';if(timer.current!==null)window.clearTimeout(timer.current);if(recorder.current&&recorder.current.state!=='inactive')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());request.current?.abort();};},[]);
  useEffect(()=>{if(answer?.audio&&!disabled)void audioRef.current?.play().catch(()=>{});},[answer]);
  useEffect(()=>{if(disabled)audioRef.current?.pause()},[disabled]);

  async function ask(intent:Intent='question',recordingClip?:Clip){
    const selected=recordingClip??clip;
    if(!authorized||disabled||inFlight.current||intent==='question'&&!selected&&!question.trim())return;
    inFlight.current=true;audioRef.current?.pause();setPlaying(false);setLoading(true);setError('');setAnswer(null);
    const controller=new AbortController();request.current=controller;
    const form=new FormData();form.set('intent',intent);form.set('language',language);form.set('exercise',exercise);form.set('goal',goal);form.set('evidence',JSON.stringify(evidence??{}));
    if(intent==='question'){
      if(selected){form.set('audio',selected.audio,'question');form.set('durationMs',String(selected.durationMs));}
      else form.set('question',question.trim());
    }
    try{
      await beforeAsk();
      const res=await fetch('/api/guru/turn',{method:'POST',headers:{'x-swaram-guru':'local-v1'},body:form,signal:controller.signal});
      const data=await res.json();
      if(!res.ok)throw Error(typeof data.error==='string'?data.error:'Guru service unavailable');
      if(typeof data.feedback!=='string'||typeof data.question!=='string')throw Error('Invalid Guru response');
      if(mounted.current){setAnswer({...data,intent});setClip(null);setQuestion('');setTyping(false)}
    }catch(e){if(mounted.current&&!controller.signal.aborted)setError(e instanceof Error?e.message:'Guru unavailable');}
    finally{inFlight.current=false;if(mounted.current)setLoading(false)}
  }

  async function record(){
    setError('');setClip(null);setTyping(false);setQuestion('');stopMode.current='save';setAskingPermission(true);
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording unavailable');
      const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
      if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;
      const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
      const r=new MediaRecorder(media,type?{mimeType:type}:undefined);recorder.current=r;
      const chunks:Blob[]=[];let started=0;
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      r.onstop=()=>{
        media.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;
        if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;
        if(!mounted.current)return;
        setRecording(false);
        if(stopMode.current==='discard')return;
        const blob=new Blob(chunks,{type:r.mimeType||chunks[0]?.type||'audio/webm'});const durationMs=Math.min(20000,performance.now()-started);
        if(blob.size&&durationMs>=150){const captured={audio:blob,durationMs};setClip(captured);if(stopMode.current==='send')void ask('question',captured)}
        else setError('No usable recording. Try again.');
      };
      r.onerror=()=>{stopMode.current='discard';if(mounted.current)setError('Recording failed. Retry.');if(r.state!=='inactive')r.stop()};
      started=performance.now();r.start();setRecording(true);
      timer.current=window.setTimeout(()=>{if(r.state!=='inactive')r.stop()},18000);
    }catch{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setError('Microphone not available. You can type a question instead.');}
    finally{if(mounted.current)setAskingPermission(false)}
  }

  useImperativeHandle(ref,()=>({review:()=>{if(draft){setError('Send or discard your question before requesting a correction.');return}if(!busy&&evidence!=null)void ask('review')}}));
  const languageLabel=language==='gu-IN'?'ગુજરાતી':language==='hi-IN'?'हिन्दी':'English';
  const opening=language==='gu-IN'?'આજે આપણે આરામથી રિયાઝ કરીશું. પહેલાં સાંભળો, પછી જાતે પ્રયત્ન કરો.':language==='hi-IN'?'आज आराम से रियाज़ करेंगे। पहले सुनिए, फिर स्वयं अभ्यास कीजिए।':'Take your time today. Listen, practise, then get one helpful correction.';
  return <article className="voice-panel guru-guidance" id="guru">
    <div className="guru-heading"><div className="guru-avatar"><img src="/favicon.svg" alt="" width="48" height="48"/></div><div className="flex-1 min-w-0"><p className="small-note">Your AI practice companion</p><h2>Guru's guidance</h2></div><span className="guru-language">{languageLabel}</span></div>
    <p className="guru-opening" lang={language}>{opening}</p>
    {!authorized?<div className="guru-actions">
      <Button onClick={authenticated?()=>window.location.reload():onSignIn}>{authenticated?'Reconnect to Guru':'Meet your Guru'} <ArrowRight size={16}/></Button>
      <span className="small-note">{authenticated?'Practice locally while account sync reconnects.':'Sign in for voice-led practice, or continue below without an account.'}</span>
    </div>:<>
      <div className="guru-actions">
        <Button disabled={busy||draft} onClick={()=>void ask('guide')}><Volume2 size={18}/>{loading?'Guru is preparing guidance':'Listen to Guru'}</Button>
        {evidence!=null&&<Button variant="outline" disabled={busy||draft} onClick={()=>void ask('review')}><Volume2 size={16}/>Hear correction</Button>}
        {!recording&&<Button variant="outline" disabled={busy||draft} onClick={()=>void record()}><Mic size={17}/>{askingPermission?'Requesting access':'Ask aloud'}</Button>}
        <Button variant="ghost" disabled={busy||!!clip} onClick={()=>setTyping(t=>!t)}><Keyboard size={16}/>{typing?'Hide text input':'Type a question'}</Button>
      </div>
      {(recording||clip||typing)&&<div className="voice-compose">
        {recording?<div className="flex flex-wrap items-center gap-2" role="status"><span className="small-note">Listening to your question, up to 18 seconds.</span><Button onClick={()=>{stopMode.current='send';recorder.current?.stop()}}><Send size={15}/>Stop and ask</Button><Button variant="ghost" onClick={()=>{stopMode.current='discard';recorder.current?.stop()}}><X size={15}/>Cancel</Button></div>:clip?<div className="flex flex-wrap items-center gap-2"><span className="small-note">{Math.max(1,Math.round(clip.durationMs/1000))}s recorded</span><Button disabled={busy} onClick={()=>void ask()}><Send size={15}/>Ask Guru</Button><Button variant="ghost" disabled={busy} onClick={()=>setClip(null)}>Discard</Button></div>:<>
        <label htmlFor="guru-question" className="sr-only">Ask a practice question</label>
        <textarea id="guru-question" value={question} onChange={e=>setQuestion(e.target.value.slice(0,2000))} disabled={busy} rows={2} placeholder="What should I focus on in my next attempt?"/>
        <div className="voice-actions"><span className="small-note">Ask in your own language.</span>{question.trim()&&<Button variant="ghost" disabled={busy} onClick={()=>setQuestion('')}>Discard</Button>}<Button disabled={busy||!question.trim()} onClick={()=>void ask()}><Send size={15}/>Ask Guru</Button></div></>}
      </div>}
      <p className="small-note mt-2">Only your requested guidance and spoken questions go to Sarvam. Your singing stays on this device.</p>
      {loading&&<p className="small-note mt-3" role="status">Guru is preparing your response.</p>}
      {error&&<p className="alert-text" role="alert">{error==='quota'?'Sarvam credits are exhausted. Check Indus before retrying.':error}</p>}
      {answer&&<div className="voice-response" aria-live="polite">
        <p className="question">{answer.intent==='question'?'You asked: '+answer.question:answer.intent==='guide'?'Before you practise':'Your last attempt'}</p>
        <p className="answer" lang={language}>{answer.feedback}</p>
        {answer.audio&&<audio ref={audioRef} controls className="mt-3 w-full" aria-label="Listen to Guru response" onPlay={()=>{if(disabled)audioRef.current?.pause();else setPlaying(true)}} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setPlaying(false)} src={'data:'+answer.audio.mimeType+';base64,'+answer.audio.base64}/>}
        {answer.speechError&&<p className="small-note mt-2">Voice playback unavailable. You can still read the response.</p>}
        <Button className="mt-4" disabled={disabled||recording||loading||askingPermission} onClick={()=>{audioRef.current?.pause();setPlaying(false);onPractice()}}>Let's practise <ArrowRight size={16}/></Button>
      </div>}
    </>}
  </article>;
}
