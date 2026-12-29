import {lazy,Suspense,useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Moon,Sun,LogOut,Home,Music2,BookOpen,CalendarDays,StickyNote,Radio,Mic2,GraduationCap,Menu,X,ArrowUpRight} from 'lucide-react';
import {authClient} from './lib/auth-client';
import {useAppLocation} from './lib/navigation';
import {clearAccountCache} from './lib/request-cache';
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
const navigation=[
 {group:'Repertoire',items:[
  {href:'/songs',label:'All Songs',icon:Music2,id:'songs'},
  {href:'/collections',label:'Collections',icon:BookOpen,id:'collections'},
  {href:'/events',label:'Events & Flow',icon:CalendarDays,id:'events'},
  {href:'/notes',label:'Notes',icon:StickyNote,id:'notes'},
 ]},
 {group:'Practice',items:[
  {href:'/guru',label:'Swaram Guru',icon:GraduationCap,id:'practice'},
  {href:'/studio',label:'Sound Studio',icon:Radio,id:'studio'},
  {href:'/pitch-lens',label:'PitchLens',icon:Mic2,id:'pitch-lens'},
 ]}
];
function pageSelected(id:string,current:PageId){return id===current||(id==='studio'&&isTool(current)&&current!=='pitch-lens')}
function SidebarNav({current,onNavigate}:{current:PageId;onNavigate?:()=>void}){
 return <nav aria-label="Workspace navigation" className="workspace-nav">
  <a href="/" onClick={onNavigate}><Home size={17} aria-hidden="true"/>Website <ArrowUpRight className="nav-arrow" size={13} aria-hidden="true"/></a>
  {navigation.map(group=><div key={group.group} className="nav-group"><p>{group.group}</p>{group.items.map(item=><a href={item.href} onClick={onNavigate} key={item.href} aria-current={pageSelected(item.id,current)?'page':undefined}><item.icon size={17} aria-hidden="true"/><span>{item.label}</span>{item.id==='practice'&&<span className="nav-guru-mark" aria-hidden="true"/>}</a>)}</div>)}
 </nav>;
}
function useTheme(){
 const [theme,setTheme]=useState<'light'|'dark'>(()=>{try{return localStorage.getItem('swaram-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('swaram-theme',theme)}catch{}},[theme]);
 return {theme,toggle:()=>setTheme(t=>t==='light'?'dark':'light')};
}
export function App(){
 const location=useAppLocation();
 const path=location.pathname.replace(/\/$/,'')||'/';
 const legacyPath=path==='/'&&['#practice','#guru','#journey'].includes(location.hash)?'/guru':path;
 const page=routeInfo(legacyPath);
 const auth=authClient.useSession();
 const id=auth.data?.user.id;
 const previousOwner=useRef(id);
 useLayoutEffect(()=>{if(previousOwner.current&&previousOwner.current!==id)clearAccountCache(previousOwner.current);previousOwner.current=id},[id]);
 const [open,setOpen]=useState(false);
 const [drawer,setDrawer]=useState(false);
 const [consentOpen,setConsentOpen]=useState(false);
 const {theme,toggle}=useTheme();
 useEffect(()=>{setPageMeta(page)},[page]);
 const previousPath=useRef(legacyPath);
 useEffect(()=>{if(previousPath.current!==legacyPath){previousPath.current=legacyPath;window.scrollTo(0,0);document.getElementById('main')?.focus({preventScroll:true})}},[legacyPath]);
 const workspace=page.id==='practice'||isLibrary(page.id)||isTool(page.id)||page.id==='thanks';
 const label=navigation.flatMap(g=>g.items).find(item=>pageSelected(item.id,page.id))?.label??'Workspace';
 const authReturn=useRef<HTMLElement|null>(null); const signIn=()=>{authReturn.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setOpen(true)};
 const themeButton=<button className="icon-btn workspace-theme" type="button" onClick={toggle} aria-label={theme==='light'?'Switch to dark theme':'Switch to light theme'}>{theme==='light'?<Moon size={17}/>:<Sun size={18}/>}</button>;
 const accountButton=id?<Button variant="ghost" onClick={()=>void authClient.signOut()}><LogOut size={15} aria-hidden="true"/>Sign out</Button>:<Button variant="outline" disabled={auth.isPending} onClick={signIn}>{auth.isPending?'Checking account':'Sign in'}</Button>;
 return <Dialog.Root open={open} onOpenChange={setOpen}>
  <div className={workspace?'workspace-frame':'min-h-screen'}>
   <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Skip to content</a>
   {workspace&&<aside className="workspace-sidebar"><div className="workspace-brand"><Brand/></div><SidebarNav current={page.id}/><div className="workspace-account"><div className="account-label"><strong>{auth.data?.user.name??'Guest workspace'}</strong><small>{id?'Your private music library':'Explore the sample library'}</small></div>{accountButton}</div></aside>}
   <div className={workspace?'workspace-body':''}>
    {workspace?<header className="workspace-topbar">
      <div className="workspace-page-label"><Dialog.Root open={drawer} onOpenChange={setDrawer}><Dialog.Trigger asChild><button type="button" className="icon-btn workspace-menu" aria-label="Open navigation"><Menu size={20}/></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="drawer-overlay"/><Dialog.Content className="drawer-panel" aria-describedby={undefined}><Dialog.Title className="sr-only">Workspace navigation</Dialog.Title><div className="workspace-brand"><Brand/><Dialog.Close asChild><button type="button" className="icon-btn" aria-label="Close navigation"><X size={20}/></button></Dialog.Close></div><SidebarNav current={page.id} onNavigate={()=>setDrawer(false)}/></Dialog.Content></Dialog.Portal></Dialog.Root><span>{label}</span></div>
      <div className="header-actions">{themeButton}{id?<span className="workspace-username">{auth.data?.user.name}</span>:accountButton}{id&&<span className="mobile-account">{accountButton}</span>}</div>
     </header>:<header className="site-header labs-header"><div className="shell site-header-inner"><Brand/><nav className="header-nav" aria-label="Primary navigation"><a href="/songs">Repertoire</a><a href="/guru">Swaram Guru</a><a href="/studio">Sound Studio</a><a href="/pitch-lens">PitchLens</a></nav><div className="header-actions">{themeButton}{id?<a className="btn btn-primary" href="/songs">Open workspace <ArrowUpRight size={14}/></a>:accountButton}</div></div></header>}
    <main id="main" tabIndex={-1} className={workspace?'workspace-main main-shell':'shell main-shell'}>
     <Suspense fallback={<div className="labs-loading" role="status">Loading your workspace...</div>}>
      {page.id==='practice'?<GuruApp key={id||'local-guest'} userId={id||'local-guest'} authenticated={!!id} authResolved={!auth.isPending} onSignIn={signIn}/>:page.id==='home'?<LabsHome name={auth.data?.user.name} authenticated={!!id} onSignIn={signIn}/>:isLibrary(page.id)?<RepertoireApp key={(id||'guest')+page.id} section={page.id} userId={id} authenticated={!!id} itemId={location.searchParams.get('item')} onSignIn={signIn}/>:isTool(page.id)?<PracticeTools key={page.id} route={page.id}/>:<InfoPage page={page}/>}
     </Suspense>
     <SiteConsent path={legacyPath} show={consentOpen} onClose={()=>setConsentOpen(false)}/>
     <footer className="footer"><span>Swaram Labs</span><div className="footer-links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><button type="button" onClick={()=>setConsentOpen(true)}>Cookie preferences</button></div></footer>
    </main>
   </div>
   <AuthDialog open={open} onReturnFocus={()=>{if(authReturn.current?.isConnected)authReturn.current.focus();else document.getElementById('main')?.focus()}} onDone={()=>setOpen(false)}/>
  </div>
 </Dialog.Root>;
}