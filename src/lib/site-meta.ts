export type PageId='home'|'practice'|'songs'|'collections'|'events'|'notes'|'studio'|'pitch-lens'|'tanpura'|'tapper-tempo'|'live-piano'|'privacy'|'terms'|'thanks'|'not-found';
export type PageInfo={id:PageId;title:string;description:string;path:string};
export const PAGES:Record<PageId,PageInfo>={
 home:{id:'home',title:'Swaram Labs | Your music workspace',description:'Learn, rehearse and organize your music with instruments, repertoire and the multilingual Swaram Guru.',path:'/'},
 practice:{id:'practice',title:'Daily riyaz | Swaram Guru',description:'Practice pitch and rhythm with a personal multilingual music coach.',path:'/guru'},
 songs:{id:'songs',title:'Songs | Swaram Labs',description:'Organize your repertoire and practice songs.',path:'/songs'},
 collections:{id:'collections',title:'Collections | Swaram Labs',description:'Build rehearsal sets from your music library.',path:'/collections'},
 events:{id:'events',title:'Events | Swaram Labs',description:'Prepare your performance and rehearsal setlists.',path:'/events'},
 notes:{id:'notes',title:'Notes | Swaram Labs',description:'Keep personal learning and rehearsal notes.',path:'/notes'},
 studio:{id:'studio',title:'Practice studio | Swaram Labs',description:'Explore vocal practice tools, reference pitch, tempo and notes.',path:'/studio'},
 'pitch-lens':{id:'pitch-lens',title:'Pitch Lens | Swaram Labs',description:'Understand your singing pitch in real time.',path:'/pitch-lens'},
 tanpura:{id:'tanpura',title:'Tanpura | Swaram Labs',description:'Find your Sa with a simple sustained reference.',path:'/tanpura'},
 'tapper-tempo':{id:'tapper-tempo',title:'Tempo | Swaram Labs',description:'Measure and practise a steady pulse.',path:'/tapper-tempo'},
 'live-piano':{id:'live-piano',title:'Piano | Swaram Labs',description:'Explore isolated notes and basic musical intervals.',path:'/live-piano'},
 privacy:{id:'privacy',title:'Privacy | Swaram Labs',description:'How Swaram Labs handles practice data, voice questions and optional analytics.',path:'/privacy'},
 terms:{id:'terms',title:'Terms | Swaram Labs',description:'Guidelines for using Swaram Labs as a music practice aid.',path:'/terms'},
 thanks:{id:'thanks',title:'Practice complete | Swaram Guru',description:'Finish your riyaz and return whenever you are ready.',path:'/thanks'},
 'not-found':{id:'not-found',title:'Page not found | Swaram Labs',description:'Return to your music workspace.',path:'/404'},
};
export function routeInfo(path:string):PageInfo{return Object.values(PAGES).find(x=>x.path===path)??PAGES['not-found']}
export function setPageMeta(page:PageInfo){
 document.title=page.title;
 const meta=(name:string,content:string,property=false)=>{
  const attr=property?'property':'name';
  let element=document.querySelector<HTMLMetaElement>('meta['+attr+'="'+name+'"]');
  if(!element){element=document.createElement('meta');element.setAttribute(attr,name);document.head.append(element)}
  element.content=content;
 };
 meta('description',page.description);
 meta('og:title',page.title,true);meta('og:description',page.description,true);
 meta('og:image',new URL('/og.png',location.origin).href,true);meta('og:url',new URL(page.path,location.origin).href,true);
 if(page.id==='not-found'||page.id==='thanks'||location.hostname==='localhost'||location.hostname==='127.0.0.1')meta('robots','noindex, follow');
 else meta('robots','index, follow');
 let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}
 canonical.href=new URL(page.path,location.origin).href;
}