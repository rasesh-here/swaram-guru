import type { PitchAssessment, RhythmAssessment, Retry, PatternAssessment } from './assessment.ts';
export type ExerciseId = 'hold-sa' | 'steady-sa' | 'tap-pulse' | 'sargam' | 'palta';
export type TutorVoice = 'female' | 'male';
export const PATTERN_SLOT_MS=2000;
export type Exercise = {
  id: ExerciseId;
  title: string;
  instruction: string;
  kind: 'pitch' | 'tap' | 'pattern';
  notes?: readonly number[];
  durationMs: number;
  toleranceCents?: number;
  targetBpm?: number;
};
// Educational scale and pulse exercises, not songs or raga-specific tuning.
export const EXERCISES: Readonly<Record<ExerciseId, Exercise>> = {
  'hold-sa': {id:'hold-sa',title:'Hold your Sa',instruction:'At a comfortable pitch, sustain your calibrated Sa without forcing your voice. Stop if uncomfortable.',kind:'pitch',durationMs:4000,toleranceCents:35},
  'steady-sa': {id:'steady-sa',title:'Steady Sa',instruction:'Hold the same comfortable Sa steadily. Keep your breathing natural; rest whenever you need.',kind:'pitch',durationMs:6000,toleranceCents:25},
  'tap-pulse': {id:'tap-pulse',title:'Keep a steady pulse',instruction:'Follow the visual pulse and tap along at a comfortable speed. No singing required.',kind:'tap',durationMs:12000,targetBpm:60},
  sargam:{id:'sargam',title:'Sargam alankar',instruction:'Listen to the four-note ascending and descending scale. Sing one swar at a time as it lights up, without forcing your voice.',kind:'pattern',notes:[0,2,4,5,4,2,0],durationMs:7*PATTERN_SLOT_MS,toleranceCents:50},
  palta:{id:'palta',title:'Three-swar palta',instruction:'Listen to the three-note groups. Follow the highlighted swar and sing it for one beat before moving on.',kind:'pattern',notes:[0,2,4,2,4,5,4,5,7,5,7,9],durationMs:12*PATTERN_SLOT_MS,toleranceCents:50},
};
export type Attempt = {exerciseId:'hold-sa'|'steady-sa';result:PitchAssessment|Retry} | {exerciseId:'tap-pulse';result:RhythmAssessment|Retry} | {exerciseId:'sargam'|'palta';result:PatternAssessment|Retry};
export type NextDecision = {exerciseId:ExerciseId;reason:'repeat_for_signal'|'repeat_for_accuracy'|'advance'|'practice_complete';passingAttempts:number};
export function nextPractice(current: ExerciseId, previousPasses: number, attempt: Attempt): NextDecision {
  if (attempt.exerciseId !== current) return {exerciseId:current,reason:'repeat_for_accuracy',passingAttempts:0};
  if (attempt.result.status === 'retry') return {exerciseId:current,reason:'repeat_for_signal',passingAttempts:0};
  const passed=attempt.result.withinTolerance>=.75 ? (previousPasses===1?2:1) : 0;
  if (passed<2) return {exerciseId:current,reason:'repeat_for_accuracy',passingAttempts:passed};
  // A pass streak belongs to the current exercise only.
  if (current==='hold-sa') return {exerciseId:'steady-sa',reason:'advance',passingAttempts:0};
  if (current==='steady-sa') return {exerciseId:'tap-pulse',reason:'advance',passingAttempts:0};
  if (current==='tap-pulse') return {exerciseId:'sargam',reason:'advance',passingAttempts:0};
  if (current==='sargam') return {exerciseId:'palta',reason:'advance',passingAttempts:0};
  return {exerciseId:current,reason:'practice_complete',passingAttempts:0};
}
