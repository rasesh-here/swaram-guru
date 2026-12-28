import {lazy,Suspense,useEffect,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Moon,Sun,LogOut,Home,AudioLines,Library,Mic} from 'lucide-react';
import {authClient} from './lib/auth-client';
import {Button} from './components/ui/button';
import {AuthDialog} from './components/AuthDialog';
import {SiteConsent} from './components/SiteConsent';
import {InfoPage} from './pages/InfoPage';
import {LabsHome} from './pages/LabsHome';
import {routeInfo,setPageMeta} from './lib/site-meta';
import type {PageId} from './lib/site-meta';
import {Brand} from './components/Brand';
import './pages/labs-home.css';

const GuruApp=lazy(()=>import('./features/guru/GuruApp').then(m=>({default:m.GuruApp})));
const RepertoireApp=lazy(()=>import('./features/labs/repertoire/RepertoireApp').then(m=>({default:m.RepertoireApp})));
const PracticeTools=lazy(()=>import('./features/labs/tools/PracticeTools').then(m=>({default:m.PracticeTools})));

const libraryPages=['songs','collections','events','notes'] as const;
const toolPages=['studio','pitch-lens','tanpura','tapper-tempo','live-piano'] as const;
type LibraryPage=(typeof libraryPages)[number];
type ToolPage=(typeof toolPages)[number];
function isLibrary(id:PageId):id is LibraryPage{return libraryPages.some(x=>x===id)}
function isTool(id:PageId):id is ToolPage{return toolPages.some(x=>x===id)}
const toolTabs=[{href:'/studio',label:'Studio'},{href:'/pitch-lens',label:'Pitch Lens'},{href:'/tanpura',label:'Tanpura'},{href:'/tapper-tempo',label:'Tempo'},{href:'/live-piano',label:'Piano'}];

function useTheme(){
 const [theme,setTheme]=useState<'light'|'dark'>(()=>{try{return localStorage.getItem('swaram-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('swaram-theme',theme)}catch{}},[theme]);
 return {theme,toggle:()=>setTheme(t=>t==='light'?'dark':'light')};
}

export function App(){
 const path=window.location.pathname.replace(/\/$/,'')||'/';
 const legacyPath=path==='/'&&['#practice','#guru','#journey'].includes(window.location.hash)?'/guru':path;
 const page=routeInfo(legacyPath);
 const auth=authClient.useSession();
 const id=auth.data?.user.id;
 const [open,setOpen]=useState(false);
 const [consentOpen,setConsentOpen]=useState(false);
 const {theme,toggle}=useTheme();
 useEffect(()=>{setPageMeta(page)},[page]);
 const nav=[{href:'/',label:'Home',icon:Home,active:page.id==='home'},{href:'/guru',label:'Guru',icon:Mic,active:page.id==='practice'},{href:'/songs',label:'Library',icon:Library,active:isLibrary(page.id)},{href:'/studio',label:'Practice tools',icon:AudioLines,active:isTool(page.id)}];
 return <Dialog.Root open={open} onOpenChange={setOpen}>
  <div className="min-h-screen">
   <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Skip to content</a>
   <header className="site-header labs-header">
    <div className="shell site-header-inner">
     <Brand/>
     <nav className="header-nav labs-nav" aria-label="Primary navigation">{nav.map(item=><a href={item.href} key={item.href} aria-current={item.active?'page':undefined}><item.icon size={16} aria-hidden="true"/><span>{item.label}</span></a>)}</nav>
     <div className="header-actions">
      <button className="icon-btn" type="button" onClick={toggle} aria-label={theme==='light'?'Switch to dark theme':'Switch to light theme'}>{theme==='light'?<Moon size={17}/>:<Sun size={18}/>}</button>
      {id?<><span className="hidden lg:block text-sm font-bold">{auth.data?.user.name}</span><Button variant="outline" onClick={()=>void authClient.signOut().then(()=>auth.refetch())}><LogOut size={15} aria-hidden="true"/>Sign out</Button></>:<Dialog.Trigger asChild><Button variant="outline" disabled={auth.isPending}>{auth.isPending?'Checking account':'Sign in'}</Button></Dialog.Trigger>}
     </div>
    </div>
   </header>
   <main id="main" className="shell main-shell">
     {isTool(page.id)&&<nav className="labs-subnav" aria-label="Practice tools">{toolTabs.map(item=><a key={item.href} href={item.href} aria-current={page.path===item.href?'page':undefined}>{item.label}</a>)}</nav>}
     <Suspense fallback={<div className="labs-loading" role="status">Loading your workspace...</div>}>
     {page.id==='practice'?<GuruApp key={id||'local-guest'} userId={id||'local-guest'} authenticated={!!id} authResolved={!auth.isPending} onSignIn={()=>setOpen(true)}/>:page.id==='home'?<LabsHome name={auth.data?.user.name} authenticated={!!id} onSignIn={()=>setOpen(true)}/>:isLibrary(page.id)?<RepertoireApp key={(id||'guest')+page.id} section={page.id} userId={id} authenticated={!!id} onSignIn={()=>setOpen(true)}/>:isTool(page.id)?<PracticeTools route={page.id}/>:<InfoPage page={page}/>}
     </Suspense>
     <SiteConsent show={consentOpen} onClose={()=>setConsentOpen(false)}/>
     <footer className="footer"><span>Swaram Labs | Your music workspace</span><div className="footer-links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><button type="button" onClick={()=>setConsentOpen(true)}>Cookie preferences</button></div></footer>
   </main>
   <AuthDialog open={open} onDone={()=>{setOpen(false);void auth.refetch()}}/>
  </div>
 </Dialog.Root>;
}