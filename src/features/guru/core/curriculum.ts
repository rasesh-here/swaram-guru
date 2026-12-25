import type { PitchAssessment, RhythmAssessment, Retry } from './assessment.ts';
export type ExerciseId = 'hold-sa' | 'steady-sa' | 'tap-pulse';
export type Exercise = {
  id: ExerciseId;
  title: string;
  instruction: string;
  kind: 'pitch' | 'tap';
  durationMs: number;
  toleranceCents?: number;
  targetBpm?: number;
};
// Teacher-review required before public release; simple isolated-tone and pulse drills,
// not songs, notation, or a claim to teach a raga.
export const EXERCISES: Readonly<Record<ExerciseId, Exercise>> = {
  'hold-sa': {id:'hold-sa',title:'Find your Sa',instruction:'At a comfortable pitch, sustain your calibrated Sa without forcing your voice. Stop if uncomfortable.',kind:'pitch',durationMs:4000,toleranceCents:35},
  'steady-sa': {id:'steady-sa',title:'Steady Sa',instruction:'Hold the same comfortable Sa steadily. Keep your breathing natural; rest whenever you need.',kind:'pitch',durationMs:6000,toleranceCents:25},
  'tap-pulse': {id:'tap-pulse',title:'Keep a steady pulse',instruction:'Follow the visual pulse and tap along at a comfortable speed. No singing required.',kind:'tap',durationMs:12000,targetBpm:60},
};
export type Attempt = {exerciseId:'hold-sa'|'steady-sa';result:PitchAssessment|Retry} | {exerciseId:'tap-pulse';result:RhythmAssessment|Retry};
export type NextDecision = {exerciseId:ExerciseId;reason:'repeat_for_signal'|'repeat_for_accuracy'|'advance'|'practice_complete';passingAttempts:number};
export function chooseNextExercise(attempts: readonly Attempt[]): NextDecision {
  const current = attempts.at(-1);
  if (!current) return {exerciseId:'hold-sa',reason:'advance',passingAttempts:0};
  if (current.result.status === 'retry') return {exerciseId:current.exerciseId,reason:'repeat_for_signal',passingAttempts:0};
  let passed = 0;
  // Two consecutive measured passes on the same exercise; do not promote after silence.
  for (let i=attempts.length-1; i>=0; i--) {
    const item = attempts[i];
    if (item.exerciseId !== current.exerciseId || item.result.status !== 'measured' || item.result.withinTolerance < .75) break;
    passed++;
  }
  if (passed < 2) return {exerciseId:current.exerciseId,reason:'repeat_for_accuracy',passingAttempts:passed};
  if (current.exerciseId === 'hold-sa') return {exerciseId:'steady-sa',reason:'advance',passingAttempts:passed};
  if (current.exerciseId === 'steady-sa') return {exerciseId:'tap-pulse',reason:'advance',passingAttempts:passed};
  return {exerciseId:'tap-pulse',reason:'practice_complete',passingAttempts:passed};
}
