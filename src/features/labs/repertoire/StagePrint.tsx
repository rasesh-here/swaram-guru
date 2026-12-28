import {Printer} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import type {Item} from './RepertoireViews';
import {itemMetadata} from './RepertoireViews';
import type {Song,Workspace} from './workspace';

export function StagePrint({item,data}:{item:Item;data:Workspace}){
 const songs='language' in item?[item]:'songIds' in item?item.songIds.map(id=>data.songs.find(song=>song.id===id)).filter((song):song is Song=>!!song):[];
 if(!songs.length)return null;
 return <>
  <Button variant="outline" onClick={()=>window.print()}><Printer size={15} aria-hidden="true"/> Print / save PDF</Button>
  <div className="rep-print">
   {'songIds' in item&&<header><h1>{item.title}</h1><p>{itemMetadata(item)}</p>{item.description&&<p>{item.description}</p>}</header>}
   {songs.map((song,i)=><article key={song.id}><header><p className="print-index">{String(i+1).padStart(2,'0')} / {songs.length}</p><h2>{song.title}</h2><p>{itemMetadata(song)}</p>{song.singer&&<p>{song.singer}</p>}</header><p className="rep-print-lyrics">{song.lyrics||'No lyrics or practice annotation yet.'}</p></article>)}
  </div>
 </>;
}