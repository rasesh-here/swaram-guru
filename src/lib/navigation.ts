import {useEffect,useState} from 'react';
import {routeInfo} from './site-meta';

const current=()=>window.location.pathname+window.location.search+window.location.hash;
export function navigateApp(path:string,replace=false){
 if(path===current())return;
 if(replace)window.history.replaceState(null,'',path);else window.history.pushState(null,'',path);
 window.dispatchEvent(new PopStateEvent('popstate'));
}
export function useAppLocation(){
 const [route,setRoute]=useState(current);
 useEffect(()=>{
  const refresh=()=>setRoute(current());
  const click=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;
   if(!link||link.hasAttribute('download')||link.target&&link.target!=='_self')return;
   const url=new URL(link.href,window.location.href);
   const path=url.pathname.replace(/\/$/,'')||'/';
   if(url.origin!==window.location.origin||routeInfo(path).id==='not-found'||url.hash&&url.pathname===location.pathname&&url.search===location.search)return;
   event.preventDefault();navigateApp(url.pathname+url.search+url.hash);
  };
  document.addEventListener('click',click);window.addEventListener('popstate',refresh);window.addEventListener('hashchange',refresh);
  return()=>{document.removeEventListener('click',click);window.removeEventListener('popstate',refresh);window.removeEventListener('hashchange',refresh)};
 },[]);
 return new URL(route,window.location.origin);
}
