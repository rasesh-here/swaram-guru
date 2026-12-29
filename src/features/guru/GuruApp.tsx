import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Globe, Mic, Timer, RotateCcw, ShieldCheck, Headphones, Volume2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { assessHeldPitch, assessTapTempo, assessPattern, noteFrequency, calibrateSa, centsBetween } from './core/assessment';
import type { Retry, SaCalibration, PatternReport } from './core/assessment';
import { nextPractice, EXERCISES, PATTERN_SLOT_MS } from './core/curriculum';
import type { Attempt, ExerciseId } from './core/curriculum';
import { useGuruCapture } from './core/useGuruCapture';
import { MIN_PITCH_RMS } from './core/pitch-estimator';
import {useReferenceDemo} from './core/useReferenceDemo';
import {COUNT_IN_MS,countInSeconds} from './core/count-in';
import {lessonUi,microphoneUi,sessionUi} from './core/lesson-ui';
import {localizedCue,localizedFeedback,exerciseName,practiceClosing,patternFeedback} from './core/lesson-copy';
import {GuruVoice} from './GuruVoice';
import type {GuruVoiceHandle} from './GuruVoice';
import {PatternLane} from './PatternLane';
import {PracticeInstrument} from './PracticeInstrument';
import {LearningJourney} from './LearningJourney';
import {learningPath} from './core/learning-path';

import {usePracticeProfile} from './hooks/usePracticeProfile';
import {comparePractice,reasonCopy} from './core/adaptive-plan';

const percent=(x:number)=>Math.round(x*100)+'%';
const tonicOptions=Array.from({length:37},(_,i)=>{
  const midi=36+i;
  return {hz:Number((440*2**((midi-69)/12)).toFixed(2)),label:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][midi%12]+(Math.floor(midi/12)-1)};
});


const feedback: Record<string,string> = {
  'raise':'Your pitch was generally low. Try a little higher, without straining.',
  'lower':'Your pitch was generally high. Relax and try a little lower.',
  'steady':'You approached the target, but pitch varied. Try a more relaxed, steady hold.',
  'faster':'Your taps were slower than the target. Watch the pulse and try slightly faster.',
  'slower':'Your taps were faster than the target. Allow a little more time between taps.',
  'steadier':'Your tap timing varied. Concentrate on one steady pulse.',
  'on_target':'Good control. Repeat once to confirm consistency.',
};


export function GuruApp({userId,authenticated=false,authResolved=true,onSignIn}:{userId:string;authenticated?:boolean;authResolved?:boolean;onSignIn:()=>void}) {
  const {progress,setProgress,cloudReady,accountLoading,syncMessage,saveAttempt,syncBeforeVoice,recentAttempts}=usePracticeProfile(userId,authenticated);
  const comparison=comparePractice(recentAttempts);

  const [guided,setGuided]=useState(false);
  const [autoTurn,setAutoTurn]=useState<{id:number;intent:'guide'|'review'}|null>(null);
  const turnId=useRef(0);
  const queueGuidance=(intent:'guide'|'review')=>{if(guided&&authenticated&&cloudReady){setAutoTurn({id:++turnId.current,intent});}};
  const [preferencesOpen,setPreferencesOpen]=useState(false); const [micOpen,setMicOpen]=useState(false);
  const [stageMode,setStageMode]=useState<'calibration'|'practice'>('calibration');
  const [calibration,setCalibration]=useState<SaCalibration|Retry|null>(null);
  const [manualOpen,setManualOpen]=useState(false),[manualHz,setManualHz]=useState<number|null>(null),[chosenSa,setChosenSa]=useState(false);
  const [result,setResult]=useState<Attempt|null>(null);
  const [patternResult,setPatternResult]=useState<PatternReport|null>(null);
  const [patternError,setPatternError]=useState('');
  const [tapCount,setTapCount]=useState(0);
  const [tapElapsed,setTapElapsed]=useState(0);
  const [tapping,setTapping]=useState(false);
  const tapCountdown=tapping?countInSeconds(-tapElapsed):0;
  const tapTimes=useRef<number[]>([]);
  const tapStart=useRef(0);
  const tapTimer=useRef<number|null>(null);
  const capture=useGuruCapture();
  const demo=useReferenceDemo();
  const exercise=EXERCISES[progress.exercise];
  const copy=lessonUi(progress.language),micCopy=microphoneUi(progress.language),flow=sessionUi(progress.language);
  const [heardReference,setHeardReference]=useState<string|null>(null);
  const retryText:Record<Retry['reason'],string>={insufficient_signal:copy.insufficient,unstable_sa:copy.unstable,invalid_input:copy.invalid};
  const [voiceBusy,setVoiceBusy]=useState(false);
  const guru=useRef<GuruVoiceHandle>(null);
  const practicing=capture.phase!=='idle'||tapping;
  const busy=practicing||voiceBusy||accountLoading||demo.active;
  useEffect(()=>()=>{if(tapTimer.current!==null) window.clearInterval(tapTimer.current)},[]);
  const finishAttempt=(attempt:Attempt)=>{
    setResult(attempt);
    if(attempt.result.status==='retry'&&attempt.result.reason==='insufficient_signal'&&attempt.exerciseId!=='tap-pulse')setMicOpen(true);
    saveAttempt(attempt);

    setProgress(p=>{
      const decision=nextPractice(p.exercise,p.passingAttempts,attempt);
      const planReason=decision.reason==='advance'?'advance':decision.reason==='practice_complete'?'complete':decision.reason==='repeat_for_signal'?'signal':decision.passingAttempts===1?'confirm':'accuracy';
      return {...p,planReason,exercise:decision.exerciseId,passingAttempts:decision.passingAttempts,lastPracticed:new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),completed:decision.reason==='practice_complete'};
    });
    if(attempt.result.status!=='retry'||attempt.result.reason!=='insufficient_signal'||attempt.exerciseId==='tap-pulse')queueGuidance('review');
  };
  function calibrate(){
    setStageMode('calibration');setChosenSa(false);setCalibration(null);setResult(null);setPatternResult(null);setPatternError('');
    void capture.capture(4000,w=>{
      const r=calibrateSa(w);setCalibration(r);if(r.status==='retry')setMicOpen(true);else setMicOpen(false);
      if(r.status==='measured') {

        setProgress(p=>({...p,saHz:r.saHz,planReason:'continue',exercise:'hold-sa',completed:false,passingAttempts:0,lastPracticed:null}));
        queueGuidance('guide');
      }
    });
  }
  function chooseReference(){
    if(manualHz===null||busy)return;
    setCalibration(null);setResult(null);setPatternResult(null);setChosenSa(true);setManualOpen(false);
    setProgress(p=>({...p,saHz:manualHz,planReason:'continue',exercise:'hold-sa',completed:false,passingAttempts:0,lastPracticed:null}));
    queueGuidance('guide');
  }
  function startPitch(){
    if(progress.completed || progress.saHz===null || exercise.kind==='tap')return;
    setStageMode('practice');setChosenSa(false);setResult(null);setCalibration(null);setPatternResult(null);setPatternError('');
    const target=progress.saHz;
    if(exercise.kind==='pattern'&&exercise.notes){
      const notes=exercise.notes;
      if(notes.some(degree=>noteFrequency(target,degree)>2000)){setPatternError('Your reference is too high for this drill. Set a comfortable lower Sa first.');return;}
      const id=exercise.id as 'sargam'|'palta';
      void capture.capture(exercise.durationMs,w=>{const report=assessPattern(w,target,notes,PATTERN_SLOT_MS,exercise.toleranceCents);setPatternResult(report);finishAttempt({exerciseId:id,result:report.summary});});
      return;
    }
    const id=exercise.id as 'hold-sa'|'steady-sa';
    void capture.capture(exercise.durationMs,w=>finishAttempt({exerciseId:id,result:assessHeldPitch(w,target,exercise.toleranceCents)}));
  }
  function playExample(){
    setHeardReference(exercise.id+':'+progress.saHz);
    if(exercise.kind==='tap'){void demo.play({kind:'pulse',bpm:exercise.targetBpm??60});return;}
    if(progress.saHz===null)return;
    if(exercise.notes){
      const frequencies=exercise.notes.map(degree=>noteFrequency(progress.saHz!,degree));
      if(frequencies.some(hz=>hz>2000)){setPatternError('Set a lower comfortable Sa before this exercise.');return;}
      void demo.play({kind:'pattern',frequencies,slotMs:PATTERN_SLOT_MS});return;
    }
    void demo.play({kind:'pitch',frequency:progress.saHz});
  }
  function stopTap(cancel=false){
    if(tapTimer.current!==null)window.clearInterval(tapTimer.current);
    tapTimer.current=null;setTapping(false);
    if(!cancel)finishAttempt({exerciseId:'tap-pulse',result:assessTapTempo(tapTimes.current,EXERCISES['tap-pulse'].targetBpm!)});
  }
  function startTap(){
    if(progress.completed)return;
    setResult(null);setCalibration(null);setPatternResult(null);setPatternError('');setTapCount(0);setTapElapsed(-COUNT_IN_MS);tapTimes.current=[];tapStart.current=performance.now()+COUNT_IN_MS;setTapping(true);
    tapTimer.current=window.setInterval(()=>{
      const e=performance.now()-tapStart.current;setTapElapsed(Math.min(e,exercise.durationMs));
      if(e>=exercise.durationMs)stopTap();
    },30);
  }
  function tap(){
    if(!tapping||performance.now()<tapStart.current)return;
    tapTimes.current.push(performance.now());setTapCount(tapTimes.current.length);
  }
  const patternIndex=exercise.notes?Math.min(exercise.notes.length-1,demo.active?demo.step:capture.phase==='recording'?Math.floor(capture.elapsed/PATTERN_SLOT_MS):0):0;
  const activeTarget=progress.saHz!==null&&exercise.notes?noteFrequency(progress.saHz,exercise.notes[patternIndex]):progress.saHz;
  const liveCents=capture.frequency&&capture.frequency>=50&&capture.frequency<=2000&&activeTarget!==null&&activeTarget<=2000?Math.round(centsBetween(capture.frequency,activeTarget)):null;
  const duration=capture.duration;
  const pulseMs=60000/(exercise.targetBpm??60);
  const pulse=tapping && tapElapsed>=0 && tapElapsed%pulseMs<150;

  const actionRef=useRef<HTMLButtonElement>(null);
  const tapRef=useRef<HTMLButtonElement>(null);
  const [mobileAction,setMobileAction]=useState(false);
  useEffect(()=>{
    const el=actionRef.current;
    if(!el||!('IntersectionObserver' in window))return;
    const observer=new IntersectionObserver(entries=>setMobileAction(!entries[0].isIntersecting),{threshold:.15});
    observer.observe(el);
    return()=>observer.disconnect();
  },[progress.saHz,progress.exercise]);
  useEffect(()=>{if(tapping&&tapCountdown===0)tapRef.current?.focus()},[tapping,tapCountdown]);

  const calibrating=progress.saHz===null||(capture.phase!=='idle'&&stageMode==='calibration');
  const mode=calibrating?'calibration':exercise.kind==='tap'?'tap':'pitch';
  const activeStep=calibrating?(practicing?1:0):practicing?1:demo.active?0:result?.exerciseId===exercise.id?2:heardReference===exercise.id+':'+progress.saHz?1:0;
  const steps=calibrating?[flow.prepare,flow.find,flow.review]:[flow.listen,flow.practise,flow.review];
  const name=calibrating?copy.first:exerciseName(progress.language,exercise.id);
  const description=localizedCue(progress.language,calibrating?'calibration':exercise.id,calibrating?'After the countdown, hold a comfortable Sa for four seconds.':exercise.instruction);
  const action=calibrating?calibrate:exercise.kind!=='tap'?startPitch:startTap;
  const actionLabel=calibrating?copy.findSa:exercise.kind==='pattern'?copy.swars:exercise.kind==='pitch'?copy.hold:copy.rhythm;
  const exampleLabel=exercise.kind==='tap'?copy.hearRhythm:exercise.kind==='pattern'?copy.hearSwars:copy.hearSa;
  const startLabel=calibrating?copy.findSa:exampleLabel;
  const resetPath=()=>{setGuided(false);setAutoTurn(null);setResult(null);setPatternResult(null);setPatternError('');setProgress(p=>({...p,planReason:'start',exercise:'hold-sa',completed:false,passingAttempts:0,lastPracticed:null}));};
  const active=capture.phase!=='idle'||tapping;
  const elapsed=tapping?Math.max(0,tapElapsed):capture.elapsed;
  const countdown=tapping?tapCountdown:capture.countdown;
  const stageDuration=tapping?exercise.durationMs:capture.phase==='recording'?duration:calibrating?4000:exercise.durationMs;
  const timeRemaining=Math.max(0,Math.ceil((stageDuration-elapsed)/1000));
  const path=learningPath(progress);
  const bluetoothInput=/bluetooth|headset|buds/i.test(capture.actualInput)||capture.inputs.some(input=>input.deviceId===capture.device&&/bluetooth|headset|buds/i.test(input.label));
  const builtInMic=capture.inputs.find(input=>/microphone array|internal|built.in|realtek/i.test(input.label)&&!/bluetooth|headset|buds|virtual|stereo mix/i.test(input.label));

  return (
    <section aria-label="Swaram Guru practice" id="practice" className="guru-workspace">
      <header className="page-intro guru-intro">
        <div>

          <h1 className="page-heading">Daily riyaz</h1>
          <p>Your next lesson, at your pace.</p>
        </div>
        <div className="guru-header-controls">
          <label className="guru-language-picker" htmlFor="guru-language"><span><Globe size={16} aria-hidden="true"/> Language / ભાષા / भाषा</span>
            <select id="guru-language" aria-label="Guru language" value={progress.language} disabled={busy} onChange={e=>setProgress(p=>({...p,language:e.target.value as typeof p.language}))}>
              <option value="gu-IN">Gujarati (ગુજરાતી)</option><option value="hi-IN">Hindi (हिन्दी)</option><option value="en-IN">English</option>
            </select>
          </label>

        </div>
      </header>
      <LearningJourney progress={progress}/>
      <div className="studio-grid">
        <div className="studio-main">

          <article className="stage" id="practice-stage" aria-label={name}>
            <div className="stage-copy">
              <div className="stage-label">{path.complete?'Practice complete':'Lesson '+(path.count+1)+' of '+path.total+' / '+(calibrating?'Sa calibration':exercise.kind==='tap'?'Laya':exercise.kind==='pattern'?'Swar':'Sur')}</div>
              {!progress.completed&&<div className="stage-flow" aria-label="Practice steps">{steps.map((step,i)=><span key={i} data-current={i===activeStep} aria-current={i===activeStep?'step':undefined}>{i+1}<span>{step}</span></span>)}</div>}
              <h2>{progress.completed?'Foundation complete':name}</h2>
              <p lang={progress.language}>{progress.completed?'Your foundation practice is complete. Take a moment to appreciate the effort. When you are ready, repeat it to keep your sur and laya fresh.':description}</p>
              {!progress.completed&&!practicing&&!demo.active&&<button type="button" className="stage-guide-link" disabled={busy} onClick={()=>{if(guided){document.getElementById('guru')?.scrollIntoView({block:'start'});return}if(authenticated&&!cloudReady){document.getElementById('guru')?.scrollIntoView({block:'start'});return}guru.current?.guide()}}>{guided?<Check size={14}/>:<Volume2 size={15}/>} {guided?flow.guided:flow.guide}</button>}
              <div className="stage-actions">
                {progress.completed?<Button disabled={busy} onClick={resetPath}><RotateCcw size={16}/>Practise foundation again</Button>:tapping?<Button ref={tapRef} disabled={tapCountdown>0} onClick={tap}><Timer size={18}/>{tapCountdown>0?copy.ready:copy.tap}</Button>:<Button ref={actionRef} disabled={busy} onClick={action}>{exercise.kind==='tap'&&!calibrating?<Timer size={18}/>:<Mic size={18}/>} {capture.phase==='requesting'?copy.mic:capture.phase==='countdown'?copy.ready:capture.phase==='recording'?copy.listening:actionLabel}<ArrowRight size={16} aria-hidden="true"/></Button>}
                {!calibrating&&!active&&!progress.completed&&(demo.active?<Button variant="outline" onClick={demo.stop}>Stop example</Button>:<Button variant="outline" disabled={busy} onClick={playExample}><Headphones size={16}/>{exampleLabel}</Button>)}
                {capture.phase!=='idle'&&<Button variant="outline" onClick={capture.cancel}>{copy.cancel}</Button>}
                {tapping&&<Button variant="outline" onClick={()=>stopTap(true)}>{copy.cancel}</Button>}
              </div>
              {patternError&&<p role="alert" className="error">{patternError}</p>}
              {demo.error&&<p role="alert" className="error">{demo.error}</p>}
              {demo.active&&<p role="status" className="stage-note">{copy.afterExample}</p>}
              {countdown>0&&<p role="status" className="stage-note">{tapping?copy.waitPulse:copy.waitSing}</p>}
              {capture.error&&<p role="alert" className="error">{capture.error}</p>}
              {capture.phase==='requesting'&&<p role="status" className="stage-note">{copy.permission}</p>}
              {!calibrating&&!progress.completed&&<div className="lesson-streak" aria-label={`${progress.passingAttempts} of 2 consecutive passes`}><span data-filled={progress.passingAttempts>=1}/><span data-filled={false}/><small>{progress.passingAttempts} of 2 steady attempts</small></div>}
              {mode!=='tap'&&!progress.completed&&<div className="mic-diagnostics">
                <button type="button" className="mic-toggle" aria-expanded={micOpen} aria-controls="mic-settings" onClick={()=>setMicOpen(v=>!v)}><Mic size={14}/>{micCopy.input}<ChevronDown size={14}/></button>
                {micOpen&&<div id="mic-settings">
                  <label className="sr-only" htmlFor="practice-microphone">{micCopy.input}</label>
                  <select id="practice-microphone" value={capture.device} disabled={busy} onChange={e=>capture.setDevice(e.target.value)}>
                    <option value="">{micCopy.defaultInput}</option>
                    {capture.inputs.map((input,i)=><option key={input.deviceId} value={input.deviceId}>{input.label||'Microphone '+(i+1)}</option>)}
                  </select>
                  {capture.actualInput&&<p className="stage-note">{micCopy.activeInput}: {capture.actualInput}</p>}
                  {(bluetoothInput||capture.processing)&&<p className="bt-hint">{micCopy.processing}</p>}
                  {bluetoothInput&&builtInMic&&builtInMic.deviceId!==capture.device&&<Button variant="outline" disabled={busy} onClick={()=>capture.setDevice(builtInMic.deviceId)}>{micCopy.useLaptop}</Button>}
                </div>}
                {(capture.phase==='countdown'||capture.phase==='recording')&&<div className="mic-level"><div><span>{micCopy.level}</span><span>{capture.frequency!==null?micCopy.pitch:capture.level>=MIN_PITCH_RMS?micCopy.sound:micCopy.quiet}</span></div><meter aria-label="Microphone input level" min={0} max={100} value={capture.level>0?Math.max(0,Math.min(100,(20*Math.log10(capture.level)+80)*100/80)):0}/></div>}
              </div>}
              {calibrating&&calibration?.status==='retry'&&<div className="stage-retry" role="status"><strong>{copy.retry}{calibration.coverage!==undefined?' · '+percent(calibration.coverage)+' '+micCopy.coverage:''}</strong><p>{calibration.reason==='insufficient_signal'?(capture.peakLevel<MIN_PITCH_RMS?micCopy.weak:micCopy.unsteady):retryText[calibration.reason]}</p><p>{bluetoothInput?'Switch to the laptop microphone, then try a comfortable Sa after the countdown.':micCopy.change}</p></div>}
              {calibrating&&!practicing&&<div className="mic-diagnostics">
                <button type="button" className="mic-toggle" aria-expanded={manualOpen} aria-controls="manual-sa" disabled={voiceBusy||accountLoading} onClick={()=>{if(demo.active)demo.stop();setManualOpen(v=>!v)}}>{micCopy.manual}<ChevronDown size={14}/></button>
                {manualOpen&&<div id="manual-sa" className="space-y-2">
                  <p className="stage-note">{micCopy.manualHelp}</p>
                  <label className="sr-only" htmlFor="manual-sa-note">{micCopy.note}</label>
                  <select id="manual-sa-note" value={manualHz??''} disabled={busy} onChange={e=>setManualHz(e.target.value?Number(e.target.value):null)}>
                    <option value="">{micCopy.note}</option>{tonicOptions.map(note=><option key={note.hz} value={note.hz}>{note.label} ({note.hz} Hz)</option>)}
                  </select>
                  <div className="stage-actions">{demo.active?<Button variant="outline" onClick={demo.stop}> {copy.cancel}</Button>:<Button variant="outline" disabled={busy||manualHz===null} onClick={()=>{if(manualHz!==null)void demo.play({kind:'pitch',frequency:manualHz})}}>{copy.hearSa}</Button>}
                  <Button disabled={busy||manualHz===null} onClick={chooseReference}>{micCopy.useReference}</Button></div>
                </div>}
              </div>}
              {capture.diagnostics&&(calibration?.status==='retry'||result?.result.status==='retry')&&<div className="stage-retry" role="status">
                <strong>{micCopy.inputCheck}</strong>
                <p>{micCopy.activeInput}: {capture.actualInput||micCopy.defaultInput} ({Math.round(capture.diagnostics.sampleRate/100)/10} kHz)</p>
                <p>{micCopy.signal}: {capture.diagnostics.signalPercent}% · {micCopy.pitch}: {capture.diagnostics.pitchPercent}% · {micCopy.peak}: {capture.diagnostics.peakDb===null?'No signal':capture.diagnostics.peakDb+' dBFS'}</p>
                <p>{capture.diagnostics.signalPercent<75?(bluetoothInput?micCopy.bluetoothDropout:micCopy.dropout):micCopy.unsteady}</p>
                <p className="stage-note">{capture.diagnostics.frames} frames · {capture.diagnostics.mutedFrames} unavailable · {capture.diagnostics.mode==='clock'?'Audio clock':'Analyser'}</p>
              </div>}
              <p className="stage-note quiet-privacy"><ShieldCheck size={14} aria-hidden="true"/> Singing stays on this device</p>
            </div>
            <PracticeInstrument mode={mode} phase={capture.phase} countdown={countdown} language={progress.language} tolerance={exercise.toleranceCents??35} tapping={tapping} frequency={capture.frequency} target={calibrating?progress.saHz:activeTarget} cents={liveCents} elapsed={active?elapsed:0} duration={stageDuration} tapCount={tapCount} bpm={exercise.targetBpm??60} pulse={pulse} demoActive={demo.active}/>
            {!calibrating&&!progress.completed&&exercise.notes&&<PatternLane notes={exercise.notes} language={progress.language} activeIndex={patternIndex} active={demo.active||capture.phase==='recording'} listening={demo.active}/>}
            <div className="stage-bottom"><span>{countdown>0?<strong>Starting in {countdown}s</strong>:active?<strong>{timeRemaining}s remaining</strong>:<strong>{Math.round(stageDuration/1000)} sec exercise</strong>}</span><span>{progress.saHz===null?'Reference not set':('Reference '+progress.saHz.toFixed(1)+' Hz')}</span></div>
          </article>
          {chosenSa&&<div className="result-sheet calibration-success" role="status"><h3>{micCopy.referenceChosen}</h3><p>{micCopy.manualResult}</p><div className="metric-strip"><Metric title="Sa" value={progress.saHz+' Hz'}/></div></div>}
          {calibration?.status==='measured'&&<div className="result-sheet calibration-success" role="status">
            <h3>{calibration.status==='measured'?copy.calibrated:copy.retry}</h3>
            <p lang={progress.language}>{copy.readyNext}</p>{calibration.coverage<.5&&<p className="small-note">{micCopy.brief}</p>}<div className="metric-strip"><Metric title="Your Sa" value={calibration.saHz+' Hz'}/><Metric title="Voiced coverage" value={percent(calibration.coverage)}/><Metric title="Pitch spread" value={calibration.spreadCents+' cents'}/></div>
          </div>}
          {result&&<article className="result-sheet" aria-live="polite">
            <div className="section-heading"><h3>{EXERCISES[result.exerciseId].title}</h3><span className="small-note">Your last attempt</span></div>
            {patternResult&&patternResult.notes.length>0&&<PatternLane notes={patternResult.notes.map(note=>note.degree)} language={progress.language} results={patternResult.notes} activeIndex={-1} active={false} listening={false}/>}
            {result.result.status==='retry'?<p>{retryText[result.result.reason]}</p>:<>
              <p lang={progress.language}>{progress.completed?practiceClosing(progress.language):'notesTotal' in result.result?patternFeedback(progress.language,result.result):result.exerciseId!==progress.exercise?localizedFeedback(progress.language,'advance','Good work. Now try the next exercise.')+' '+exerciseName(progress.language,progress.exercise):localizedFeedback(progress.language,result.result.correction,feedback[result.result.correction])}</p>
              <div className="metric-strip">
                <Metric title={'notesTotal' in result.result?'Swars matched':'Within tolerance'} value={'notesTotal' in result.result?result.result.notesMatched+'/'+result.result.notesTotal:percent(result.result.withinTolerance)}/>
                {'medianAbsoluteCents' in result.result?<><Metric title="Median pitch error" value={result.result.medianAbsoluteCents+' cents'}/><Metric title="Voiced coverage" value={percent(result.result.coverage)}/></>:<><Metric title="Estimated tempo" value={result.result.estimatedBpm+' BPM'}/><Metric title="Median timing error" value={result.result.medianAbsoluteErrorMs+' ms'}/></>}
              </div>
              <p className="flex items-center gap-2"><ArrowRight size={16}/>{progress.completed?'Foundation complete. Well practised.':('Up next: '+EXERCISES[progress.exercise].title)}</p>
              {progress.completed&&<a className="btn btn-primary mt-4" href="/thanks">Finish for today <ArrowRight size={16}/></a>}
            </>}
            {authenticated&&cloudReady&&<Button variant="outline" className="mt-4" disabled={busy} onClick={()=>{document.getElementById('guru')?.scrollIntoView({block:'start'});guru.current?.review()}}>Hear Guru's correction <ArrowRight size={16}/></Button>}
          </article>}
          <GuruVoice ref={guru} userId={userId} authResolved={authResolved} guided={guided} onGuidedChange={enabled=>{setGuided(enabled);setAutoTurn(null)}} autoTurn={autoTurn} completed={progress.completed} hadPractice={progress.lastPracticed!==null} passingAttempts={progress.passingAttempts} onPractice={()=>{if(practicing||accountLoading||demo.active)return;document.getElementById('practice-stage')?.scrollIntoView({block:'start'});if(calibrating)action();else playExample()}} language={progress.language} practiceLabel={startLabel} tutorVoice={progress.tutorVoice} onVoiceChange={tutorVoice=>setProgress(p=>({...p,tutorVoice}))} exercise={progress.exercise} goal={progress.goal} onGoalChange={goal=>setProgress(p=>({...p,goal}))} onPlan={plan=>setProgress(p=>({...p,planReason:plan.reason,...(plan.reason==='review'&&plan.exerciseId!==p.exercise?{exercise:plan.exerciseId,passingAttempts:0,completed:false}:{})}))} evidence={result?.result} disabled={practicing||accountLoading||demo.active} authorized={authenticated&&cloudReady} authenticated={authenticated} beforeAsk={syncBeforeVoice} onBusyChange={setVoiceBusy} onSignIn={onSignIn}/>
        </div>
        <aside className="journey" id="journey" aria-label="Your learning path">




          <details className="recap-card progress-details"><summary>Practice history and lesson plan <ChevronDown size={16}/></summary><section aria-label="Your adaptive lesson"><h3>{progress.lastPracticed?'Your next riyaz':'Your lesson plan'}</h3><p lang={progress.language}>{reasonCopy[progress.planReason][progress.language]}</p><p><strong>{name}</strong></p>{comparison&&<><p>Last two comparable measured attempts: {exerciseName(progress.language,comparison.exerciseId)}</p><div className="recap-values"><strong>{percent(comparison.previous)}</strong><ArrowRight size={14}/><strong>{percent(comparison.latest)}</strong><span>{comparison.change===0?'Unchanged':(comparison.change>0?'+':'')+comparison.change+' percentage points'}</span></div><p>Same exercise{comparison.exerciseId==='tap-pulse'?' and target tempo':' and reference Sa'}. Not a comparative rating of your voice.</p></>}</section>
          {recentAttempts.length>0&&<section className="practice-history" aria-label="Recent practice"><h3>Recent attempts</h3><ul>{recentAttempts.slice(0,3).map(item=><li key={item.id}><div><strong>{EXERCISES[item.exerciseId].title}</strong><small>{new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(item.recordedAt))}</small></div><span>{item.accuracy===null?'Retry':percent(item.accuracy)}</span></li>)}</ul><p className="small-note">Measured attempts, not recordings.</p></section>}
          </details>
          <details className="profile" open={preferencesOpen} onToggle={e=>setPreferencesOpen(e.currentTarget.open)}>
            <summary>Practice preferences <ChevronDown size={17} className="chevron" aria-hidden="true"/></summary>
            <p className="small-note" role="status">{syncMessage}. Your singing audio is not stored.</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {progress.saHz!==null&&<Button variant="outline" disabled={busy} onClick={calibrate}>Recalibrate Sa</Button>}
              <Button variant="ghost" disabled={busy} onClick={resetPath}><RotateCcw size={15}/>Restart path</Button>
            </div>
          </details>

        </aside>
      </div>
      <div className={'mobile-action '+(mobileAction&&!active&&!voiceBusy&&!progress.completed?'visible':'')}><span>{calibrating?'Set your Sa':'Current practice'}</span><Button disabled={busy} onClick={()=>{document.getElementById('practice-stage')?.scrollIntoView({block:'start'});action()}}>{actionLabel}<ArrowRight size={16}/></Button></div>
    </section>
  );
}
function Metric({title,value}:{title:string;value:string}){
  return <div><p className="metric-label">{title}</p><div className="metric-value">{value}</div></div>;
}
