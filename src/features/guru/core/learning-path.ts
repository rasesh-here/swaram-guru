import {EXERCISES} from './curriculum.ts';
import type {ExerciseId} from './curriculum.ts';

type StepId='calibration'|ExerciseId;
type StepState='complete'|'current'|'locked';
const groups=[
 {id:'sur',name:'Sur',subtitle:'Find and steady your voice',steps:['calibration','hold-sa','steady-sa']},
 {id:'laya',name:'Laya',subtitle:'Feel a steady beat',steps:['tap-pulse']},
 {id:'swar',name:'Sargam',subtitle:'Sing simple swar patterns',steps:['sargam','palta']},
] as const satisfies ReadonlyArray<{id:string;name:string;subtitle:string;steps:readonly StepId[]}>;
const steps:readonly StepId[]=groups.flatMap(group=>group.steps);
const titles:Record<StepId,string>={calibration:'Find your Sa','hold-sa':'Hold your Sa','steady-sa':'Steady Sa','tap-pulse':'Keep a steady pulse',sargam:'Sargam alankar',palta:'Three-swar palta'};
type PathProfile={saHz:number|null;exercise:ExerciseId;completed:boolean};
function duration(id:StepId){
 if(id==='calibration')return '4 sec';
 const exercise=EXERCISES[id];
 return exercise.kind==='tap'?exercise.targetBpm+' BPM':exercise.kind==='pattern'?exercise.notes?.length+' swars':exercise.durationMs/1000+' sec';
}
export function learningPath(profile:PathProfile){
 // This is the current practice path, not a lifetime badge or an assessment of singing ability.
 const count=profile.saHz===null?0:profile.completed?steps.length:Math.max(1,steps.indexOf(profile.exercise));
 const tracks=groups.map(group=>{
  const lessons=group.steps.map((id)=>{
   const i=steps.indexOf(id);
   const state:StepState=i<count?'complete':i===count?'current':'locked';
   return {id,title:titles[id],duration:duration(id),state,index:i+1};
  });
  return {...group,lessons,complete:lessons.every(lesson=>lesson.state==='complete'),active:lessons.some(lesson=>lesson.state==='current')};
 });
 return {tracks,count,total:steps.length,activeTrack:tracks.find(track=>track.active),complete:count===steps.length};
}