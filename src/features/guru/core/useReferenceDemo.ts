import {useEffect,useRef,useState} from 'react';

type Demo={kind:'pitch';frequency:number}|{kind:'pulse';bpm:number};
export function useReferenceDemo(){
 const [active,setActive]=useState(false),[error,setError]=useState('');
 const audio=useRef<AudioContext|null>(null);
 function stop(){
  const context=audio.current;audio.current=null;setActive(false);
  if(context&&context.state!=='closed')void context.close().catch(()=>{});
 }
 useEffect(()=>()=>{const context=audio.current;audio.current=null;if(context&&context.state!=='closed')void context.close().catch(()=>{})},[]);
 async function play(demo:Demo){
  if(audio.current)return;
  setError('');
  try{
   const context=new AudioContext();audio.current=context;setActive(true);
   await context.resume();
   if(audio.current!==context)return;
   const first=context.currentTime+0.05;
   const count=demo.kind==='pitch'?1:4;
   const duration=demo.kind==='pitch'?1.8:0.08;
   for(let i=0;i<count;i++){
    const start=first+(demo.kind==='pulse'?i*60/demo.bpm:0);
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type='sine';oscillator.frequency.value=demo.kind==='pitch'?demo.frequency:520;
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
 return {active,error,play,stop};
}
