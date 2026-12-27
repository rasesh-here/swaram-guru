import {Activity} from 'lucide-react';
import {lessonUi} from './core/lesson-ui';
import type {Language} from './hooks/usePracticeProfile';
type Props={mode:'calibration'|'pitch'|'tap';phase:'idle'|'requesting'|'countdown'|'recording';countdown:number;tolerance:number;language:Language;tapping:boolean;frequency:number|null;target:number|null;cents:number|null;elapsed:number;duration:number;tapCount:number;bpm:number;pulse:boolean};
const circumference=2*Math.PI*84;
const marks=Array.from({length:48},(_,i)=>{
  const angle=(i/48)*Math.PI*2-Math.PI/2,outer=102,inner=i%4===0?93:98;
  return {x1:110+inner*Math.cos(angle),y1:110+inner*Math.sin(angle),x2:110+outer*Math.cos(angle),y2:110+outer*Math.sin(angle),major:i%4===0};
});
export function PracticeInstrument(p:Props){
  const active=p.phase==='recording'||p.tapping;
  const copy=lessonUi(p.language);
  const ratio=Math.max(0,Math.min(1,p.elapsed/Math.max(p.duration,1)));
  const value=p.countdown>0?p.countdown:p.mode==='tap'?(p.tapping?p.tapCount:String(p.bpm)):p.frequency!==null?p.frequency.toFixed(1):p.mode==='calibration'?'Sa':p.target?.toFixed(1)??'Sa';
  const unit=p.countdown>0?'seconds':p.mode==='tap'?(p.tapping?'taps':'BPM'):p.frequency!==null||p.target!==null&&p.mode==='pitch'?'Hz':'Your tonic';
  const label=p.countdown>0?copy.ready:p.mode==='tap'?(p.tapping?(p.pulse?'Tap now':'Follow the pulse'):'Pulse target'):p.phase==='recording'?(p.frequency===null?'Listening':'Live pitch'):p.mode==='calibration'?'Calibrate':'Target pitch';
  return <div className="instrument" aria-label={p.mode==='tap'?'Visual rhythm instrument':'Pitch measurement instrument'}>
    <div className="dial">
      <svg viewBox="0 0 220 220" aria-hidden="true" fill="none">
        {marks.map((m,i)=><line key={i} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} className={m.major?'dial-tick-accent':'dial-tick'} strokeWidth={m.major?1.5:1}/>)}
        <circle cx="110" cy="110" r="84" className="dial-track" strokeWidth="2"/>
        <circle cx="110" cy="110" r="84" className="dial-progress" strokeWidth="3" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference*(1-ratio)} transform="rotate(-90 110 110)"/>
        <circle cx="110" cy="110" r={p.mode==='tap'&&p.pulse?77:70} className="dial-track" strokeWidth="1" opacity=".55"/>
        {p.mode==='tap'&&p.pulse&&<circle cx="110" cy="110" r="77" className="dial-progress" strokeWidth="2"/>}
      </svg>
      <div className="dial-value"><span className="dial-label">{label}</span><strong>{value}</strong><span>{unit}</span></div>
    </div>
    {p.mode==='pitch'&&<div className="stage-meter" aria-label={p.cents===null?'Pitch deviation not measured':p.cents+' cents'}>
      <div className="stage-meter-bar"><div className="stage-meter-center"/>{p.cents!==null&&<div className="stage-meter-pointer" style={{left:(50+Math.max(-50,Math.min(50,p.cents/2)))+'%'}}/>}</div>
      <div className="stage-meter-labels"><span>Low</span><span>{p.cents===null?copy.waiting:Math.abs(p.cents)<=p.tolerance?copy.target:p.cents<0?copy.low:copy.high}</span><span>High</span></div>
    </div>}
    {p.mode==='calibration'&&<div className="stage-note"><Activity size={13} aria-hidden="true"/> {active?'Measuring locally':'Microphone only when you start'}</div>}
    {p.mode==='tap'&&<div className="stage-note">{p.countdown>0?'Wait for the first pulse':p.tapping?'Tap the button as the ring lights':'Silent visual pulse, no audio'}</div>}
  </div>;
}
