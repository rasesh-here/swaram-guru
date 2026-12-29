// In-memory only. Account data never enters a shared browser or HTTP cache.
type Entry<T>={value?:T;expiresAt:number;revision:number;flight?:Promise<T>;tail:Promise<unknown>;listeners:Set<()=>void>};
const accountClearers=new Set<(key:string)=>void>();
export function clearAccountCache(key:string){for(const clear of accountClearers)clear(key)}

export function createRequestCache<T>(ttl=300_000,accountScoped=true){
 const entries=new Map<string,Entry<T>>();
 function entry(key:string){
  let item=entries.get(key);
  if(!item){item={expiresAt:0,revision:0,tail:Promise.resolve(),listeners:new Set()};entries.set(key,item)}
  return item;
 }
 function clear(key:string){const item=entries.get(key);entries.delete(key);if(item){item.value=undefined;item.listeners.clear()}}
 if(accountScoped)accountClearers.add(clear);
 function commit(key:string){
  const item=entry(key);
  return (value:T)=>{
   if(entries.get(key)!==item)return;
   item.value=value;item.expiresAt=Date.now()+ttl;item.revision++;
   for(const listener of item.listeners)listener();
  };
 }
 function load(key:string,fetcher:()=>Promise<T>,force=false):Promise<T>{
  const item=entry(key);
  if(item.flight)return item.flight;
  if(!force&&item.value!==undefined&&Date.now()<item.expiresAt)return Promise.resolve(item.value);
  const revision=item.revision;
  const request=Promise.resolve().then(()=>{
   if(entries.get(key)!==item)throw Error('Account changed');
   return fetcher();
  }).then(value=>{
   if(entries.get(key)!==item)throw Error('Account changed');
   // A mutation returning a newer snapshot wins over a GET started earlier.
   if(item.revision===revision)commit(key)(value);
   return item.value??value;
  }).finally(()=>{if(item.flight===request)item.flight=undefined});
  item.flight=request;return request;
 }
 function run<R>(key:string,task:()=>Promise<R>):Promise<R>{
  const item=entry(key);
  const result=item.tail.catch(()=>undefined).then(()=>{
   if(entries.get(key)!==item)throw Error('Account changed');
   return task();
  });
  item.tail=result.catch(()=>undefined);return result;
 }
 return {load,run,commit,clear,lease(key:string){const item=entries.get(key);return()=>!!item&&entries.get(key)===item},fresh:(key:string)=>(entries.get(key)?.expiresAt??0)>Date.now(),peek:(key:string)=>entries.get(key)?.value,subscribe(key:string,listener:()=>void){
  const item=entry(key);item.listeners.add(listener);return()=>{item.listeners.delete(listener)};
 }};
}
