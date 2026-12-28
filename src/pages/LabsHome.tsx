import {useEffect,useRef,useState} from 'react';
import {ArrowRight,BookOpen,CalendarDays,GraduationCap,Mic2,Music2,Radio,StickyNote,Timer,Headphones,KeyboardMusic,Check} from 'lucide-react';

const library=[
 {title:'All Songs',detail:'Organize your songs and lyrics.',href:'/songs',icon:Music2},
 {title:'Collections',detail:'Group repertoire into rehearsal sets.',href:'/collections',icon:BookOpen},
 {title:'Events & Flow',detail:'Prepare a performance in order.',href:'/events',icon:CalendarDays},
 {title:'Notes',detail:'Capture a teacher’s instruction.',href:'/notes',icon:StickyNote},
];
const tools=[
 {title:'PitchLens',detail:'Find your note and see its pitch.',href:'/pitch-lens',icon:Mic2},
 {title:'Tanpura',detail:'Set your Sa with a sustained reference.',href:'/tanpura',icon:Headphones},
 {title:'Metronome',detail:'Practise a steady beat.',href:'/tapper-tempo',icon:Timer},
 {title:'Piano',detail:'Hear isolated notes and intervals.',href:'/live-piano',icon:KeyboardMusic},
];
export function LabsHome({name,authenticated,onSignIn}:{name?:string;authenticated:boolean;onSignIn:()=>void}){
 const action=useRef<HTMLAnchorElement>(null);
 const [sticky,setSticky]=useState(false);
 useEffect(()=>{
  if(!action.current||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(([entry])=>setSticky(!entry.isIntersecting),{threshold:.2});
  observer.observe(action.current);return()=>observer.disconnect();
 },[]);
 return <div className="labs-home">
  <section className="landing-hero">
   <p className="landing-kicker"><span/> Your Indian music workspace</p>
   <h1>{name?'Make music part of your day, '+name.split(' ')[0]+'.':'A quiet studio for your musical journey.'}</h1>
   <p>Keep your repertoire, plan rehearsals, and practise with your own digital Guru. Everything for the music you make, and the music you want to learn.</p>
   <div className="landing-actions"><a ref={action} className="btn btn-primary" href="/guru">Start learning <ArrowRight size={16}/></a><a className="btn btn-outline" href="/songs">{authenticated?'Open repertoire':'Explore workspace'}</a></div>
   <div className="landing-assurances"><span><Check size={14}/> Gujarati, Hindi and English</span><span><Check size={14}/> Local pitch analysis</span><span><Check size={14}/> Free demo access</span></div>
  </section>
  <section className="landing-console" aria-labelledby="guru-title">
   <header className="console-head"><span><GraduationCap size={17}/> Swaram Guru</span><span className="console-caption">Your daily riyaz</span></header>
   <div className="console-body">
    <div className="console-copy"><span className="landing-kicker">Guru-shishya parampara</span><h2 id="guru-title">Listen. Practise. Improve.</h2><p>Begin with your own Sa, build sur and laya, and move through alankar and palta at your pace. Guru listens to your measurements, guides your next step and remembers where you left off.</p><a href="/guru" className="btn btn-primary">Meet your Guru <ArrowRight size={16}/></a></div>
    <div className="lesson-preview" aria-label="Learning pathway preview"><div className="preview-title"><span>Foundation</span><span>Learning pathway</span></div>{[{name:'Find your Sa',detail:'Reference pitch and steady voice'},{name:'Learn laya',detail:'Listen and keep a steady pulse'},{name:'Swar practice',detail:'Alankar and palta'}].map((lesson,i)=><div className="preview-step" key={lesson.name}><span className="preview-number">{String(i+1).padStart(2,'0')}</span><div><strong>{lesson.name}</strong><p>{lesson.detail}</p></div><ArrowRight size={15} aria-hidden="true"/></div>)}<p className="preview-footer">Actual progress is measured during practice.</p></div>
   </div>
  </section>
  <div className="landing-sections">
   <section aria-labelledby="library-title"><header className="landing-section-head"><div><p>Repertoire</p><h2 id="library-title">Your music library</h2></div><a href="/songs">Open library <ArrowRight size={15}/></a></header><div className="landing-list">{library.map(item=><a key={item.href} href={item.href}><item.icon size={19} aria-hidden="true"/><div><strong>{item.title}</strong><small>{item.detail}</small></div><ArrowRight size={15} aria-hidden="true"/></a>)}</div>{!authenticated&&<p className="landing-hint">Explore fictional sample data, or <button onClick={onSignIn}>sign in</button> to make it yours.</p>}</section>
   <section aria-labelledby="tools-title"><header className="landing-section-head"><div><p>Sound Studio</p><h2 id="tools-title">Practice instruments</h2></div><a href="/studio">Open studio <Radio size={15}/></a></header><div className="landing-list">{tools.map(item=><a key={item.href} href={item.href}><item.icon size={19} aria-hidden="true"/><div><strong>{item.title}</strong><small>{item.detail}</small></div><ArrowRight size={15} aria-hidden="true"/></a>)}</div><p className="landing-hint">Your singing and instrument analysis stay on your device.</p></section>
  </div>
  {sticky&&<div className="labs-mobile-cta"><a href="/guru" className="btn btn-primary">Start learning <ArrowRight size={16}/></a></div>}
 </div>;
}