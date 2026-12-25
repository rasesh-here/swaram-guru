export type PageId='practice'|'privacy'|'terms'|'thanks'|'not-found';
export type PageInfo={id:PageId;title:string;description:string;path:string};
export const PAGES:Record<PageId,PageInfo>={
 practice:{id:'practice',title:'Daily riyaz | Swaram Guru',description:'Practice pitch and rhythm with a personal multilingual music coach.',path:'/'},
 privacy:{id:'privacy',title:'Privacy | Swaram Guru',description:'How Swaram Guru handles practice data, voice questions and optional analytics.',path:'/privacy'},
 terms:{id:'terms',title:'Terms | Swaram Guru',description:'Guidelines for using Swaram Guru as a music practice aid.',path:'/terms'},
 thanks:{id:'thanks',title:'Practice complete | Swaram Guru',description:'Finish your riyaz and return whenever you are ready.',path:'/thanks'},
 'not-found':{id:'not-found',title:'Page not found | Swaram Guru',description:'Return to your practice space.',path:'/404'},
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
 let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}
 canonical.href=new URL(page.path,location.origin).href;
}
