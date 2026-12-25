import {useEffect,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Moon,Sun,LogOut} from 'lucide-react';
import {authClient} from './lib/auth-client';
import {Button} from './components/ui/button';
import {AuthDialog} from './components/AuthDialog';
import {SiteConsent} from './components/SiteConsent';
import {GuruApp} from './features/guru/GuruApp';
import {InfoPage} from './pages/InfoPage';
import {routeInfo,setPageMeta} from './lib/site-meta';
import {Brand} from './components/Brand';

function useTheme(){
 const [theme,setTheme]=useState<'light'|'dark'>(()=>{try{return localStorage.getItem('swaram-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('swaram-theme',theme)}catch{}},[theme]);
 return {theme,toggle:()=>setTheme(t=>t==='light'?'dark':'light')};
}
export function App(){
 const path=window.location.pathname.replace(/\/$/,'')||'/';
 const page=routeInfo(path);
 const auth=authClient.useSession();
 const id=auth.data?.user.id;
 const [open,setOpen]=useState(false);
 const [consentOpen,setConsentOpen]=useState(false);
 const {theme,toggle}=useTheme();
 useEffect(()=>{setPageMeta(page)},[page]);
 return <Dialog.Root open={open} onOpenChange={setOpen}>
  <div className="min-h-screen">
   <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Skip to content</a>
   <header className="site-header">
    <div className="shell site-header-inner">
     <Brand/>
     <nav className="header-nav" aria-label="Primary navigation"><a href="/#practice">Practice</a><a href="/#guru">Guru</a><a href="/#journey">My path</a></nav>
     <div className="header-actions">
      <button className="icon-btn" type="button" onClick={toggle} aria-label={theme==='light'?'Switch to dark theme':'Switch to light theme'}>{theme==='light'?<Moon size={17}/>:<Sun size={18}/>}</button>
      {id?<><span className="hidden lg:block text-sm font-bold">{auth.data?.user.name}</span><Button variant="outline" onClick={()=>void authClient.signOut().then(()=>auth.refetch())}><LogOut size={15} aria-hidden="true"/>Sign out</Button></>:<Dialog.Trigger asChild><Button variant="outline" disabled={auth.isPending}>{auth.isPending?'Checking account':'Sign in'}</Button></Dialog.Trigger>}
     </div>
    </div>
   </header>
   <main id="main" className="shell main-shell">
     {page.id==='practice'?<GuruApp key={id||'local-guest'} userId={id||'local-guest'} authenticated={!!id} onSignIn={()=>setOpen(true)}/>:<InfoPage page={page}/>}
     <SiteConsent show={consentOpen} onClose={()=>setConsentOpen(false)}/>
     <footer className="footer"><span>Swaram Guru · Music practice</span><div className="footer-links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><button type="button" onClick={()=>setConsentOpen(true)}>Cookie preferences</button></div></footer>
   </main>
   <AuthDialog open={open} onDone={()=>{setOpen(false);void auth.refetch()}}/>
  </div>
 </Dialog.Root>;
}
