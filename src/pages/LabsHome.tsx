import {useEffect,useRef,useState} from 'react';
import {ArrowRight, AudioLines, BookOpen, CalendarDays, CircuitBoard, ClipboardList, FolderOpen, Headphones, KeyboardMusic, Mic, Timer} from 'lucide-react';

const library=[
 {title:'Songs',detail:'Keep the pieces you practise in one place.',href:'/songs',icon:BookOpen},
 {title:'Collections',detail:'Organize songs into rehearsal sets.',href:'/collections',icon:FolderOpen},
 {title:'Events',detail:'Plan a performance or a rehearsal.',href:'/events',icon:CalendarDays},
 {title:'Notes',detail:'Keep instructions and practice reminders.',href:'/notes',icon:ClipboardList},
];
const tools=[
 {title:'Pitch Lens',detail:'See the note you are singing.',href:'/pitch-lens',icon:AudioLines},
 {title:'Tanpura',detail:'Set your Sa and practise with a drone.',href:'/tanpura',icon:Headphones},
 {title:'Tempo',detail:'Find a pulse and keep time.',href:'/tapper-tempo',icon:Timer},
 {title:'Piano',detail:'Explore notes and intervals.',href:'/live-piano',icon:KeyboardMusic},
];

export function LabsHome({name,authenticated,onSignIn}:{name?:string;authenticated:boolean;onSignIn:()=>void}){
 const heroAction=useRef<HTMLAnchorElement>(null);
 const [sticky,setSticky]=useState(false);
 useEffect(()=>{
  if(!heroAction.current||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(([entry])=>setSticky(!entry.isIntersecting),{threshold:.2});
  observer.observe(heroAction.current);return()=>observer.disconnect();
 },[]);
 return <div className="labs-home">
  <div className="labs-home-heading">
   <div><p className="eyebrow">Your music workspace</p><h1 className="page-heading">{name?'Hello, '+name.split(' ')[0]+'.':'Make time for music.'}</h1><p>Learn, rehearse and prepare for your next performance in one place.</p></div>
   <div className="labs-date"><CalendarDays size={16} aria-hidden="true"/>{new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',weekday:'short'}).format(new Date())}</div>
  </div>
  <section className="labs-hero" aria-labelledby="guru-title">
   <div className="labs-hero-content">
    <p className="labs-hero-kicker"><Mic size={16} aria-hidden="true"/> Swaram Guru</p>
    <h2 id="guru-title">Your next lesson starts here.</h2>
    <p>Practise sur, laya and alankar with measured feedback and a personal guide who speaks your language.</p>
    <div className="labs-hero-actions"><a ref={heroAction} className="btn btn-primary" href="/guru">Start guided riyaz <ArrowRight size={17}/></a><a className="btn btn-outline" href="/studio">Open practice studio</a></div>
    <div className="labs-hero-caption"><span>Gujarati</span><span>Hindi</span><span>English</span></div>
   </div>
   <div className="labs-hero-art" aria-hidden="true">
    <div className="labs-instrument-orbit orbit-outer"/><div className="labs-instrument-orbit orbit-inner"/>
    <div className="labs-string-center"><span>सा</span><p>SA</p></div>
    <div className="labs-art-note note-top">Re</div><div className="labs-art-note note-right">Ga</div><div className="labs-art-note note-bottom">Ma</div><div className="labs-art-note note-left">Pa</div>
    <div className="labs-art-label">Listen. Practise. Repeat.</div>
   </div>
  </section>
  <div className="labs-home-columns">
   <section className="labs-home-section" aria-labelledby="library-title">
    <div className="labs-section-heading"><div><p className="eyebrow">Repertoire</p><h2 id="library-title">Your music library</h2></div><a className="labs-text-link" href="/songs">Open library <ArrowRight size={15}/></a></div>
    <div className="labs-library-list">
     {library.map(item=><a key={item.href} href={item.href} className="labs-library-link"><span className="labs-link-icon"><item.icon size={20} aria-hidden="true"/></span><div><strong>{item.title}</strong><p>{item.detail}</p></div><ArrowRight className="labs-link-arrow" size={17} aria-hidden="true"/></a>)}
    </div>
    {!authenticated&&<p className="labs-guest-note">Browse a fictional sample library. <button type="button" onClick={onSignIn}>Sign in</button> to create and save your own entries.</p>}
   </section>
   <section className="labs-home-section" aria-labelledby="tools-title">
    <div className="labs-section-heading"><div><p className="eyebrow">Riyaz essentials</p><h2 id="tools-title">Practice tools</h2></div><a className="labs-text-link" href="/studio">Open studio <ArrowRight size={15}/></a></div>
    <div className="labs-tool-grid">{tools.map(item=><a href={item.href} key={item.href} className="labs-tool-link"><span className="labs-link-icon"><item.icon size={23} aria-hidden="true"/></span><strong>{item.title}</strong><p>{item.detail}</p><ArrowRight className="labs-link-arrow" size={16} aria-hidden="true"/></a>)}</div>
    <div className="labs-privacy-note"><CircuitBoard size={15} aria-hidden="true"/> Pitch and instrument analysis happens on your device.</div>
   </section>
  </div>
  {sticky&&<div className="labs-mobile-cta"><a href="/guru" className="btn btn-primary">Start guided riyaz <ArrowRight size={16}/></a></div>}
 </div>;
}