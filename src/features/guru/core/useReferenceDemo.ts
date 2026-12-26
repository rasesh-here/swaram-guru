import {useEffect,useRef,useState} from 'react';

type Demo={kind:'pitch';frequency:number}|{kind:'pulse';bpm:number}|{kind:'pattern';frequencies:readonly number[];slotMs:number};
export function useReferenceDemo(){
 const [active,setActive]=useState(false),[error,setError]=useState(''),[step,setStep]=useState(0);
 const timer=useRef<number|null>(null);
 const audio=useRef<AudioContext|null>(null);
 function stop(){
  const context=audio.current;audio.current=null;setActive(false);setStep(0);
  if(timer.current!==null)window.clearInterval(timer.current);timer.current=null;
  if(context&&context.state!=='closed')void context.close().catch(()=>{});
 }
 useEffect(()=>()=>{const context=audio.current;audio.current=null;if(timer.current!==null)window.clearInterval(timer.current);if(context&&context.state!=='closed')void context.close().catch(()=>{})},[]);
 async function play(demo:Demo){
  if(audio.current)return;
  setError('');
  try{
   const context=new AudioContext();audio.current=context;setActive(true);
   await context.resume();
   if(audio.current!==context)return;
   const first=context.currentTime+0.05;
   const count=demo.kind==='pitch'?1:demo.kind==='pulse'?4:demo.frequencies.length;
   const spacing=demo.kind==='pulse'?60/demo.bpm:demo.kind==='pattern'?demo.slotMs/1000:0;
   const duration=demo.kind==='pitch'?1.8:demo.kind==='pattern'?spacing*.84:0.08;
   if(demo.kind==='pattern')timer.current=window.setInterval(()=>setStep(Math.max(0,Math.min(count-1,Math.floor((context.currentTime-first)/spacing)))),60);
   for(let i=0;i<count;i++){
    const start=first+i*spacing;
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type='sine';oscillator.frequency.value=demo.kind==='pitch'?demo.frequency:demo.kind==='pattern'?demo.frequencies[i]:520;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(0.07,start+0.025);
    gain.gain.setValueAtTime(0.07,start+duration-0.025);
    gain.gain.linearRampToValueAtTime(0,start+duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);oscillator.stop(start+duration);
    if(i===count-1)oscillator.onended=()=>{if(audio.current===context)stop()};
   }
  }catch{stop();setError('Unable to play the reference. You can still practise with the visual guide.')}
 }
 return {active,step,error,play,stop};
}
