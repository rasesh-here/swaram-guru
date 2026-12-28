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

function sampleId(index:number){return '00000000-0000-4000-8000-'+String(index).padStart(12,'0')}
function eventDate(offset:number){const date=new Date();date.setDate(date.getDate()+offset);return localDate(date)}
export function localDate(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function sampleWorkspace():Workspace {
  const s=sampleId;
  return {
    songs:[
      {...blank.songs,id:s(1),title:'Morning light study',language:'Gujarati',raag:'Bilawal',taal:'Teentaal',tempo:72,scale:'C',singer:'Solo practice',lyrics:'સાધનાની શરૂઆત\n\nશાંત મનથી સા નો સ્વર સાંભળો. એક જ સ્વર પર શ્વાસ અને અવાજ સ્થિર રાખો.\n\nOriginal study: establish Sa, sustain gently and rest between attempts.'},
      {...blank.songs,id:s(2),title:'Quiet evening study',language:'Hindi',raag:'Yaman',taal:'Keharwa',tempo:64,scale:'D',singer:'Solo practice',lyrics:'शाम का अभ्यास\n\nधीरे स्वर लगाएँ। हर स्वर के बाद ध्यान से सुनें और फिर दोहराएँ।\n\nOriginal study: practise a comfortable tone with unhurried phrases.'},
      {...blank.songs,id:s(3),title:'Breath and rhythm study',language:'English',taal:'Dadra',tempo:80,scale:'A',singer:'Solo practice',lyrics:'Count a six-beat cycle in two groups of three.\n\nMark the first beat, sing a comfortable vowel for three beats, then rest for the remaining beats. Repeat without rushing.'},
      {...blank.songs,id:s(7),title:'Three-swar palta',language:'Hindi',raag:'Bilawal',tempo:60,scale:'C',singer:'Foundation practice',lyrics:'मूल पलटा अभ्यास\n\nसा रे ग | रे ग म | ग म प\n\nप्रत्येक समूह को धीरे गाएँ। स्वरों के बीच साफ़ बदलाव रखें।'},
      {...blank.songs,id:s(8),title:'Steady pulse',language:'Gujarati',taal:'Teentaal',tempo:88,scale:'D',singer:'Foundation practice',lyrics:'લયનો અભ્યાસ\n\nચાર સમાન માત્રા ગણો. પહેલા તાલ પર સ્પષ્ટ તાળી આપો અને આગળની માત્રાઓ સમાન રાખો.'},
      {...blank.songs,id:s(9),title:'Open vowel warm-up',language:'English',tempo:55,scale:'A',singer:'Solo practice',lyrics:'Find a comfortable pitch. Sing a soft open vowel for four seconds, listen, then take a breath. Stop if your voice feels tired.'},
      {...blank.songs,id:s(10),title:'Sa and upper Sa',language:'Hindi',raag:'Bilawal',tempo:60,scale:'C',singer:'Foundation practice',lyrics:'सा और तार सा\n\nपहले अपने सहज सा का अभ्यास करें। ऊँचे स्वर में ज़ोर न लगाएँ। केवल आरामदायक सीमा तक जाएँ।'},
      {...blank.songs,id:s(11),title:'Two-part rhythm cue',language:'English',taal:'Keharwa',tempo:96,scale:'D',singer:'Ensemble practice',lyrics:'Count four beats aloud, then repeat the same four beats silently.\n\nA practice partner can tap the next group; keep the beat spacing even.'},
    ],
    collections:[
      {id:s(4),title:'Foundation riyaz',description:'Gentle warm-ups and core swar exercises for everyday practice.',songIds:[s(9),s(1),s(7),s(10)]},
      {id:s(12),title:'Laya practice',description:'Pulse drills followed by six-beat and eight-beat counting.',songIds:[s(8),s(3),s(11)]},
      {id:s(13),title:'Evening rehearsal',description:'A short programme to practise before the next studio session.',songIds:[s(2),s(3),s(11),s(9)]},
    ],
    events:[
      {id:s(5),title:'Studio rehearsal',date:eventDate(7),venue:'Practice room (sample)',description:'Sample private rehearsal. Warm up first, then work through the setlist.',songIds:[s(1),s(3),s(11)]},
      {id:s(14),title:'Foundation workshop',date:eventDate(14),venue:'Classroom (sample)',description:'Practise moving between three adjacent swars and counting a steady pulse.',songIds:[s(9),s(7),s(8)]},
      {id:s(15),title:'Evening listening circle',date:eventDate(21),venue:'Music room (sample)',description:'A relaxed practice session with space for listening and individual feedback.',songIds:[s(2),s(10),s(3)]},
    ],
    notes:[
      {id:s(6),title:'Warm-up reminder',description:'Start with a comfortable Sa. Listen to a reference, then take an unhurried breath before practice.',songId:s(1),pinned:true,archived:false},
      {id:s(16),title:'Next rehearsal checklist',description:'Bring the ordered setlist.\nCheck the starting tonic.\nWarm up for five minutes.\nLeave time to repeat a difficult part.',songId:s(11),pinned:true,archived:false},
      {id:s(17),title:'Palta practice goal',description:'Practise three-swar groups at 60 BPM. Keep Re and Ga clearly separated and repeat slowly if either drifts.',songId:s(7),pinned:false,archived:false},
      {id:s(18),title:'Rhythm observation',description:'Count out loud before tapping. Notice whether the last beat feels rushed. Keep the next cycle equally spaced.',songId:s(8),pinned:false,archived:false},
      {id:s(19),title:'Previous warm-up plan',description:'An example archived note from an earlier practice session.',songId:null,pinned:false,archived:true},
    ],
  };
}
