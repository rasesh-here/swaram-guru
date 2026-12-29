import {useCallback,useEffect,useRef,useState} from 'react';
import {estimateVocalPitch,MIN_PITCH_RMS} from './pitch-estimator';
import {COUNT_IN_MS,countInSeconds} from './count-in';
import type {CaptureWindow,PitchObservation} from './assessment';
type Phase='idle'|'requesting'|'countdown'|'recording';
type Active={stream?:MediaStream;context?:AudioContext;source?:MediaStreamAudioSourceNode;analyser?:AnalyserNode;worklet?:AudioWorkletNode;silentOutput?:GainNode;interval?:number;timer?:number};
export type CaptureDiagnostics={sampleRate:number;frames:number;signalPercent:number;pitchPercent:number;peakDb:number|null;mutedFrames:number;mode:'clock'|'analyser'};
function rms(samples:Float32Array){
  let sum=0,mean=0,n=0;
  for(let i=0;i<samples.length;i+=4){const x=samples[i];sum+=x*x;mean+=x;n++;}
  return Math.sqrt(Math.max(0,sum/n-(mean/n)**2));
}
export function useGuruCapture(){
  const mounted=useRef(true),active=useRef<Active|null>(null);
  const [phase,setPhase]=useState<Phase>('idle'),[elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(4000),[frequency,setFrequency]=useState<number|null>(null),[error,setError]=useState(''),[countdown,setCountdown]=useState(0);
  const [level,setLevel]=useState(0),[peakLevel,setPeakLevel]=useState(0),[actualInput,setActualInput]=useState(''),[processing,setProcessing]=useState(false),[diagnostics,setDiagnostics]=useState<CaptureDiagnostics|null>(null),[device,setDevice]=useState(''),[inputs,setInputs]=useState<MediaDeviceInfo[]>([]);
  useEffect(()=>{setActualInput('');setProcessing(false)},[device]);
  const refreshInputs=useCallback(async()=>{
    try{const list=await navigator.mediaDevices?.enumerateDevices();if(mounted.current&&list)setInputs(list.filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default'&&x.deviceId!=='communications'));}
    catch{/* browser may withhold device names before permission */}
  },[]);
  const release=useCallback((c:Active)=>{
    if(c.interval!==undefined)window.clearInterval(c.interval);
    if(c.timer!==undefined)window.clearTimeout(c.timer);
    try{c.worklet?.port.close();c.source?.disconnect();c.worklet?.disconnect();c.analyser?.disconnect();c.silentOutput?.disconnect();}catch{/* already disconnected */}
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
    const c:Active={};active.current=c;setPhase('requesting');setDuration(durationMs);setElapsed(0);setError('');setFrequency(null);setLevel(0);setPeakLevel(0);setDiagnostics(null);
    const valid=()=>mounted.current&&active.current===c;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone needs a secure connection.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{...(device?{deviceId:{exact:device}}:{}),channelCount:{ideal:1},echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
      if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
      c.stream=stream;void refreshInputs();
      const track=stream.getAudioTracks()[0];
      if(!track)throw Error('No audio input');
      const settings=track.getSettings();setActualInput(track.label);setProcessing(!!(settings.echoCancellation||settings.noiseSuppression||settings.autoGainControl));
      track.addEventListener('ended',()=>{if(valid()){cancel();setError('The microphone disconnected. Select your input and try again.')}},{once:true});
      c.context=new AudioContext();await c.context.resume();if(!valid()){release(c);return;}
      c.source=c.context.createMediaStreamSource(stream);
      c.silentOutput=c.context.createGain();c.silentOutput.gain.value=0;c.silentOutput.connect(c.context.destination);
      const sampleRate=c.context.sampleRate;
      let mode:CaptureDiagnostics['mode']='analyser';
      if(c.context.audioWorklet){
        try{
          await c.context.audioWorklet.addModule(new URL('./pitch-capture.worklet.js',import.meta.url));
          if(!valid()){release(c);return;}
          c.worklet=new AudioWorkletNode(c.context,'swaram-pitch-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
          c.source.connect(c.worklet);c.worklet.connect(c.silentOutput);mode='clock';
        }catch{if(!valid()){release(c);return;}}
      }
      if(mode==='analyser'){
        c.analyser=c.context.createAnalyser();c.analyser.fftSize=8192;c.source.connect(c.analyser);c.analyser.connect(c.silentOutput);
      }
      const fallbackSamples=new Float32Array(8192);
      let peak=0,frames=0,soundFrames=0,pitchFrames=0,mutedFrames=0;
      let startMs=0,startAudioTime=0,recording=false,lastTime=-1;
      const observations:PitchObservation[]=[];
      const read=(input:Float32Array,time:number)=>{
        if(!valid())return;
        const unavailable=track.muted||!track.enabled||track.readyState!=='live'||c.context!.state!=='running'||time<=lastTime;
        lastTime=time;
        const level=unavailable?0:rms(input);setLevel(level);
        if(!recording||time<startAudioTime+8192/sampleRate)return;
        const timestampMs=startMs+Math.max(0,Math.round((time-startAudioTime)*1000));
        if(timestampMs>=startMs+durationMs)return;
        frames++;if(unavailable)mutedFrames++;if(level>=MIN_PITCH_RMS)soundFrames++;
        peak=Math.max(peak,level);
        const note=unavailable||level<MIN_PITCH_RMS?null:estimateVocalPitch(input,sampleRate);
        if(note)pitchFrames++;
        observations.push({timestampMs,freqHz:note?.hz??0,confidence:note?.confidence??0});
        setFrequency(note?.hz??null);setElapsed(Math.min(durationMs,timestampMs-startMs));
      };
      if(c.worklet)c.worklet.port.onmessage=(event:MessageEvent<{samples:Float32Array;time:number}>)=>read(event.data.samples,event.data.time);
      const countInEnd=performance.now()+COUNT_IN_MS;
      setPhase('countdown');setCountdown(countInSeconds(COUNT_IN_MS));
      c.interval=window.setInterval(()=>{
        if(!valid())return;
        if(!recording)setCountdown(countInSeconds(countInEnd-performance.now()));
        if(c.context!.state==='suspended')void c.context!.resume().catch(()=>undefined);
        if(mode==='analyser'){
          c.analyser!.getFloatTimeDomainData(fallbackSamples);read(fallbackSamples,c.context!.currentTime);
        }
      },75);
      c.timer=window.setTimeout(()=>{
        if(!valid())return;
        setCountdown(0);startMs=Math.round(performance.now());startAudioTime=c.context!.currentTime;recording=true;setPhase('recording');
        c.timer=window.setTimeout(()=>{
          if(!valid())return;
          active.current=null;release(c);setPhase('idle');setFrequency(null);setLevel(0);setPeakLevel(peak);setElapsed(durationMs);
          setDiagnostics({sampleRate,frames,signalPercent:frames?Math.round(100*soundFrames/frames):0,pitchPercent:frames?Math.round(100*pitchFrames/frames):0,peakDb:peak>0?Math.round(20*Math.log10(peak)):null,mutedFrames,mode});
          onFinish({startMs,endMs:startMs+durationMs,observations});
        },durationMs+75);
      },COUNT_IN_MS);
    }catch(err){
      if(!valid())return;
      active.current=null;release(c);setPhase('idle');setLevel(0);
      const name=err instanceof Error?err.name:'';
      setError(name==='NotAllowedError'?'Microphone access denied. Allow access and retry.':name==='NotFoundError'||name==='OverconstrainedError'?'The selected microphone is unavailable. Choose another input.':name==='NotReadableError'?'The microphone could not be opened. Close apps using it and retry.':'Could not start the microphone. Use localhost or HTTPS and try again.');
    }
  },[cancel,device,refreshInputs,release]);
  return {phase,elapsed,duration,frequency,error,countdown,level,peakLevel,actualInput,processing,diagnostics,device,setDevice,inputs,capture,cancel};
}