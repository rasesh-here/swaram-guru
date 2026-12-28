import {useState} from 'react';
import type {FormEvent} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {ArrowDown,ArrowUp,X} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {blank,forms} from './workspace';
import type {Inputs,RecordMap,Section,Song} from './workspace';

type Item=RecordMap[Section];
type EditorProps={section:Section;item:Item|null;songs:Song[];busy:boolean;error:string;onClose:()=>void;onSave:(value:Inputs[Section])=>void};

function SongPicker({songs,selected,onChange,busy}:{songs:Song[];selected:string[];onChange:(ids:string[])=>void;busy:boolean}){
 const ordered=[...selected.map(id=>songs.find(song=>song.id===id)).filter((song):song is Song=>!!song),...songs.filter(song=>!selected.includes(song.id))];
 function move(id:string,delta:number){
   const index=selected.indexOf(id),target=index+delta;
   if(index<0||target<0||target>=selected.length)return;
   const next=[...selected];[next[index],next[target]]=[next[target]!,next[index]!];onChange(next);
 }
 return <fieldset className="rep-song-picker" disabled={busy}>
  <legend>Setlist</legend><p className="small-note">Choose repertoire entries in performance order.</p>
  {!songs.length&&<p className="small-note mt-2">Add a repertoire entry first.</p>}
  <ul>{ordered.map(song=>{
   const index=selected.indexOf(song.id);return <li key={song.id}>
    <label><input type="checkbox" checked={index>=0} onChange={()=>onChange(index>=0?selected.filter(id=>id!==song.id):[...selected,song.id])}/><span>{index>=0?String(index+1)+'. ':''}{song.title}</span></label>
    {index>=0&&<div className="rep-order-actions"><button className="icon-btn" type="button" aria-label={'Move '+song.title+' earlier'} disabled={index===0} onClick={()=>move(song.id,-1)}><ArrowUp size={15}/></button><button className="icon-btn" type="button" aria-label={'Move '+song.title+' later'} disabled={index===selected.length-1} onClick={()=>move(song.id,1)}><ArrowDown size={15}/></button></div>}
   </li>
  })}</ul>
 </fieldset>
}
export function RepertoireEditor({section,item,songs,busy,error,onClose,onSave}:EditorProps){
 const label=section==='songs'?'repertoire entry':section==='collections'?'collection':section==='events'?'event':'note';
 const original:Inputs[Section]=item??blank[section];
 const eventDraft=section==='events'?original as Inputs['events']:null;
 const [selected,setSelected]=useState('songIds' in original?[...original.songIds]:[]);
 const [validation,setValidation]=useState('');
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setValidation('');
  const form=new FormData(event.currentTarget),str=(key:string)=>String(form.get(key)??'').trim();
  let raw:Inputs[Section];
  if(section==='songs')raw={title:str('title'),language:str('language') as Inputs['songs']['language'],lyrics:String(form.get('lyrics')??''),singer:str('singer'),raag:str('raag'),taal:str('taal'),scale:str('scale'),tempo:str('tempo')?Number(str('tempo')):null};
  else if(section==='collections')raw={title:str('title'),description:str('description'),songIds:selected};
  else if(section==='events')raw={title:str('title'),description:str('description'),date:str('date')||null,venue:str('venue'),songIds:selected};
  else raw={title:str('title'),description:str('description'),songId:str('songId')||null,pinned:form.get('pinned')==='on',archived:form.get('archived')==='on'};
  const parsed=forms[section].safeParse(raw);
  if(!parsed.success){setValidation('Enter a title and check the highlighted values. Tempo must be between 20 and 300 BPM.');return}
  onSave(parsed.data);
 }
 return <Dialog.Root open onOpenChange={open=>{if(!open&&!busy)onClose()}}>
  <Dialog.Portal>
   <Dialog.Overlay className="dialog-overlay"/>
   <Dialog.Content className="dialog-content rep-editor" onEscapeKeyDown={e=>{if(busy)e.preventDefault()}} onPointerDownOutside={e=>{if(busy)e.preventDefault()}}>
    <Dialog.Title className="dialog-title">{item?'Edit ':'New '}{label}</Dialog.Title>
    <Dialog.Description className="dialog-description">Your workspace stays private to your account.</Dialog.Description>
    <Dialog.Close asChild><button className="icon-btn dialog-close" type="button" aria-label="Close editor" disabled={busy}><X size={18}/></button></Dialog.Close>
    <form onSubmit={submit}>
     <fieldset disabled={busy}>
      <label className="field">Title<input className="field-input" name="title" required maxLength={140} autoFocus defaultValue={original.title}/></label>
      {'language' in original?<><div className="rep-fields"><label className="field">Language<select className="field-input" name="language" defaultValue={original.language}><option>Gujarati</option><option>Hindi</option><option>English</option><option>Other</option></select></label><label className="field">Singer / performer<input className="field-input" name="singer" maxLength={120} defaultValue={original.singer}/></label>
      <label className="field">Raag<input className="field-input" name="raag" maxLength={120} defaultValue={original.raag}/></label><label className="field">Taal<input className="field-input" name="taal" maxLength={120} defaultValue={original.taal}/></label>
      <label className="field">Tempo (BPM)<input className="field-input" name="tempo" type="number" min="20" max="300" step="1" defaultValue={original.tempo??''}/></label><label className="field">Scale / tonic<input className="field-input" name="scale" maxLength={120} defaultValue={original.scale}/></label></div>
      <label className="field">Lyrics / practice annotation<textarea rows={7} className="field-input" name="lyrics" maxLength={20000} defaultValue={original.lyrics}/></label><p className="small-note mt-2">Only save lyrics you wrote or have permission to use.</p></>:null}
      {'description' in original&&<label className="field">{section==='notes'?'Note':'Description'}<textarea className="field-input" name="description" rows={4} maxLength={2000} defaultValue={original.description}/></label>}
      {eventDraft&&<div className="rep-fields"><label className="field">Date<input className="field-input" type="date" name="date" defaultValue={eventDraft.date??''}/></label><label className="field">Venue<input className="field-input" name="venue" maxLength={120} defaultValue={eventDraft.venue}/></label></div>}
      {'songIds' in original&&<SongPicker songs={songs} selected={selected} onChange={setSelected} busy={busy}/>}
      {'songId' in original&&<><label className="field">Linked repertoire entry<select name="songId" className="field-input" defaultValue={original.songId??''}><option value="">None</option>{songs.map(song=><option key={song.id} value={song.id}>{song.title}</option>)}</select></label><div className="rep-flags"><label><input type="checkbox" name="pinned" defaultChecked={original.pinned}/> Pin this note</label><label><input type="checkbox" name="archived" defaultChecked={original.archived}/> Archive</label></div></>}
     </fieldset>
     {(validation||error)&&<p role="alert" className="alert-text">{validation||error}</p>}
     <div className="rep-dialog-actions"><Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy?'Saving...':'Save '+label}</Button></div>
    </form>
   </Dialog.Content>
  </Dialog.Portal>
 </Dialog.Root>
}
