import {z} from 'zod';

const sections=['songs','collections','events','notes'] as const;
export type Section=typeof sections[number];
export const sectionInput=z.enum(sections);
const title=z.string().trim().min(1).max(140);
const description=z.string().max(2000);
const short=z.string().max(120);
const links=z.array(z.uuid()).max(100).transform(ids=>Array.from(new Set(ids)));
export const songInput=z.object({
  title,language:z.enum(['Gujarati','Hindi','English','Other']),lyrics:z.string().max(20000),
  singer:short,raag:short,taal:short,tempo:z.number().int().min(20).max(300).nullable(),scale:short,
}).strict();
export const collectionInput=z.object({title,description,songIds:links}).strict();
export const eventInput=z.object({title,description,date:z.iso.date().nullable(),venue:short,songIds:links}).strict();
export const noteInput=z.object({title,description,songId:z.uuid().nullable(),pinned:z.boolean(),archived:z.boolean()}).strict();
export const forms={songs:songInput,collections:collectionInput,events:eventInput,notes:noteInput};
export type Inputs={ [K in Section]: z.infer<(typeof forms)[K]> };
export type RecordMap={ [K in Section]: Inputs[K]&{id:string} };
export type Workspace={ [K in Section]: RecordMap[K][] };
export type Song=RecordMap['songs'];
export const blank={
  songs:{title:'',language:'Gujarati',lyrics:'',singer:'',raag:'',taal:'',tempo:null,scale:''},
  collections:{title:'',description:'',songIds:[]},
  events:{title:'',description:'',date:null,venue:'',songIds:[]},
  notes:{title:'',description:'',songId:null,pinned:false,archived:false},
} satisfies Inputs;

const a='00000000-0000-4000-8000-000000000001';
const b='00000000-0000-4000-8000-000000000002';
const c='00000000-0000-4000-8000-000000000003';
const d='00000000-0000-4000-8000-000000000004';
const e='00000000-0000-4000-8000-000000000005';
const f='00000000-0000-4000-8000-000000000006';
export function sampleWorkspace():Workspace {
  const eventDate=new Date(Date.now()+7*86_400_000).toISOString().slice(0,10);
  return {
    songs:[
      {...blank.songs,id:a,title:'Morning light study',language:'Gujarati',raag:'Bilawal',taal:'Teentaal',tempo:72,scale:'C',lyrics:'Original practice annotation: establish Sa, sing gently and leave space to listen between phrases.'},
      {...blank.songs,id:b,title:'Quiet evening study',language:'Hindi',raag:'Yaman',taal:'Keharwa',tempo:64,scale:'D',lyrics:'Original practice annotation: focus on a comfortable, consistent tone. Repeat each phrase slowly.'},
      {...blank.songs,id:c,title:'Breath and rhythm study',language:'English',taal:'Dadra',tempo:80,lyrics:'Original practice annotation: count the beat cycle and pause to breathe.'},
    ],
    collections:[{id:d,title:'Foundation riyaz',description:'A sample collection of gentle warm-ups and timing exercises.',songIds:[a,b,c]}],
    events:[{id:e,title:'Studio rehearsal',date:eventDate,venue:'Practice room (sample)',description:'Sample private rehearsal. Warm up first, then work through the setlist.',songIds:[a,c]}],
    notes:[{id:f,title:'Warm-up reminder',description:'Start with a comfortable Sa. Listen to a reference, then take an unhurried breath before practice.',songId:a,pinned:true,archived:false}],
  };
}
