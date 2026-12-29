import {useEffect,useMemo,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {BookOpen,Grid2X2,List,LockKeyhole,Plus,Search,SlidersHorizontal,Table,Edit3,Trash2,X} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {createRequestCache} from '../../../lib/request-cache';
import {navigateApp} from '../../../lib/navigation';
import {RepertoireEditor} from './RepertoireEditor';
import {StagePrint} from './StagePrint';
import {RepertoireViews,SongReader,itemMetadata,sectionLabels} from './RepertoireViews';
import type {Item,NoteAction,ViewMode} from './RepertoireViews';
import {localDate,sampleWorkspace} from './workspace';
import type {Inputs,RecordMap,Section,Workspace} from './workspace';
import './repertoire.css';

const workspaceCache=createRequestCache<Workspace>();
const empty:Workspace={songs:[],collections:[],events:[],notes:[]};
const initialFilters={language:'all',raag:'all',taal:'all',singer:'all',scale:'all',collection:'all',tempo:'all',date:'all',archive:'active'};
type Filters=typeof initialFilters;
type Sort='default'|'title'|'tempo'|'songs'|'date';
async function request(path:string,init?:RequestInit):Promise<Workspace>{
 const response=await fetch('/api/labs'+path,{...init,credentials:'same-origin',headers:{'content-type':'application/json','x-swaram-guru':'local-v1',...init?.headers}});
 if(!response.ok){
  const error=await response.json().catch(()=>null);
  throw Error(typeof error?.error==='string'?error.error:'Workspace temporarily unavailable');
 }
 return response.json() as Promise<Workspace>;
}
function filterItems(data:Workspace,section:Section,filters:Filters,search:string,sort:Sort):Item[]{
 const matched=data[section].filter(item=>{
   if('language' in item){
    if(['language','raag','taal','singer','scale'].some(key=>{const k=key as 'language'|'raag'|'taal'|'singer'|'scale';return filters[k]!=='all'&&item[k]!==filters[k]}))return false;
    if(filters.tempo!=='all'&&String(item.tempo)!==filters.tempo)return false;
    if(filters.collection!=='all'&&!data.collections.find(c=>c.id===filters.collection)?.songIds.includes(item.id))return false;
   }
   if('archived' in item&&((filters.archive==='archive')!==item.archived))return false;
   if('venue' in item&&filters.date!=='all'){
    const today=localDate();
    if(filters.date==='upcoming'&&(!item.date||item.date<today))return false;
    if(filters.date==='past'&&(!item.date||item.date>=today))return false;
    if(filters.date==='unscheduled'&&item.date)return false;
   }
   const q=search.toLocaleLowerCase().trim();
   const related='songIds' in item?data.songs.filter(s=>item.songIds.includes(s.id)).map(s=>s.title):'songId' in item?data.songs.filter(s=>s.id===item.songId).map(s=>s.title):data.collections.filter(c=>c.songIds.includes(item.id)).map(c=>c.title);
   return !q||[item.title,itemMetadata(item),'description' in item?item.description:item.lyrics,'singer' in item?item.singer:'',...related].some(value=>value.toLocaleLowerCase().includes(q));
 });
 return [...matched].sort((a,b)=>{
  if(section==='notes'&&'pinned' in a&&'pinned' in b&&!a.archived&&!b.archived&&a.pinned!==b.pinned)return Number(b.pinned)-Number(a.pinned);
  if(sort==='title')return a.title.localeCompare(b.title);
  if(sort==='tempo'&&'tempo' in a&&'tempo' in b)return (a.tempo??Infinity)-(b.tempo??Infinity)||a.title.localeCompare(b.title);
  if(sort==='songs'&&'songIds' in a&&'songIds' in b)return b.songIds.length-a.songIds.length||a.title.localeCompare(b.title);
  if(sort==='date'&&'date' in a&&'date' in b)return (a.date||'9999-99-99').localeCompare(b.date||'9999-99-99');
  return 0;
 });
}
function Detail({item,data,authenticated,onEdit,onRemove,onSignIn,onUseGoal,onClose,previous,next}:{item:Item;data:Workspace;authenticated:boolean;onEdit:()=>void;onRemove:()=>void;onSignIn:()=>void;onUseGoal:()=>void;onClose:()=>void;previous:()=>void;next:()=>void}){
 return <Dialog.Root open onOpenChange={open=>{if(!open)onClose()}}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content rep-detail">
  <Dialog.Close asChild><button type="button" className="icon-btn dialog-close" aria-label="Close details"><X size={18}/></button></Dialog.Close>
  <div className="rep-detail-header"><Dialog.Title className="dialog-title">{item.title}</Dialog.Title><Dialog.Description className="dialog-description">{itemMetadata(item)}</Dialog.Description></div>
  {'language' in item&&<SongReader song={item} data={data} previous={previous} next={next}/>}
  {'description' in item&&<div className="rep-copy"><h3>{'songId' in item?'Note':'Description'}</h3><p className="rep-text">{item.description||'No description yet.'}</p></div>}
  {'songIds' in item&&<div className="rep-copy"><h3>Setlist <span>{item.songIds.length}</span></h3>{item.songIds.length?<ol className="rep-setlist">{item.songIds.map((id,index)=>{const song=data.songs.find(song=>song.id===id);return song&&<li key={id}><span className="rep-set-index">{String(index+1).padStart(2,'0')}</span><a href={'/songs?item='+encodeURIComponent(id)}><strong>{song.title}</strong><small>{itemMetadata(song)}</small></a></li>})}</ol>:<p className="small-note">No songs linked yet.</p>}</div>}
  {'songId' in item&&item.songId&&<div className="rep-copy"><h3>Linked song</h3><a className="rep-linked" href={'/songs?item='+encodeURIComponent(item.songId)}>{data.songs.find(song=>song.id===item.songId)?.title??'Open song'}</a></div>}
  {'songId' in item&&authenticated&&<div className="rep-goal"><h3>Continue with Guru</h3><p>Use this note as a draft learning goal. Review it before confirming.</p><Button variant="outline" onClick={onUseGoal}>Use as Guru goal</Button></div>}
  <div className="rep-dialog-actions">{authenticated?<><Button variant="outline" onClick={onEdit}><Edit3 size={15}/> Edit</Button><Button variant="outline" className="rep-delete" onClick={onRemove}><Trash2 size={15}/> Delete</Button></>:<Button variant="outline" onClick={onSignIn}><LockKeyhole size={15}/> Sign in to edit</Button>}<StagePrint item={item} data={data}/><Button onClick={onClose}>Done</Button></div>
 </Dialog.Content></Dialog.Portal></Dialog.Root>
}
function Facet({name,value,options,onChange}:{name:string;value:string;options:string[];onChange:(value:string)=>void}){
 return <label className="rep-facet"><span>{name}</span><select className="field-input" value={value} onChange={e=>onChange(e.target.value)}><option value="all">All</option>{options.map(option=><option key={option}>{option}</option>)}</select></label>
}
export function RepertoireApp({section,authenticated,userId,itemId,onSignIn}:{section:Section;authenticated:boolean;userId?:string;itemId:string|null;onSignIn:()=>void}){
 const [data,setData]=useState<Workspace>(()=>authenticated&&userId?workspaceCache.peek(userId)??empty:sampleWorkspace()),[loading,setLoading]=useState(authenticated&&(!userId||workspaceCache.peek(userId)===undefined)),[loadError,setLoadError]=useState('');
 const [reload,setReload]=useState(0),[search,setSearch]=useState(''),[filters,setFilters]=useState<Filters>(initialFilters),[sort,setSort]=useState<Sort>('default');
 const [selected,setSelected]=useState<string|null>(itemId),[showFilters,setShowFilters]=useState(false);
 const [view,setView]=useState<ViewMode>(()=>section==='songs'||section==='collections'?'table':'grid');
 const [editor,setEditor]=useState<{item:Item|null}|null>(null),[deletion,setDeletion]=useState<Item|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const label=sectionLabels[section],Icon=label.icon;
 useEffect(()=>{
   if(!authenticated||!userId){setData(sampleWorkspace());setLoading(false);setLoadError('');return}
   let current=true;
   const cached=workspaceCache.peek(userId);
   setData(cached??empty);setLoading(cached===undefined);setLoadError('');
   const unsubscribe=workspaceCache.subscribe(userId,()=>{const next=workspaceCache.peek(userId);if(current&&next)setData(next)});
   void workspaceCache.load(userId,()=>request('/workspace'),reload>0).then(next=>{
    if(current){setData(next);setLoading(false)}
   }).catch(err=>{if(current){setLoadError(err.message);setLoading(false)}});
   return()=>{current=false;unsubscribe()};
 },[authenticated,userId,reload]);
 useEffect(()=>setSelected(itemId),[itemId]);
 async function mutate(path:string,init:RequestInit){
  if(!userId)throw Error('Sign in required');
  const update=workspaceCache.commit(userId);
  return workspaceCache.run(userId,async()=>{const next=await request(path,init);update(next);return next});
 }
 const filtered=useMemo(()=>filterItems(data,section,filters,search,sort),[data,section,filters,search,sort]);
 const active=data[section].find(item=>item.id===selected);
 const hasFilter=Object.keys(filters).some(k=>filters[k as keyof Filters]!==initialFilters[k as keyof Filters]);
 function setFilter(key:keyof Filters,value:string){setFilters(old=>({...old,[key]:value}))}
 function closeDetail(){
  setSelected(null);
  if(new URLSearchParams(location.search).has('item'))navigateApp(location.pathname,true);
 }
 function openGoalDraft(){
  if(!authenticated||!userId||!active||!('songId' in active))return;
  try{sessionStorage.setItem('swaram-guru-goal-draft',JSON.stringify({userId,goal:(active.title+': '+active.description).slice(0,500)}));navigateApp('/guru')}
  catch{setNotice('Unable to open this note as a goal. Copy its text to Guru instead.');closeDetail()}
 }
 function openEditor(item:Item|null){if(!authenticated){closeDetail();onSignIn();return}closeDetail();setError('');setEditor({item})}
 function openRemove(item:Item){closeDetail();setError('');setDeletion(item)}
 function moveReader(delta:number){
  const list=filtered.length&&filtered.some(item=>item.id===selected)?filtered:data[section];const index=list.findIndex(item=>item.id===selected);
  if(list.length)setSelected(list[(index+delta+list.length)%list.length]!.id);
 }
 async function save(value:Inputs[Section]){
   if(busy||!authenticated||!editor)return;
   setBusy(true);setError('');
   try{
     const id=editor.item?.id,next=await mutate('/'+section+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify(value)});
     setData(next);setSearch('');setFilters(initialFilters);setEditor(null);setNotice('Saved to your workspace.');
   }catch(err){setError(err instanceof Error?err.message:'Could not save')}
   finally{setBusy(false)}
 }
 async function noteAction(note:RecordMap['notes'],action:NoteAction){
  if(busy||!authenticated)return;
  setBusy(true);setNotice('');
  const {id,...value}=note;
  if(action==='pin')value.pinned=!value.pinned;
  if(action==='archive')value.archived=!value.archived;
  if(action==='copy'){value.title=(value.title.slice(0,132)+' (copy)').slice(0,140);value.pinned=false}
  try{
   setData(await mutate('/notes'+(action==='copy'?'':'/'+id),{method:action==='copy'?'POST':'PUT',body:JSON.stringify(value)}));
   setNotice(action==='copy'?'Copied note.':action==='pin'?(value.pinned?'Pinned note.':'Unpinned note.'):(value.archived?'Archived note.':'Restored note.'));
  }catch(err){setNotice(err instanceof Error?err.message:'Could not update note')}
  finally{setBusy(false)}
 }
 async function remove(){
   if(!authenticated||!deletion||busy)return;setBusy(true);setError('');
   try{setData(await mutate('/'+section+'/'+deletion.id,{method:'DELETE'}));setDeletion(null);setNotice('Removed from your workspace.')}
   catch(err){setError(err instanceof Error?err.message:'Could not remove item')}finally{setBusy(false)}
 }
 const allCount=data[section].length;
 const songOptions=(key:'raag'|'taal'|'singer'|'scale'|'tempo')=>Array.from(new Set(data.songs.map(song=>song[key]).filter(Boolean).map(String))).sort((a,b)=>key==='tempo'?Number(a)-Number(b):a.localeCompare(b));
 const titleLabel=section==='songs'?'song':label.single;
 return <section className="rep-workspace">
  <div className="rep-intro"><div><h1>{label.title}</h1><p>{label.description}</p></div><Button onClick={()=>openEditor(null)}><Plus size={17}/> {authenticated?'Add '+titleLabel:'Sign in to create'}</Button></div>
  {!authenticated&&<div className="rep-demo-banner"><BookOpen size={17}/><p><strong>Sample workspace.</strong> These are fictional entries. Sign in to create your own private library.</p></div>}
  {notice&&<p className="rep-notice" role="status">{notice}</p>}
  {loadError&&data!==empty&&<div className="rep-notice" role="status">Refresh unavailable; showing your last loaded workspace. <Button variant="outline" onClick={()=>setReload(n=>n+1)}>Retry</Button></div>}
  {loading?<div className="rep-empty" role="status"><p>Loading your workspace...</p></div>:loadError&&data===empty?<div className="rep-empty"><p role="alert">{loadError}</p><Button onClick={()=>setReload(n=>n+1)}>Retry</Button></div>:<>
    <div className="rep-toolbar">
     <label className="rep-search"><Search size={17}/><input aria-label={'Search '+(section==='songs'?'songs':section)} placeholder={'Search '+(section==='songs'?'songs':section)+'...'} value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type="button" aria-label="Clear search" onClick={()=>setSearch('')}><X size={15}/></button>}</label>
     {section==='songs'&&<><select aria-label="Filter by language" className="field-input" value={filters.language} onChange={e=>setFilter('language',e.target.value)}><option value="all">All languages</option>{['Gujarati','Hindi','English','Other'].map(lang=><option key={lang}>{lang}</option>)}</select>
     <Button variant="outline" className="rep-filter-button" aria-expanded={showFilters} onClick={()=>setShowFilters(old=>!old)}><SlidersHorizontal size={16}/> Filters</Button></>}
     {section==='events'&&<select aria-label="Filter events" className="field-input" value={filters.date} onChange={e=>setFilter('date',e.target.value)}><option value="all">All events</option><option value="upcoming">Upcoming</option><option value="past">Past</option><option value="unscheduled">Unscheduled</option></select>}
     {section==='notes'&&<select aria-label="Filter notes" className="field-input" value={filters.archive} onChange={e=>setFilter('archive',e.target.value)}><option value="active">Active notes</option><option value="archive">Archived notes</option></select>}
     <select aria-label="Sort items" className="field-input" value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="default">Default order</option><option value="title">Name A-Z</option>{section==='songs'&&<option value="tempo">Tempo</option>}{(section==='collections'||section==='events')&&<option value="songs">Song count</option>}{section==='events'&&<option value="date">Event date</option>}</select>
     <div className="rep-toggle" aria-label="View mode">{([{mode:'table',icon:Table},{mode:'grid',icon:Grid2X2},{mode:'list',icon:List}] as const).map(({mode,icon:ModeIcon})=><button type="button" key={mode} aria-pressed={view===mode} aria-label={mode+' view'} title={mode+' view'} onClick={()=>setView(mode)}><ModeIcon size={16}/></button>)}</div>
    </div>
    {showFilters&&section==='songs'&&<div className="rep-filters">{(['singer','raag','taal','scale','tempo'] as const).map(key=><Facet key={key} name={key[0]!.toUpperCase()+key.slice(1)} value={filters[key]} options={songOptions(key)} onChange={v=>setFilter(key,v)}/>)}<label className="rep-facet"><span>Collection</span><select aria-label="Filter by collection" className="field-input" value={filters.collection} onChange={e=>setFilter('collection',e.target.value)}><option value="all">All</option>{data.collections.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label></div>}
    <div className="rep-summary"><span>{filtered.length} of {allCount} {allCount===1?titleLabel:titleLabel+'s'}</span>{(hasFilter||search)&&<button type="button" onClick={()=>{setFilters(initialFilters);setSearch('');}}>Clear filters</button>}</div>
    {filtered.length?<RepertoireViews items={filtered} section={section} data={data} view={view} authenticated={authenticated} busy={busy} onOpen={item=>setSelected(item.id)} onEdit={openEditor} onRemove={openRemove} onNoteAction={(item,action)=>void noteAction(item,action)}/>:<div className="rep-empty"><Icon size={30}/><h2>{search||hasFilter?'No matching items':'No '+titleLabel+'s yet'}</h2><p>{search||hasFilter?'Try a different search or filter.':'Start by creating a '+titleLabel+'.'}</p>{authenticated&&!search&&!hasFilter&&<Button onClick={()=>openEditor(null)}><Plus size={16}/> Add {titleLabel}</Button>}</div>}
  </>}
  {active&&!editor&&!deletion&&<Detail item={active} data={data} authenticated={authenticated} onClose={closeDetail} previous={()=>moveReader(-1)} next={()=>moveReader(1)} onSignIn={()=>{closeDetail();onSignIn()}} onUseGoal={openGoalDraft} onEdit={()=>openEditor(active)} onRemove={()=>openRemove(active)}/>}
  {editor&&<RepertoireEditor key={editor.item?.id??'new'} section={section} item={editor.item} songs={data.songs} busy={busy} error={error} onClose={()=>setEditor(null)} onSave={value=>void save(value)}/>}
  <Dialog.Root open={!!deletion} onOpenChange={open=>{if(!open&&!busy)setDeletion(null)}}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content" onEscapeKeyDown={e=>{if(busy)e.preventDefault()}} onPointerDownOutside={e=>{if(busy)e.preventDefault()}}>
     <Dialog.Title className="dialog-title">Remove this {titleLabel}?</Dialog.Title><Dialog.Description className="dialog-description">{deletion?.title} will be removed. {section==='songs'?'Setlist links will also be removed; attached notes will be kept.':'Any linked songs will remain in your library.'}</Dialog.Description>
     <Dialog.Close asChild><button className="icon-btn dialog-close" type="button" aria-label="Close confirmation" disabled={busy}><X size={18}/></button></Dialog.Close>
     {error&&<p className="alert-text" role="alert">{error}</p>}<div className="rep-dialog-actions"><Button variant="outline" disabled={busy} onClick={()=>setDeletion(null)}>Cancel</Button><Button className="rep-danger" disabled={busy} onClick={()=>void remove()}>{busy?'Removing...':'Remove'}</Button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
 </section>
}
