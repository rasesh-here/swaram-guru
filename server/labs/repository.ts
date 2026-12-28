import {and,asc,desc,eq,inArray} from 'drizzle-orm';
import type {PgDatabase,PgQueryResultHKT} from 'drizzle-orm/pg-core';
import type {schema} from '../db/schema.ts';
import {labsWorkspace,labsSong,labsCollection,labsCollectionSong,labsEvent,labsEventSong,labsNote} from '../db/labs-schema.ts';
import {collectionInput,eventInput,noteInput,sampleWorkspace,songInput} from '../../src/features/labs/repertoire/workspace.ts';
import type {Section,Workspace} from '../../src/features/labs/repertoire/workspace.ts';

export class WorkspaceError extends Error {
  readonly status:400|404;
  constructor(message:string,status:400|404=400){super(message);this.status=status}
}
export interface LabsRepository{
  get(userId:string):Promise<Workspace>;
  save(userId:string,section:Section,id:string|null,value:unknown):Promise<Workspace>;
  remove(userId:string,section:Section,id:string):Promise<Workspace>;
}

export function createLabsRepository<T extends PgQueryResultHKT>(db:PgDatabase<T,typeof schema>):LabsRepository{
  async function init(userId:string){
    await db.transaction(async tx=>{
      const created=await tx.insert(labsWorkspace).values({userId}).onConflictDoNothing().returning({userId:labsWorkspace.userId});
      if(!created.length)return;
      const data=sampleWorkspace(),songIds=new Map<string,string>();
      const songs=data.songs.map(song=>{
        const id=crypto.randomUUID();songIds.set(song.id,id);return {...song,id,userId};
      });
      const collections=data.collections.map(({songIds:links,...collection})=>({record:{...collection,id:crypto.randomUUID(),userId},links}));
      const events=data.events.map(({songIds:links,...event})=>({record:{...event,id:crypto.randomUUID(),userId},links}));
      const collectionLinks=collections.flatMap(({record,links})=>links.map((songId,position)=>({collectionId:record.id,userId,songId:songIds.get(songId)!,position})));
      const eventLinks=events.flatMap(({record,links})=>links.map((songId,position)=>({eventId:record.id,userId,songId:songIds.get(songId)!,position})));
      const notes=data.notes.map(note=>({...note,id:crypto.randomUUID(),userId,songId:note.songId?songIds.get(note.songId)!:null}));
      if(songs.length)await tx.insert(labsSong).values(songs);
      if(collections.length)await tx.insert(labsCollection).values(collections.map(({record})=>record));
      if(collectionLinks.length)await tx.insert(labsCollectionSong).values(collectionLinks);
      if(events.length)await tx.insert(labsEvent).values(events.map(({record})=>record));
      if(eventLinks.length)await tx.insert(labsEventSong).values(eventLinks);
      if(notes.length)await tx.insert(labsNote).values(notes);
    });
  }
  async function snapshot(userId:string):Promise<Workspace>{
    const [songs,collections,collectionLinks,events,eventLinks,notes]=await Promise.all([
      db.select({id:labsSong.id,title:labsSong.title,language:labsSong.language,lyrics:labsSong.lyrics,singer:labsSong.singer,raag:labsSong.raag,taal:labsSong.taal,tempo:labsSong.tempo,scale:labsSong.scale}).from(labsSong).where(eq(labsSong.userId,userId)).orderBy(asc(labsSong.title)),
      db.select({id:labsCollection.id,title:labsCollection.title,description:labsCollection.description}).from(labsCollection).where(eq(labsCollection.userId,userId)).orderBy(asc(labsCollection.title)),
      db.select({collectionId:labsCollectionSong.collectionId,songId:labsCollectionSong.songId}).from(labsCollectionSong).where(eq(labsCollectionSong.userId,userId)).orderBy(asc(labsCollectionSong.position)),
      db.select({id:labsEvent.id,title:labsEvent.title,description:labsEvent.description,date:labsEvent.date,venue:labsEvent.venue}).from(labsEvent).where(eq(labsEvent.userId,userId)).orderBy(asc(labsEvent.date)),
      db.select({eventId:labsEventSong.eventId,songId:labsEventSong.songId}).from(labsEventSong).where(eq(labsEventSong.userId,userId)).orderBy(asc(labsEventSong.position)),
      db.select({id:labsNote.id,title:labsNote.title,description:labsNote.description,songId:labsNote.songId,pinned:labsNote.pinned,archived:labsNote.archived}).from(labsNote).where(eq(labsNote.userId,userId)).orderBy(desc(labsNote.pinned),desc(labsNote.updatedAt)),
    ]);
    return {songs:songs.map(song=>({...song,language:songInput.shape.language.parse(song.language)})),
      collections:collections.map(collection=>({...collection,songIds:collectionLinks.filter(link=>link.collectionId===collection.id).map(link=>link.songId)})),
      events:events.map(event=>({...event,songIds:eventLinks.filter(link=>link.eventId===event.id).map(link=>link.songId)})),notes};
  }
  function missing(count:number){if(count!==1)throw new WorkspaceError('Item not found',404)}
  return {
    async get(userId){await init(userId);return snapshot(userId)},
    async save(userId,section,id,value){
      await init(userId);
      await db.transaction(async tx=>{
        const newId=id??crypto.randomUUID(),updatedAt=new Date();
        const checkSongs=async(ids:string[])=>{
          if(!ids.length)return;
          const rows=await tx.select({id:labsSong.id}).from(labsSong).where(and(eq(labsSong.userId,userId),inArray(labsSong.id,ids)));
          if(rows.length!==ids.length)throw new WorkspaceError('Choose songs from your own repertoire');
        };
        if(section==='songs'){
          const song=songInput.parse(value);
          if(id)missing((await tx.update(labsSong).set({...song,updatedAt}).where(and(eq(labsSong.id,id),eq(labsSong.userId,userId))).returning({id:labsSong.id})).length);
          else await tx.insert(labsSong).values({...song,id:newId,userId});
        }else if(section==='collections'){
          const {songIds,...collection}=collectionInput.parse(value);
          await checkSongs(songIds);
          if(id)missing((await tx.update(labsCollection).set({...collection,updatedAt}).where(and(eq(labsCollection.id,id),eq(labsCollection.userId,userId))).returning({id:labsCollection.id})).length);
          else await tx.insert(labsCollection).values({...collection,id:newId,userId});
          await tx.delete(labsCollectionSong).where(and(eq(labsCollectionSong.collectionId,newId),eq(labsCollectionSong.userId,userId)));
          if(songIds.length)await tx.insert(labsCollectionSong).values(songIds.map((songId,position)=>({collectionId:newId,userId,songId,position})));
        }else if(section==='events'){
          const {songIds,...event}=eventInput.parse(value);
          await checkSongs(songIds);
          if(id)missing((await tx.update(labsEvent).set({...event,updatedAt}).where(and(eq(labsEvent.id,id),eq(labsEvent.userId,userId))).returning({id:labsEvent.id})).length);
          else await tx.insert(labsEvent).values({...event,id:newId,userId});
          await tx.delete(labsEventSong).where(and(eq(labsEventSong.eventId,newId),eq(labsEventSong.userId,userId)));
          if(songIds.length)await tx.insert(labsEventSong).values(songIds.map((songId,position)=>({eventId:newId,userId,songId,position})));
        }else{
          const note=noteInput.parse(value);
          if(note.songId)await checkSongs([note.songId]);
          if(id)missing((await tx.update(labsNote).set({...note,updatedAt}).where(and(eq(labsNote.id,id),eq(labsNote.userId,userId))).returning({id:labsNote.id})).length);
          else await tx.insert(labsNote).values({...note,id:newId,userId});
        }
      });
      return snapshot(userId);
    },
    async remove(userId,section,id){
      await init(userId);
      await db.transaction(async tx=>{
        if(section==='songs'){
          await tx.update(labsNote).set({songId:null,updatedAt:new Date()}).where(and(eq(labsNote.userId,userId),eq(labsNote.songId,id)));
          missing((await tx.delete(labsSong).where(and(eq(labsSong.id,id),eq(labsSong.userId,userId))).returning({id:labsSong.id})).length);
        }else if(section==='collections')missing((await tx.delete(labsCollection).where(and(eq(labsCollection.id,id),eq(labsCollection.userId,userId))).returning({id:labsCollection.id})).length);
        else if(section==='events')missing((await tx.delete(labsEvent).where(and(eq(labsEvent.id,id),eq(labsEvent.userId,userId))).returning({id:labsEvent.id})).length);
        else missing((await tx.delete(labsNote).where(and(eq(labsNote.id,id),eq(labsNote.userId,userId))).returning({id:labsNote.id})).length);
      });
      return snapshot(userId);
    },
  };
}
