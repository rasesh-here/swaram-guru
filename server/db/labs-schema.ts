import {pgTable,text,boolean,timestamp,uuid,integer,date,primaryKey,index,uniqueIndex,foreignKey,check} from 'drizzle-orm/pg-core';
import {sql} from 'drizzle-orm';
import {user} from './user-schema.ts';

const owner=()=>text('user_id').notNull().references(()=>user.id,{onDelete:'cascade'});
const id=()=>uuid('id').defaultRandom().primaryKey();
const updated=()=>timestamp('updated_at',{withTimezone:true}).notNull().defaultNow();

export const labsWorkspace=pgTable('labs_workspace',{
  userId:text('user_id').primaryKey().references(()=>user.id,{onDelete:'cascade'}),
  seededAt:timestamp('seeded_at',{withTimezone:true}).notNull().defaultNow(),
});
export const labsSong=pgTable('labs_song',{
  id:id(),userId:owner(),title:text('title').notNull(),language:text('language').notNull(),
  lyrics:text('lyrics').notNull().default(''),singer:text('singer').notNull().default(''),raag:text('raag').notNull().default(''),
  taal:text('taal').notNull().default(''),tempo:integer('tempo'),scale:text('scale').notNull().default(''),updatedAt:updated(),
},t=>[uniqueIndex('labs_song_id_user_idx').on(t.id,t.userId),index('labs_song_user_idx').on(t.userId),check('labs_song_language',sql`${t.language} in ('Gujarati','Hindi','English','Other')`),check('labs_song_tempo',sql`${t.tempo} is null or ${t.tempo} between 20 and 300`)]);
export const labsCollection=pgTable('labs_collection',{
  id:id(),userId:owner(),title:text('title').notNull(),description:text('description').notNull().default(''),updatedAt:updated(),
},t=>[uniqueIndex('labs_collection_id_user_idx').on(t.id,t.userId),index('labs_collection_user_idx').on(t.userId)]);
export const labsCollectionSong=pgTable('labs_collection_song',{
  userId:owner(),collectionId:uuid('collection_id').notNull(),songId:uuid('song_id').notNull(),position:integer('position').notNull(),
},t=>[primaryKey({columns:[t.collectionId,t.songId]}),foreignKey({columns:[t.collectionId,t.userId],foreignColumns:[labsCollection.id,labsCollection.userId]}).onDelete('cascade'),foreignKey({columns:[t.songId,t.userId],foreignColumns:[labsSong.id,labsSong.userId]}).onDelete('cascade')]);
export const labsEvent=pgTable('labs_event',{
  id:id(),userId:owner(),title:text('title').notNull(),description:text('description').notNull().default(''),
  date:date('date'),venue:text('venue').notNull().default(''),updatedAt:updated(),
},t=>[uniqueIndex('labs_event_id_user_idx').on(t.id,t.userId),index('labs_event_user_idx').on(t.userId)]);
export const labsEventSong=pgTable('labs_event_song',{
  userId:owner(),eventId:uuid('event_id').notNull(),songId:uuid('song_id').notNull(),position:integer('position').notNull(),
},t=>[primaryKey({columns:[t.eventId,t.songId]}),foreignKey({columns:[t.eventId,t.userId],foreignColumns:[labsEvent.id,labsEvent.userId]}).onDelete('cascade'),foreignKey({columns:[t.songId,t.userId],foreignColumns:[labsSong.id,labsSong.userId]}).onDelete('cascade')]);
export const labsNote=pgTable('labs_note',{
  id:id(),userId:owner(),title:text('title').notNull(),description:text('description').notNull().default(''),
  songId:uuid('song_id'),pinned:boolean('pinned').notNull().default(false),archived:boolean('archived').notNull().default(false),updatedAt:updated(),
},t=>[index('labs_note_user_idx').on(t.userId),foreignKey({columns:[t.songId,t.userId],foreignColumns:[labsSong.id,labsSong.userId]})]);
export const labsSchema={labsWorkspace,labsSong,labsCollection,labsCollectionSong,labsEvent,labsEventSong,labsNote};
