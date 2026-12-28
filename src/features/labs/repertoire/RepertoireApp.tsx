import {useEffect,useMemo,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {BookOpen,CalendarDays,ChevronRight,Folder,Music2,Plus,Search,StickyNote,LockKeyhole,Pin,Edit3,Trash2,X} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {RepertoireEditor} from './RepertoireEditor';
import {sampleWorkspace} from './workspace';
import type {Inputs,RecordMap,Section,Workspace} from './workspace';
import './repertoire.css';

type Item=RecordMap[Section];
const labels={
 songs:{title:'Repertoire',single:'repertoire entry',icon:Music2,description:'Keep your practice material, lyrics and musical details in one place.'},
 collections:{title:'Collections',single:'collection',icon:Folder,description:'Organize repertoire into ordered sets for your next riyaz.'},
 events:{title:'Events',single:'event',icon:CalendarDays,description:'Plan rehearsals and performances with a ready-to-practice setlist.'},
 notes:{title:'Notes',single:'note',icon:StickyNote,description:'Remember teacher assignments, practice observations and ideas.'}
};
const empty:Workspace={songs:[],collections:[],events:[],notes:[]};
function metadata(item:Item){
 if('language' in item)return [item.language,item.raag,item.taal,item.tempo?item.tempo+' BPM':''].filter(Boolean).join(' / ');
 if('venue' in item)return [item.date?new Date(item.date+'T00:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Date not set',item.venue,item.songIds.length+' pieces'].filter(Boolean).join(' / ');
 if('songIds' in item)return item.songIds.length+' '+(item.songIds.length===1?'piece':'pieces');
 return item.pinned?'Pinned note':item.archived?'Archived note':'Practice note';
}
async function request(path:string,init?:RequestInit):Promise<Workspace>{
 const response=await fetch('/api/labs'+path,{...init,credentials:'same-origin',headers:{'content-type':'application/json','x-swaram-guru':'local-v1',...init?.headers}});
 if(!response.ok){
  const error=await response.json().catch(()=>null);
  throw Error(typeof error?.error==='string'?error.error:'Workspace temporarily unavailable');
 }
 return response.json() as Promise<Workspace>;
}
function Detail({item,data,authenticated,onEdit,onRemove,onSignIn,onUseGoal}:{item:Item;data:Workspace;authenticated:boolean;onEdit:()=>void;onRemove:()=>void;onSignIn:()=>void;onUseGoal:()=>void}){
 return <article className="rep-detail">
  <header><div><p className="eyebrow">Details</p><h2>{item.title}</h2><p>{metadata(item)}</p></div>
   {authenticated?<div className="rep-actions"><Button variant="outline" onClick={onEdit}><Edit3 size={15}/> Edit</Button><button type="button" className="icon-btn rep-delete" onClick={onRemove} aria-label={'Delete '+item.title}><Trash2 size={16}/></button></div>:<Button variant="outline" onClick={onSignIn}><LockKeyhole size={15}/> Sign in to edit</Button>}
  </header>
  {'language' in item&&<><dl className="rep-metadata">{[['Language',item.language],['Singer',item.singer],['Raag',item.raag],['Taal',item.taal],['Tempo',item.tempo?item.tempo+' BPM':''],['Scale',item.scale]].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value||'Not set'}</dd></div>)}</dl><div className="rep-copy"><h3>Lyrics / practice annotation</h3><p className="rep-text">{item.lyrics||'No lyrics or practice annotation yet.'}</p></div></>}
  {'description' in item&&<div className="rep-copy"><h3>{'songId' in item?'Note':'Description'}</h3><p className="rep-text">{item.description||'No description yet.'}</p></div>}
  {'songIds' in item&&<div className="rep-copy"><h3>Setlist <span>{item.songIds.length}</span></h3>{item.songIds.length?<ol className="rep-setlist">{item.songIds.map((id,index)=>{const song=data.songs.find(song=>song.id===id);return song&&<li key={id}><span className="rep-set-index">{String(index+1).padStart(2,'0')}</span><span><strong>{song.title}</strong><small>{metadata(song)}</small></span></li>})}</ol>:<p className="small-note">No repertoire entries linked yet.</p>}</div>}
  {'songId' in item&&item.songId&&<div className="rep-copy"><h3>Linked repertoire</h3><p className="rep-text">{data.songs.find(song=>song.id===item.songId)?.title??'No entry linked'}</p></div>}
  {'songId' in item&&authenticated&&<div className="rep-copy"><h3>Continue with Guru</h3><p className="rep-text">Use this note as a draft learning goal. You'll review it before confirming.</p><Button variant="outline" className="mt-3" onClick={onUseGoal}>Use as Guru goal</Button></div>}
 </article>
}
export function RepertoireApp({section,authenticated,userId,onSignIn}:{section:Section;authenticated:boolean;userId?:string;onSignIn:()=>void}){
 const [data,setData]=useState<Workspace>(()=>authenticated?empty:sampleWorkspace()),[loading,setLoading]=useState(authenticated),[loadError,setLoadError]=useState('');
 const [reload,setReload]=useState(0),[search,setSearch]=useState(''),[filter,setFilter]=useState('all'),[selected,setSelected]=useState<string|null>(null);
 const [editor,setEditor]=useState<{item:Item|null}|null>(null),[deletion,setDeletion]=useState<Item|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const label=labels[section],Icon=label.icon;
 useEffect(()=>{
   if(!authenticated){setData(sampleWorkspace());setLoading(false);setLoadError('');return}
   let current=true;
   setData(empty);setLoading(true);setLoadError('');
   void request('/workspace').then(next=>{if(current){setData(next);setLoading(false)}}).catch(err=>{if(current){setLoadError(err.message);setLoading(false)}});
   return()=>{current=false};
 },[authenticated,reload]);
 const filtered=useMemo(()=>data[section].filter(item=>{
   if(section==='songs'&&'language' in item&&filter!=='all'&&item.language!==filter)return false;
   if(section==='notes'&&'archived' in item&&((filter==='archive')!==item.archived))return false;
   if(section==='events'&&'date' in item&&filter==='upcoming'&&(!item.date||item.date<new Date().toISOString().slice(0,10)))return false;
   const q=search.toLowerCase().trim();
   return !q||[item.title,metadata(item),'description' in item?item.description:'lyrics' in item?item.lyrics:''].some(value=>value.toLowerCase().includes(q));
 }),[data,section,filter,search]);
 const active=filtered.find(item=>item.id===selected)??filtered[0];
 function openGoalDraft(){
  if(!authenticated||!userId||!active||!("songId" in active))return;
  try{sessionStorage.setItem("swaram-guru-goal-draft",JSON.stringify({userId,goal:(active.title+": "+active.description).slice(0,500)}));window.location.assign("/guru")}
  catch{setNotice("Unable to open this note as a goal. Copy its text to Guru instead.")}
 }
 const startCreate=()=>{if(!authenticated){onSignIn();return}setError('');setEditor({item:null})};
 async function save(value:Inputs[Section]){
   if(busy||!authenticated||!editor)return;
   setBusy(true);setError('');
   try{
     const id=editor.item?.id,next=await request('/'+section+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify(value)});
     const nextId=id??next[section].find(item=>!data[section].some(old=>old.id===item.id))?.id;
     setData(next);if(nextId)setSelected(nextId);setSearch('');setFilter('all');setEditor(null);setNotice('Saved to your workspace.');
   }catch(err){setError(err instanceof Error?err.message:'Could not save')}
   finally{setBusy(false)}
 }
 async function remove(){
   if(!authenticated||!deletion||busy)return;setBusy(true);setError('');
   try{setData(await request('/'+section+'/'+deletion.id,{method:'DELETE'}));setDeletion(null);setSelected(null);setNotice('Removed from your workspace.')}
   catch(err){setError(err instanceof Error?err.message:'Could not remove item')}finally{setBusy(false)}
 }
 return <section className="rep-workspace">
  <div className="page-intro"><div><p className="eyebrow">Your music workspace</p><h1 className="page-heading">{label.title}</h1><p>{label.description}</p></div><Button onClick={startCreate}><Plus size={18}/> {authenticated?'New '+label.single:'Sign in to create'}</Button></div>
  <nav className="rep-tabs" aria-label="Library sections">{(Object.keys(labels) as Section[]).map(key=>{const EntryIcon=labels[key].icon;return <a key={key} href={'/'+key} aria-current={section===key?'page':undefined}><EntryIcon size={17}/>{labels[key].title}<span>{data[key].length}</span></a>})}</nav>
  {!authenticated&&<div className="rep-demo-banner"><BookOpen size={18}/><div><strong>Sample workspace</strong><p>These examples are fictional and visible to every guest. Sign in for an editable, private library seeded with a fresh copy.</p></div></div>}
  {notice&&<p className="rep-notice" role="status">{notice}</p>}
  {loading?<div className="rep-empty" role="status"><p>Loading your workspace...</p></div>:loadError?<div className="rep-empty"><p role="alert">{loadError}</p><Button onClick={()=>setReload(n=>n+1)}>Retry</Button></div>:<>
    <div className="rep-toolbar"><label className="rep-search"><Search size={17}/><input aria-label={'Search '+label.title.toLowerCase()} placeholder={'Search '+label.title.toLowerCase()} value={search} onChange={e=>{setSearch(e.target.value);setSelected(null)}}/></label>
    {section==='songs'&&<select aria-label="Filter by language" className="field-input" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All languages</option>{['Gujarati','Hindi','English','Other'].map(lang=><option key={lang}>{lang}</option>)}</select>}
    {section==='events'&&<select aria-label="Filter events" className="field-input" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All events</option><option value="upcoming">Upcoming</option></select>}
    {section==='notes'&&<select aria-label="Filter notes" className="field-input" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Active notes</option><option value="archive">Archived notes</option></select>}
    <span className="rep-count">{filtered.length} {filtered.length===1?'item':'items'}</span></div>
    {filtered.length?<div className="rep-layout"><div className="rep-list" aria-label={label.title}>{filtered.map(item=><button type="button" key={item.id} className="rep-row" aria-pressed={active?.id===item.id} onClick={()=>setSelected(item.id)}><span className="rep-row-icon"><Icon size={21}/></span><span className="rep-row-copy"><strong>{item.title}{'pinned' in item&&item.pinned&&<Pin size={13} aria-label="Pinned"/>}</strong><small>{metadata(item)}</small></span><ChevronRight className="rep-arrow" size={16}/></button>)}</div>
    {active&&<Detail item={active} data={data} authenticated={authenticated} onSignIn={onSignIn} onUseGoal={openGoalDraft} onEdit={()=>{setError('');setEditor({item:active})}} onRemove={()=>{setError('');setDeletion(active)}}/>}</div>:<div className="rep-empty"><Icon size={30}/><h2>{search||filter!=='all'?'No matching items':'No '+label.title.toLowerCase()+' yet'}</h2><p>{search||filter!=='all'?'Try a different search or filter.':'Start by creating a '+label.single+'.'}</p>{authenticated&&<Button onClick={startCreate}><Plus size={16}/> New {label.single}</Button>}</div>}
  </>}
  {editor&&<RepertoireEditor key={editor.item?.id??'new'} section={section} item={editor.item} songs={data.songs} busy={busy} error={error} onClose={()=>setEditor(null)} onSave={value=>void save(value)}/>}
  <Dialog.Root open={!!deletion} onOpenChange={open=>{if(!open&&!busy)setDeletion(null)}}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content" onEscapeKeyDown={e=>{if(busy)e.preventDefault()}} onPointerDownOutside={e=>{if(busy)e.preventDefault()}}>
     <Dialog.Title className="dialog-title">Remove this {label.single}?</Dialog.Title><Dialog.Description className="dialog-description">{deletion?.title} will be removed. {section==='songs'?'Setlist links will also be removed; attached notes will be kept.':'Any linked repertoire entries will remain in your library.'}</Dialog.Description>
     <Dialog.Close asChild><button className="icon-btn dialog-close" type="button" aria-label="Close confirmation" disabled={busy}><X size={18}/></button></Dialog.Close>
     {error&&<p className="alert-text" role="alert">{error}</p>}<div className="rep-dialog-actions"><Button variant="outline" disabled={busy} onClick={()=>setDeletion(null)}>Cancel</Button><Button className="rep-danger" disabled={busy} onClick={()=>void remove()}>{busy?'Removing...':'Remove'}</Button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
 </section>
}
