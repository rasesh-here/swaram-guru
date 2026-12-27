import {useCallback,useEffect,useRef,useState} from 'react';
import {estimatePitch} from './pitch-estimator';
import {COUNT_IN_MS,countInSeconds} from './count-in';
import type {CaptureWindow,PitchObservation} from './assessment';
type Phase='idle'|'requesting'|'countdown'|'recording';
type Active={stream?:MediaStream;context?:AudioContext;source?:MediaStreamAudioSourceNode;analyser?:AnalyserNode;interval?:number;timer?:number};
export function useGuruCapture(){
  const mounted=useRef(true),active=useRef<Active|null>(null);
  const [phase,setPhase]=useState<Phase>('idle'),[elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(4000),[frequency,setFrequency]=useState<number|null>(null),[error,setError]=useState(''),[countdown,setCountdown]=useState(0);
  const release=useCallback((c:Active)=>{
    if(c.interval!==undefined)window.clearInterval(c.interval);
    if(c.timer!==undefined)window.clearTimeout(c.timer);
    try{c.source?.disconnect();c.analyser?.disconnect();}catch{/* already disconnected */}
    c.stream?.getTracks().forEach(t=>t.stop());
    if(c.context&&c.context.state!=='closed')void c.context.close().catch(()=>undefined);
  },[]);
  const cancel=useCallback(()=>{
    const c=active.current;active.current=null;if(c)release(c);
    if(mounted.current){setPhase('idle');setFrequency(null);setCountdown(0);}
  },[release]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;cancel();};},[cancel]);
  const capture=useCallback(async(durationMs:number,onFinish:(window:CaptureWindow)=>void)=>{
    if(active.current)return;
    const c:Active={};active.current=c;setPhase('requesting');setDuration(durationMs);setElapsed(0);setError('');setFrequency(null);
    const valid=()=>mounted.current&&active.current===c;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone needs a secure connection.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
      c.stream=stream;c.context=new AudioContext();await c.context.resume();if(!valid()){release(c);return;}
      c.source=c.context.createMediaStreamSource(stream);c.analyser=c.context.createAnalyser();c.analyser.fftSize=4096;c.source.connect(c.analyser);
      // Permission and count-in precede the measured window.
      const countInEnd=performance.now()+COUNT_IN_MS;
      setPhase('countdown');setCountdown(countInSeconds(COUNT_IN_MS));
      c.interval=window.setInterval(()=>{if(valid())setCountdown(countInSeconds(countInEnd-performance.now()))},50);
      c.timer=window.setTimeout(()=>{
        if(!valid())return;
        window.clearInterval(c.interval);
        setCountdown(0);
        // The analyser is never connected to audio output.
        const observations:PitchObservation[]=[],samples=new Float32Array(4096),startMs=Date.now();setPhase('recording');
        c.interval=window.setInterval(()=>{
          if(!valid())return;
          c.analyser!.getFloatTimeDomainData(samples);
          const note=estimatePitch(samples,c.context!.sampleRate),timestampMs=Date.now();
          observations.push({timestampMs,freqHz:note?.hz??0,confidence:note?.confidence??0});
          setFrequency(note?.hz??null);setElapsed(Math.min(durationMs,timestampMs-startMs));
        },75);
        c.timer=window.setTimeout(()=>{
          if(!valid())return;
          active.current=null;release(c);setPhase('idle');setFrequency(null);setElapsed(durationMs);
          onFinish({startMs,endMs:startMs+durationMs,observations});
        },durationMs);
      },COUNT_IN_MS);
    }catch(err){
      if(!valid())return;
      active.current=null;release(c);setPhase('idle');setError(err instanceof Error&&err.name==='NotAllowedError'?'Microphone access denied. Allow access and retry.':'Could not start the microphone. Use localhost or HTTPS and try again.');
    }
  },[release]);
  return {phase,elapsed,duration,frequency,error,countdown,capture,cancel};
}
