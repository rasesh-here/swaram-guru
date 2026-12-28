import {useState} from 'react';
import {Archive,ArchiveRestore,CalendarDays,ChevronLeft,ChevronRight,Copy,Edit3,Folder,MapPin,Music2,Pin,StickyNote,Trash2} from 'lucide-react';
import type {RecordMap,Section,Song,Workspace} from './workspace';

export type Item=RecordMap[Section];
export type ViewMode='table'|'grid'|'list';
export type NoteAction='pin'|'archive'|'copy';
const dateFormat=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'});
const labels={
 songs:{title:'Lyrics collection',single:'song',icon:Music2,description:'Manage lyrics and practice material, with musical details ready for rehearsal.'},
 collections:{title:'Collections',single:'collection',icon:Folder,description:'Group songs into sets for practice, rehearsal and performance.'},
 events:{title:'Events',single:'event',icon:CalendarDays,description:'Plan your programme and keep an ordered setlist for every session.'},
 notes:{title:'Notes',single:'note',icon:StickyNote,description:'Capture lesson assignments, observations and ideas.'},
};
export const sectionLabels=labels;
function dateLabel(date:string|null){return date?dateFormat.format(new Date(date+'T00:00:00')):'Date not set'}
function songCount(num:number){return num+' '+(num===1?'song':'songs')}
function joined(items:(string|null)[]){return items.filter(Boolean).join(' / ')}
function collectionsFor(song:Song,data:Workspace){return data.collections.filter(c=>c.songIds.includes(song.id)).map(c=>c.title)}
export function itemMetadata(item:Item){
 if('language' in item)return joined([item.language,item.raag,item.taal,item.tempo?item.tempo+' BPM':null,item.scale]);
 if('venue' in item)return joined([dateLabel(item.date),item.venue,songCount(item.songIds.length)]);
 if('songIds' in item)return songCount(item.songIds.length);
 return item.archived?'Archived note':item.pinned?'Pinned note':'Practice note';
}
function rowCopy(item:Item){return 'description' in item?item.description:item.lyrics}
function OptionActions({item,authenticated,busy,onOpen,onEdit,onRemove,onNoteAction}:{item:Item;authenticated:boolean;busy:boolean;onOpen:()=>void;onEdit:()=>void;onRemove:()=>void;onNoteAction:(action:NoteAction)=>void}){
 return <div className="rep-item-actions">
  {'songId' in item&&authenticated&&<>
   <button type="button" className="rep-action" aria-label={(item.pinned?'Unpin ':'Pin ')+item.title} aria-pressed={item.pinned} title={item.pinned?'Unpin note':'Pin note'} disabled={busy} onClick={()=>onNoteAction('pin')}><Pin size={16}/></button>
   <button type="button" className="rep-action" aria-label={(item.archived?'Restore ':'Archive ')+item.title} title={item.archived?'Restore note':'Archive note'} disabled={busy} onClick={()=>onNoteAction('archive')}>{item.archived?<ArchiveRestore size={16}/>:<Archive size={16}/>}</button>
   <button type="button" className="rep-action" aria-label={'Copy '+item.title} title="Make a copy" disabled={busy} onClick={()=>onNoteAction('copy')}><Copy size={15}/></button>
  </>}
  {authenticated&&<>
   <button type="button" className="rep-action" aria-label={'Edit '+item.title} title="Edit" disabled={busy} onClick={onEdit}><Edit3 size={15}/></button>
   <button type="button" className="rep-action rep-delete" aria-label={'Delete '+item.title} title="Delete" disabled={busy} onClick={onRemove}><Trash2 size={15}/></button>
  </>}
  <button type="button" className="rep-action" aria-label={'Open '+item.title} title="Open details" onClick={onOpen}><ChevronRight size={17}/></button>
 </div>
}
interface ViewsProps {
 section:Section;items:Item[];data:Workspace;view:ViewMode;authenticated:boolean;busy:boolean;
 onOpen:(item:Item)=>void;onEdit:(item:Item)=>void;onRemove:(item:Item)=>void;onNoteAction:(item:RecordMap['notes'],action:NoteAction)=>void;
}
function Actions({item,props}:{item:Item;props:ViewsProps}){
 return <OptionActions item={item} authenticated={props.authenticated} busy={props.busy} onOpen={()=>props.onOpen(item)} onEdit={()=>props.onEdit(item)} onRemove={()=>props.onRemove(item)} onNoteAction={action=>{'songId' in item&&props.onNoteAction(item,action)}}/>
}
function SongTable(props:ViewsProps){
 const {items,data,onOpen}=props;
 return <div className="rep-table-wrap"><table className="rep-table">
  <thead><tr><th scope="col">Song title</th><th scope="col">Language</th><th scope="col" className="rep-optional">Raag</th><th scope="col" className="rep-optional">Taal</th><th scope="col">Scale / BPM</th><th scope="col" className="rep-wide-only">Collections</th><th scope="col" className="rep-action-col"><span className="sr-only">Actions</span></th></tr></thead>
  <tbody>{items.filter((item):item is Song=>'language' in item).map(item=><tr key={item.id}>
   <td><button type="button" className="rep-title-button" onClick={()=>onOpen(item)}>{item.title}</button>{item.singer&&<span className="rep-cell-sub">{item.singer}</span>}<span className="rep-mobile-meta">{joined([item.language,item.raag,item.taal,item.scale,item.tempo?item.tempo+' BPM':null])}</span></td>
   <td><span className="rep-label">{item.language}</span></td><td className="rep-optional">{item.raag||'Not set'}</td><td className="rep-optional">{item.taal||'Not set'}</td>
   <td className="rep-mono">{joined([item.scale,item.tempo?String(item.tempo):null])||'Not set'}</td><td className="rep-wide-only">{collectionsFor(item,data).join(', ')||'None'}</td>
   <td className="rep-action-col"><Actions item={item} props={props}/></td>
  </tr>)}</tbody>
 </table></div>
}
function GeneralTable(props:ViewsProps){
 const {items,section,onOpen}=props;
 return <div className="rep-table-wrap"><table className="rep-table rep-general-table">
  <thead><tr><th scope="col">Name</th><th scope="col">{section==='events'?'Date & venue':'Description'}</th><th scope="col">{section==='notes'?'Status':'Songs'}</th><th scope="col" className="rep-action-col"><span className="sr-only">Actions</span></th></tr></thead>
  <tbody>{items.map(item=><tr key={item.id}><td><button type="button" className="rep-title-button" onClick={()=>onOpen(item)}>{item.title}</button><span className="rep-mobile-meta">{itemMetadata(item)}</span></td>
   <td className="rep-truncate">{'venue' in item?joined([dateLabel(item.date),item.venue]):rowCopy(item)||'No description'}</td>
   <td>{'songIds' in item?item.songIds.length:itemMetadata(item)}</td><td className="rep-action-col"><Actions item={item} props={props}/></td></tr>)}</tbody>
 </table></div>
}
function Card({item,props}:{item:Item;props:ViewsProps}){
 const Icon=sectionLabels[props.section].icon;
 const linked='songId' in item&&props.data.songs.find(song=>song.id===item.songId);
 return <article className="rep-card">
  <button type="button" className="rep-card-main" onClick={()=>props.onOpen(item)}>
   <div className="rep-card-heading"><Icon size={17}/><h2>{item.title}</h2>{'songId' in item&&item.pinned&&<Pin size={15} className="rep-pinned-icon" aria-label="Pinned"/>}{'language' in item&&<span className="rep-label">{item.language}</span>}</div>
   {rowCopy(item)&&<p className="rep-preview">{rowCopy(item)}</p>}
   <div className="rep-card-meta">
    {'venue' in item?<><span><CalendarDays size={13}/>{dateLabel(item.date)}</span>{item.venue&&<span><MapPin size={13}/>{item.venue}</span>}</>:'language' in item?<span>{joined([item.raag,item.taal,item.scale,item.tempo?item.tempo+' BPM':null])||'Musical details not set'}</span>:null}
    {'songIds' in item&&<span><Music2 size={14}/>{songCount(item.songIds.length)}</span>}
    {linked&&<span><Music2 size={14}/>{linked.title}</span>}
   </div>
  </button>
  <div className="rep-card-footer"><span>{props.section==='events'?'Setlist':props.section==='collections'?'Open collection':props.section==='notes'?'View note':'Read lyrics'}</span><Actions item={item} props={props}/></div>
 </article>
}
export function RepertoireViews(props:ViewsProps){
 if(props.view==='table')return props.section==='songs'?<SongTable {...props}/>:<GeneralTable {...props}/>;
 const cards=(items:Item[])=><div className={'rep-cards rep-view-'+props.view}>{items.map(item=><Card key={item.id} item={item} props={props}/>)}</div>;
 if(props.section!=='notes')return cards(props.items);
 const pinned=props.items.filter(item=>'pinned' in item&&item.pinned&&!item.archived),others=props.items.filter(item=>!pinned.includes(item));
 return <>{pinned.length>0&&<section className="rep-note-section"><h2>Pinned</h2>{cards(pinned)}</section>}{others.length>0&&<section className="rep-note-section">{pinned.length>0&&<h2>Other notes</h2>}{cards(others)}</section>}</>;
}
export function SongReader({song,data,previous,next}:{song:Song;data:Workspace;previous:()=>void;next:()=>void}){
 const [fontSize,setFontSize]=useState(17);
 const fields=[['Language',song.language],['Singer',song.singer],['Raag',song.raag],['Taal',song.taal],['Tempo',song.tempo?song.tempo+' BPM':''],['Scale',song.scale]];
 const collections=collectionsFor(song,data);
 return <>
  <dl className="rep-metadata">{fields.filter(([,value])=>value).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
  {collections.length>0&&<p className="small-note">Collections: {collections.join(', ')}</p>}
  <section className="rep-copy"><header className="rep-reader-tools"><h3>Lyrics / practice annotation</h3><div className="rep-reader-font" aria-label="Text size"><button type="button" disabled={fontSize<=14} aria-label="Decrease text size" onClick={()=>setFontSize(n=>Math.max(14,n-2))}>A</button><button type="button" disabled={fontSize>=25} aria-label="Increase text size" onClick={()=>setFontSize(n=>Math.min(25,n+2))}>A+</button></div></header><p className="rep-reader-text" style={{fontSize}}>{song.lyrics||'No lyrics or practice annotation yet.'}</p></section>
  <div className="rep-reader-nav"><button type="button" className="btn btn-outline" onClick={previous}><ChevronLeft size={15}/> Previous</button><button type="button" className="btn btn-outline" onClick={next}>Next <ChevronRight size={15}/></button></div>
 </>;
}
