import {useCallback,useEffect,useRef,useState} from 'react';
import {estimatePitch} from './pitch-estimator';
import {COUNT_IN_MS,countInSeconds} from './count-in';
import type {CaptureWindow,PitchObservation} from './assessment';
type Phase='idle'|'requesting'|'countdown'|'recording';
type Active={stream?:MediaStream;context?:AudioContext;source?:MediaStreamAudioSourceNode;analyser?:AnalyserNode;interval?:number;timer?:number};
function rms(samples:Float32Array){
  let sum=0,mean=0,n=0;
  for(let i=0;i<samples.length;i+=4){const x=samples[i];sum+=x*x;mean+=x;n++;}
  return Math.sqrt(Math.max(0,sum/n-(mean/n)**2));
}
export function useGuruCapture(){
  const mounted=useRef(true),active=useRef<Active|null>(null);
  const [phase,setPhase]=useState<Phase>('idle'),[elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(4000),[frequency,setFrequency]=useState<number|null>(null),[error,setError]=useState(''),[countdown,setCountdown]=useState(0);
  const [level,setLevel]=useState(0),[peakLevel,setPeakLevel]=useState(0),[device,setDevice]=useState(''),[inputs,setInputs]=useState<MediaDeviceInfo[]>([]);
  const refreshInputs=useCallback(async()=>{
    try{const list=await navigator.mediaDevices?.enumerateDevices();if(mounted.current&&list)setInputs(list.filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default'&&x.deviceId!=='communications'));}
    catch{/* browser may withhold device names before permission */}
  },[]);
  const release=useCallback((c:Active)=>{
    if(c.interval!==undefined)window.clearInterval(c.interval);
    if(c.timer!==undefined)window.clearTimeout(c.timer);
    try{c.source?.disconnect();c.analyser?.disconnect();}catch{/* already disconnected */}
    c.stream?.getTracks().forEach(t=>t.stop());
    if(c.context&&c.context.state!=='closed')void c.context.close().catch(()=>undefined);
  },[]);
  const cancel=useCallback(()=>{
    const c=active.current;active.current=null;if(c)release(c);
    if(mounted.current){setPhase('idle');setFrequency(null);setCountdown(0);setLevel(0);}
  },[release]);
  useEffect(()=>{mounted.current=true;void refreshInputs();navigator.mediaDevices?.addEventListener('devicechange',refreshInputs);return()=>{mounted.current=false;cancel();navigator.mediaDevices?.removeEventListener('devicechange',refreshInputs);};},[cancel,refreshInputs]);
  const capture=useCallback(async(durationMs:number,onFinish:(window:CaptureWindow)=>void)=>{
    if(active.current)return;
    const c:Active={};active.current=c;setPhase('requesting');setDuration(durationMs);setElapsed(0);setError('');setFrequency(null);setLevel(0);setPeakLevel(0);
    const valid=()=>mounted.current&&active.current===c;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone needs a secure connection.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{...(device?{deviceId:{exact:device}}:{}),channelCount:{ideal:1},echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
      if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
      c.stream=stream;void refreshInputs();
      const track=stream.getAudioTracks()[0];
      if(!track)throw Error('No audio input');
      track.addEventListener('ended',()=>{if(valid()){cancel();setError('The microphone disconnected. Select your input and try again.')}},{once:true});
      c.context=new AudioContext();await c.context.resume();if(!valid()){release(c);return;}
      c.source=c.context.createMediaStreamSource(stream);c.analyser=c.context.createAnalyser();c.analyser.fftSize=4096;c.source.connect(c.analyser);
      const samples=new Float32Array(4096);
      const readLevel=()=>{c.analyser!.getFloatTimeDomainData(samples);const value=rms(samples);setLevel(value);return value;};
      const countInEnd=performance.now()+COUNT_IN_MS;
      setPhase('countdown');setCountdown(countInSeconds(COUNT_IN_MS));
      c.interval=window.setInterval(()=>{if(valid()){readLevel();setCountdown(countInSeconds(countInEnd-performance.now()));}},75);
      c.timer=window.setTimeout(()=>{
        if(!valid())return;
        window.clearInterval(c.interval);setCountdown(0);
        let peak=0;
        const observations:PitchObservation[]=[],startMs=Math.round(performance.now());setPhase('recording');
        const observe=()=>{
          if(!valid())return;
          peak=Math.max(peak,readLevel());
          const note=estimatePitch(samples,c.context!.sampleRate),timestampMs=Math.round(performance.now());
          observations.push({timestampMs,freqHz:note?.hz??0,confidence:note?.confidence??0});
          setFrequency(note?.hz??null);setElapsed(Math.min(durationMs,timestampMs-startMs));
        };
        observe();c.interval=window.setInterval(observe,75);
        c.timer=window.setTimeout(()=>{
          if(!valid())return;
          active.current=null;release(c);setPhase('idle');setFrequency(null);setLevel(0);setPeakLevel(peak);setElapsed(durationMs);
          onFinish({startMs,endMs:startMs+durationMs,observations});
        },durationMs);
      },COUNT_IN_MS);
    }catch(err){
      if(!valid())return;
      active.current=null;release(c);setPhase('idle');setLevel(0);
      const name=err instanceof Error?err.name:'';
      setError(name==='NotAllowedError'?'Microphone access denied. Allow access and retry.':name==='NotFoundError'||name==='OverconstrainedError'?'The selected microphone is unavailable. Choose another input.':name==='NotReadableError'?'The microphone could not be opened. Close apps using it and retry.':'Could not start the microphone. Use localhost or HTTPS and try again.');
    }
  },[cancel,device,refreshInputs,release]);
  return {phase,elapsed,duration,frequency,error,countdown,level,peakLevel,device,setDevice,inputs,capture,cancel};
}