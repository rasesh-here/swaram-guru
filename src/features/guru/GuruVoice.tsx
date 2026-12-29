import {useEffect,useImperativeHandle,useRef,useState} from 'react';
import type {Ref} from 'react';
import {Mic,Volume2,Send,ArrowRight,Keyboard,X,Settings2,MessageCircle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {ExerciseId,TutorVoice} from './core/curriculum';
import {lessonOpening} from './core/lesson-copy';
import {PLAN_REASONS} from './core/adaptive-plan';
import type {PlanReason} from './core/adaptive-plan';
import {EXERCISES} from './core/curriculum';
import {normalizeSpeechRecording} from './core/speech-wave';
import './day4.css';

type Intent='guide'|'review'|'question'|'goal';
type LessonPlan={exerciseId:ExerciseId;reason:PlanReason};
type Clip={audio:Blob;durationMs:number};
export type GuruVoiceHandle={review:()=>void;guide:()=>void};
type Props={ref?:Ref<GuruVoiceHandle>;userId:string;authResolved:boolean;guided:boolean;onGuidedChange:(enabled:boolean)=>void;autoTurn:{id:number;intent:'guide'|'review'}|null;completed:boolean;hadPractice:boolean;passingAttempts:number;onPractice:()=>void;language:'gu-IN'|'hi-IN'|'en-IN';practiceLabel:string;tutorVoice:TutorVoice;onVoiceChange:(voice:TutorVoice)=>void;exercise:ExerciseId;goal:string;onGoalChange:(goal:string)=>void;onPlan:(plan:LessonPlan)=>void;evidence:unknown;disabled:boolean;authorized:boolean;authenticated:boolean;beforeAsk:()=>Promise<void>;onBusyChange:(x:boolean)=>void;onSignIn:()=>void};
type Answer={intent:Intent;question:string;feedback:string;audio?:{base64:string;mimeType:string};speechError?:string};
export function GuruVoice({ref,userId,authResolved,guided,onGuidedChange,autoTurn,completed,hadPractice,passingAttempts,onPractice,language,practiceLabel,tutorVoice,onVoiceChange,exercise,goal,onGoalChange,onPlan,evidence,disabled,authorized,authenticated,beforeAsk,onBusyChange,onSignIn}:Props){
  const [question,setQuestion]=useState(''),[clip,setClip]=useState<Clip|null>(null),[recording,setRecording]=useState(false),[loading,setLoading]=useState(false),[answer,setAnswer]=useState<Answer|null>(null),[error,setError]=useState('');
  const [settingsOpen,setSettingsOpen]=useState(false),[questionOpen,setQuestionOpen]=useState(false);
  const [goalDraft,setGoalDraft]=useState(goal),[goalEditing,setGoalEditing]=useState(!goal),[goalExpanded,setGoalExpanded]=useState(!!goal),[recordingPurpose,setRecordingPurpose]=useState<'question'|'goal'>('question');
  useEffect(()=>{setGoalDraft(goal);setGoalEditing(!goal);setGoalExpanded(!!goal)},[goal]);
  useEffect(()=>{
    // A transient guest view during session hydration must not consume a private draft.
    if(!authResolved||!authenticated||!authorized)return;
    try{
      const key='swaram-guru-goal-draft',raw=sessionStorage.getItem(key);if(!raw)return;
      sessionStorage.removeItem(key);
      const draft=JSON.parse(raw);
      if(draft.userId===userId&&typeof draft.goal==='string'&&draft.goal.trim()){
        setGoalDraft(draft.goal.trim().slice(0,500));setGoalEditing(true);setGoalExpanded(true);setSettingsOpen(true);
      }
    }catch{/* A malformed or unavailable session draft cannot affect saved progress. */}
  },[authResolved,authenticated,authorized,userId]);
  const [askingPermission,setAskingPermission]=useState(false),[typing,setTyping]=useState(false),[playing,setPlaying]=useState(false);
  const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<number|null>(null),mounted=useRef(true),request=useRef<AbortController|null>(null);
  const previewRef=useRef<HTMLAudioElement>(null),[previewing,setPreviewing]=useState(false),[previewError,setPreviewError]=useState('');
  const audioRef=useRef<HTMLAudioElement>(null),inFlight=useRef(false),stopMode=useRef<'save'|'send'|'discard'>('save');
  const busy=!authorized||disabled||recording||loading||askingPermission||playing||previewing;
  const draft=!!clip||!!question.trim();
  const handledTurn=useRef(0);
  useEffect(()=>{onBusyChange(recording||loading||askingPermission||playing||previewing);},[recording,loading,askingPermission,playing,previewing,onBusyChange]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stopMode.current='discard';if(timer.current!==null)window.clearTimeout(timer.current);if(recorder.current&&recorder.current.state!=='inactive')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());request.current?.abort();};},[]);
  useEffect(()=>{if(answer?.audio&&!disabled)void audioRef.current?.play().catch(()=>{});},[answer]);
  useEffect(()=>{if(disabled){audioRef.current?.pause();previewRef.current?.pause()}},[disabled]);
  useEffect(()=>{previewRef.current?.pause();setPreviewing(false);setPreviewError('');setAnswer(null)},[language,tutorVoice]);

  async function ask(intent:Intent='question',recordingClip?:Clip){
    const selected=recordingClip??clip;
    if(!authorized||disabled||inFlight.current||(intent==='question'&&!selected&&!question.trim()||intent==='goal'&&!selected))return;
    inFlight.current=true;audioRef.current?.pause();setPlaying(false);setLoading(true);setError('');setAnswer(null);
    const controller=new AbortController();request.current=controller;
    const form=new FormData();form.set('intent',intent);form.set('language',language);form.set('tutorVoice',tutorVoice);form.set('exercise',exercise);form.set('goal',goal);form.set('evidence',JSON.stringify(evidence??{}));
    try{
      if(intent==='question'||intent==='goal'){
        if(selected){
          const normalized=await normalizeSpeechRecording(selected.audio);
          form.set('audio',normalized.audio,'question.wav');form.set('durationMs',String(normalized.durationMs));
        }else form.set('question',question.trim());
      }
      await beforeAsk();
      const res=await fetch('/api/guru/turn',{method:'POST',headers:{'x-swaram-guru':'local-v1'},body:form,signal:controller.signal});
      const data=await res.json();
      if(!res.ok)throw Error(typeof data.error==='string'?data.error:'Guru service unavailable');
      if(intent==='goal'){
        if(typeof data.goalDraft!=='string'||!data.goalDraft.trim())throw Error('No clear goal heard. Try again.');
        if(mounted.current){setGoalDraft(data.goalDraft.slice(0,500));setGoalEditing(true);setGoalExpanded(true);setSettingsOpen(true);setClip(null)}
        return;
      }
      if(typeof data.feedback!=='string'||typeof data.question!=='string')throw Error('Invalid Guru response');
      if(mounted.current){if(data.lessonPlan&&Object.hasOwn(EXERCISES,data.lessonPlan.exerciseId)&&PLAN_REASONS.includes(data.lessonPlan.reason))onPlan(data.lessonPlan);setAnswer({...data,intent});setClip(null);setQuestion('');setTyping(false)}
    }catch(e){if(mounted.current&&!controller.signal.aborted)setError(e instanceof Error?e.message:'Guru unavailable');}
    finally{inFlight.current=false;if(mounted.current)setLoading(false)}
  }

  // One opt-in correction per finished attempt, after local measurement and profile sync.
  useEffect(()=>{
    if(!guided||!autoTurn||autoTurn.id<=handledTurn.current||busy||inFlight.current)return;
    handledTurn.current=autoTurn.id;
    if(!draft)void ask(autoTurn.intent);
  },[guided,autoTurn,busy,draft]);

  async function record(purpose:'question'|'goal'='question'){
    setRecordingPurpose(purpose);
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
        if(blob.size&&durationMs>=150){const captured={audio:blob,durationMs};setClip(captured);if(stopMode.current==='send')void ask(purpose,captured)}
        else setError('No usable recording. Try again.');
      };
      r.onerror=()=>{stopMode.current='discard';if(mounted.current)setError('Recording failed. Retry.');if(r.state!=='inactive')r.stop()};
      started=performance.now();r.start();setRecording(true);
      timer.current=window.setTimeout(()=>{if(r.state!=='inactive')r.stop()},18000);
    }catch{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setError('Microphone not available. You can type a question instead.');}
    finally{if(mounted.current)setAskingPermission(false)}
  }

  function startGuide(){
    if(!authenticated){onSignIn();return;}
    if(!authorized||draft||busy||completed)return;
    onGuidedChange(true);void ask('guide');
  }
  useImperativeHandle(ref,()=>({guide:startGuide,review:()=>{if(draft){setError('Send or discard your question before requesting a correction.');return}if(!busy&&evidence!=null)void ask('review')}}));
  const originalOpening=language==='gu-IN'?'ચાલો, આજે શાંતિથી રિયાઝ શરૂ કરીએ. પહેલાં ધ્યાનથી સાંભળો, પછી તમારા સહજ અવાજમાં ગાઓ. આપણે એક એક બાબત સુધારતા જઈશું.':language==='hi-IN'?'चलिए, आज आराम से रियाज़ शुरू करें। पहले ध्यान से सुनिए, फिर अपनी सहज आवाज़ में गाइए। हम एक-एक बात सुधारते चलेंगे।':'Let us begin gently. Listen first, then try it in your own voice. We will improve one thing at a time.';
  const opening=lessonOpening(language,completed,hadPractice,passingAttempts,originalOpening);
  return <article className="voice-panel guru-guidance" id="guru">
    <div className="guru-heading"><div className="guru-avatar"><img src="/favicon.svg" alt="" width="48" height="48"/></div><div className="flex-1 min-w-0"><h2>Guru's guidance</h2><p className="small-note">{guided?'Guided riyaz is on':'Your personal practice guide'}</p></div><Button variant="ghost" aria-expanded={settingsOpen} aria-controls="guru-settings" disabled={recording||loading||askingPermission||playing||previewing} onClick={()=>setSettingsOpen(v=>!v)}><Settings2 size={16}/> Tutor & goal</Button></div>
    <p className="guru-opening" lang={language}>{opening}</p>
    {!authorized?<div className="guru-actions">

      <Button variant="outline" disabled={disabled||previewing} onClick={authenticated?()=>window.location.reload():onSignIn}>{authenticated?'Reconnect to Guru':'Sign in for voice guidance'}</Button>

    </div>:
      <div className="guru-actions">
        <Button disabled={busy||draft||completed} onClick={startGuide}><Volume2 size={18}/>{loading?'Guru is preparing guidance':guided?'Listen to Guru':hadPractice?'Resume guided riyaz':'Begin guided riyaz'}</Button>
        {guided&&<Button variant="ghost" disabled={busy} onClick={()=>onGuidedChange(false)}>Pause guidance</Button>}
        {evidence!=null&&<Button variant="outline" disabled={busy||draft} onClick={()=>void ask('review')}><Volume2 size={16}/>Hear correction</Button>}
        <Button variant="outline" aria-expanded={questionOpen} aria-controls="guru-question-options" disabled={recording||askingPermission||loading||playing} onClick={()=>setQuestionOpen(v=>!v)}><MessageCircle size={16}/>Ask Guru</Button>
      </div>
    }
    {questionOpen&&authorized&&<div id="guru-question-options" className="guru-question-options"><Button variant="outline" disabled={busy||draft} onClick={()=>void record()}><Mic size={17}/>{askingPermission?'Requesting access':'Ask aloud'}</Button><Button variant="ghost" disabled={busy||!!clip} onClick={()=>setTyping(t=>!t)}><Keyboard size={16}/>{typing?'Hide text input':'Type a question'}</Button></div>}
    <div id="guru-settings" hidden={!settingsOpen}>
    <div className="voice-choice" role="group" aria-label="Tutor voice"><span className="small-note">Tutor voice</span><div className="voice-options">{(['female','male'] as const).map(voice=><button type="button" key={voice} disabled={disabled||recording||loading||playing||askingPermission||previewing} aria-pressed={tutorVoice===voice} onClick={()=>onVoiceChange(voice)}>{voice==='female'?'Female':'Male'}</button>)}</div><Button variant="ghost" disabled={disabled||recording||loading||playing||askingPermission} onClick={()=>{if(previewing){previewRef.current?.pause();return}setPreviewError('');void previewRef.current?.play().catch(()=>setPreviewError('Voice preview unavailable. Try again.'))}}><Volume2 size={15}/>{previewing?'Stop preview':'Preview voice'}</Button><audio ref={previewRef} preload="none" src={'/voices/'+language+'-'+tutorVoice+'.mp3'} onPlay={()=>setPreviewing(true)} onPause={()=>setPreviewing(false)} onEnded={()=>setPreviewing(false)} onError={()=>{setPreviewing(false);setPreviewError('Voice preview unavailable. Try again.')}}/></div>
    {previewError&&<p className="alert-text" role="alert">{previewError}</p>}
    <section className="goal-card" aria-label="Practice goal">
      <div className="goal-heading"><div><h3>Learning goal <small>(optional)</small></h3>{!goalExpanded&&<p className="small-note">{goal?'You have a confirmed goal.':goalDraft?'Your draft is not saved yet.':'Set a goal from your own practice or your teacher.'}</p>}</div><Button variant="ghost" aria-expanded={goalExpanded} aria-controls="guru-goal-panel" onClick={()=>setGoalExpanded(value=>!value)}>{goalExpanded?'Hide':goal||goalDraft?'View goal':'Set goal'}</Button></div>
      {goalExpanded&&<div id="guru-goal-panel"><p className="small-note">Guru uses your instruction only after you confirm it.</p>
      {goal&&!goalEditing?<><p className="goal-confirmed">Confirmed goal</p><p>{goal}</p><Button variant="ghost" disabled={disabled||recording||loading||playing||askingPermission} onClick={()=>{setGoalDraft(goal);setGoalEditing(true)}}>Edit goal</Button></>:<>
        <label className="sr-only" htmlFor="guru-goal">Learning goal draft</label><textarea id="guru-goal" value={goalDraft} maxLength={500} rows={2} disabled={disabled||recording||loading||playing||askingPermission} onChange={e=>setGoalDraft(e.target.value)} placeholder="Improve my pitch consistency"/>
        <div className="goal-controls"><Button disabled={!goalDraft.trim()||disabled||recording||loading||playing||askingPermission} onClick={()=>{onGoalChange(goalDraft.trim());setGoalEditing(false)}}>Confirm goal</Button>{authorized&&<Button variant="outline" disabled={busy||draft} onClick={()=>void record('goal')}><Mic size={16}/>Dictate goal</Button>}{goal&&<Button variant="ghost" disabled={disabled||recording||loading} onClick={()=>{setGoalDraft(goal);setGoalEditing(false)}}>Cancel edit</Button>}</div>
        {goal&&<p className="small-note">Current confirmed goal: {goal}</p>}
      </>}
      </div>}
    </section>
    </div>
    {authorized&&<>
      {(recording||clip||typing)&&<div className="voice-compose">
        {recording?<div className="flex flex-wrap items-center gap-2" role="status"><span className="small-note">{recordingPurpose==='goal'?'Listening to your goal, up to 18 seconds.':'Listening to your question, up to 18 seconds.'}</span><Button onClick={()=>{stopMode.current='send';recorder.current?.stop()}}><Send size={15}/>{recordingPurpose==='goal'?'Stop and transcribe':'Stop and ask'}</Button><Button variant="ghost" onClick={()=>{stopMode.current='discard';recorder.current?.stop()}}><X size={15}/>Cancel</Button></div>:clip?<div className="flex flex-wrap items-center gap-2"><span className="small-note">{Math.max(1,Math.round(clip.durationMs/1000))}s recorded</span><Button disabled={busy} onClick={()=>void ask(recordingPurpose)}><Send size={15}/>{recordingPurpose==='goal'?'Transcribe goal':'Ask Guru'}</Button><Button variant="ghost" disabled={busy} onClick={()=>setClip(null)}>Discard</Button></div>:<>
        <label htmlFor="guru-question" className="sr-only">Ask a practice question</label>
        <textarea id="guru-question" value={question} onChange={e=>setQuestion(e.target.value.slice(0,2000))} disabled={busy} rows={2} placeholder="What should I focus on in my next attempt?"/>
        <div className="voice-actions"><span className="small-note">Ask in your own language.</span>{question.trim()&&<Button variant="ghost" disabled={busy} onClick={()=>setQuestion('')}>Discard</Button>}<Button disabled={busy||!question.trim()} onClick={()=>void ask()}><Send size={15}/>Ask Guru</Button></div></>}
      </div>}
      {guided&&<p className="small-note mt-2">Guru will guide you after each measured attempt.</p>}
      {loading&&<p className="small-note mt-3" role="status">Guru is preparing your response.</p>}
      {error&&<p className="alert-text" role="alert">{error==='quota'?'Voice credits are exhausted. You can continue with local practice.':error==='daily quota reached'?"Today's voice guidance limit has been reached. You can continue practising locally.":error==='rate_limit'?'Guru voice is busy. Please try again in a moment.':error==='unavailable'||error==='bad_response'||error==='rejected'?'Guru voice is temporarily unavailable. Try again, or continue your practice locally.':error}</p>}
      {answer&&<div className="voice-response" aria-live="polite">
        <p className="question">{answer.intent==='question'?'You asked: '+answer.question:answer.intent==='guide'?'Before you practise':'Your last attempt'}</p>
        <p className="answer" lang={language}>{answer.feedback}</p>
        {answer.audio&&<audio ref={audioRef} controls className="mt-3 w-full" aria-label="Listen to Guru response" onPlay={()=>{if(disabled)audioRef.current?.pause();else setPlaying(true)}} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setPlaying(false)} src={'data:'+answer.audio.mimeType+';base64,'+answer.audio.base64}/>}
        {answer.speechError&&<p className="small-note mt-2">Voice playback unavailable. You can still read the response.</p>}
        {completed?<a className="btn btn-primary mt-4" href="/thanks">Finish for today <ArrowRight size={16}/></a>:<Button className="mt-4" disabled={disabled||recording||loading||askingPermission} onClick={()=>{audioRef.current?.pause();setPlaying(false);onPractice()}}>{practiceLabel} <ArrowRight size={16}/></Button>}
      </div>}
    </>}
  </article>;
}
