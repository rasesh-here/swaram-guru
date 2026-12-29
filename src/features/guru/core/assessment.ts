// Deterministic, local-only measurement. No network, audio synthesis, or stored recordings.
export interface PitchObservation {
  timestampMs: number;
  freqHz: number;
  confidence: number;
}
export interface CaptureWindow {
  startMs: number;
  endMs: number;
  observations: readonly PitchObservation[];
}
type RetryReason = 'insufficient_signal' | 'unstable_sa' | 'invalid_input';
export interface Retry { status: 'retry'; reason: RetryReason; coverage?: number }
export interface SaCalibration {
  status: 'measured';
  saHz: number;
  coverage: number;
  spreadCents: number;
}
export interface PitchAssessment {
  status: 'measured';
  coverage: number;
  medianSignedCents: number;
  medianAbsoluteCents: number;
  withinTolerance: number;
  toleranceCents: number;
  correction: 'raise' | 'lower' | 'steady' | 'on_target';
}
export interface PatternAssessment extends PitchAssessment { notesMatched:number; notesTotal:number; weakestNote:string; weakestDirection:'raise'|'lower'|'steady'|'retry'|'none' }
export type PatternNote={degree:number;result:PitchAssessment|Retry};
export interface PatternReport {summary:PatternAssessment|Retry;notes:PatternNote[]}
export interface RhythmAssessment {
  status: 'measured';
  intervals: number;
  estimatedBpm: number;
  medianAbsoluteErrorMs: number;
  withinTolerance: number;
  toleranceMs: number;
  correction: 'faster' | 'slower' | 'steadier' | 'on_target';
}
type Weighted = { value: number; weight: number };
const MAX_FRAME_HOLD_MS = 180;
const MIN_CONFIDENCE = 0.75;
const MIN_COVERAGE = 0.6;
const isValidHz = (hz: number) => Number.isFinite(hz) && hz >= 50 && hz <= 2000;
const round = (n: number, digits = 1) => Number(n.toFixed(digits));
export function centsBetween(observedHz: number, targetHz: number): number {
  if (!isValidHz(observedHz) || !isValidHz(targetHz)) throw new RangeError('Invalid frequency');
  return 1200 * Math.log2(observedHz / targetHz);
}
function quantile(values: readonly Weighted[], p: number): number {
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((a, b) => a + b.weight, 0);
  let running = 0;
  for (const item of sorted) {
    running += item.weight;
    if (running >= total * p) return item.value;
  }
  return sorted.at(-1)!.value;
}
function weightedFrames(w: CaptureWindow,minCoverage=MIN_COVERAGE,minFrames=8,minConfidence=MIN_CONFIDENCE): { frames: Weighted[]; coverage: number; longestRunMs:number } | Retry {
  const duration = w.endMs - w.startMs;
  if (!Number.isFinite(w.startMs) || !Number.isFinite(w.endMs) || duration < 1500 || duration > 30000 || w.observations.length > 10000) {
    return { status: 'retry', reason: 'invalid_input' };
  }
  // Keep invalid/low-confidence entries present so they can interrupt a preceding valid frame.
  const observations = [...w.observations].filter(o => Number.isFinite(o.timestampMs) && o.timestampMs >= w.startMs && o.timestampMs < w.endMs).sort((a,b) => a.timestampMs - b.timestampMs);
  const frames: Weighted[] = [];
  let run=0,longestRunMs=0,previousEnd=-1;
  for (let i = 0; i < observations.length; i++) {
    const child = observations[i];
    const next = observations[i+1]?.timestampMs ?? w.endMs;
    const weight = Math.max(0, Math.min(MAX_FRAME_HOLD_MS, next - child.timestampMs));
    if (weight > 0 && isValidHz(child.freqHz) && Number.isFinite(child.confidence) && child.confidence >= minConfidence && child.confidence <= 1) {
      frames.push({ value: child.freqHz, weight });
      run=previousEnd===child.timestampMs?run+weight:weight;
      longestRunMs=Math.max(longestRunMs,run);previousEnd=child.timestampMs+weight;
    }else{
      run=0;previousEnd=-1;
    }
  }
  const coverage = frames.reduce((a,b) => a + b.weight, 0) / duration;
  if (coverage < minCoverage || frames.length < minFrames) {
    return { status: 'retry', reason: 'insufficient_signal', coverage: round(coverage, 3) };
  }
  return { frames, coverage, longestRunMs };
}
export function calibrateSa(w: CaptureWindow): SaCalibration | Retry {
  // A tonic is a reference frequency, not a sustained-voice grade. Prefer
  // two voiced seconds, but a shorter stable, high-confidence section can
  // identify the reference without weakening the later hold exercises.
  let out = weightedFrames(w,0.5);
  if ('status' in out) {
    if(out.reason!=='insufficient_signal')return out;
    const brief=weightedFrames(w,450/(w.endMs-w.startMs),5);
    if('status' in brief||brief.longestRunMs<150)return out;
    out=brief;
  }
  const saHz = quantile(out.frames, 0.5);
  const deviations = out.frames.map(f => ({ value: Math.abs(centsBetween(f.value, saHz)), weight: f.weight }));
  const spread = quantile(deviations, 0.9);
  if (spread > (out.coverage<.5?40:65)) return { status: 'retry', reason: 'unstable_sa', coverage: round(out.coverage, 3) };
  return { status: 'measured', saHz: round(saHz, 2), coverage: round(out.coverage, 3), spreadCents: round(spread) };
}
export function assessHeldPitch(w: CaptureWindow, targetHz: number, toleranceCents = 25): PitchAssessment | Retry {
  if (!isValidHz(targetHz) || !Number.isFinite(toleranceCents) || toleranceCents < 10 || toleranceCents > 100) return { status: 'retry', reason: 'invalid_input' };
  const out = weightedFrames(w);
  if ('status' in out) return out;
  // Deliberately do not fold octaves; singing the wrong octave is a real miss.
  const errors = out.frames.map(f => ({ value: centsBetween(f.value, targetHz), weight: f.weight }));
  const absolute = errors.map(f => ({ value: Math.abs(f.value), weight: f.weight }));
  const signed = quantile(errors, 0.5);
  const abs = quantile(absolute, 0.5);
  const toleranceWeight = absolute.filter(f => f.value <= toleranceCents).reduce((a,b) => a+b.weight, 0);
  const ratio = toleranceWeight / absolute.reduce((a,b) => a+b.weight, 0);
  const correction = ratio >= 0.75 ? 'on_target' : signed < -toleranceCents ? 'raise' : signed > toleranceCents ? 'lower' : 'steady';
  return { status: 'measured', coverage: round(out.coverage,3), medianSignedCents: round(signed), medianAbsoluteCents: round(abs), withinTolerance: round(ratio,3), toleranceCents, correction };
}
export function assessTapTempo(timestampsMs: readonly number[], targetBpm: number): RhythmAssessment | Retry {
  if (!Number.isFinite(targetBpm) || targetBpm < 40 || targetBpm > 180 || timestampsMs.length > 100 || timestampsMs.some(t => !Number.isFinite(t))) return {status:'retry',reason:'invalid_input'};
  if (timestampsMs.length < 6) return {status:'retry',reason:'insufficient_signal'};
  const intervals = timestampsMs.slice(1).map((t,i) => t - timestampsMs[i]);
  if (intervals.some(i => i < 100 || i > 4000)) return {status:'retry',reason:'invalid_input'};
  const target = 60000/targetBpm;
  const tolerance = target * 0.12;
  const medianInterval = quantile(intervals.map(value=>({value,weight:1})),0.5);
  const errors = intervals.map(i=>Math.abs(i-target));
  const ratio = errors.filter(i=>i<=tolerance).length/errors.length;
  const correction = ratio >= 0.75 ? 'on_target' : medianInterval > target+tolerance ? 'faster' : medianInterval < target-tolerance ? 'slower' : 'steadier';
  return {status:'measured',intervals:intervals.length,estimatedBpm:round(60000/medianInterval),medianAbsoluteErrorMs:round(quantile(errors.map(value=>({value,weight:1})),0.5)),withinTolerance:round(ratio,3),toleranceMs:round(tolerance),correction};
}

const SWARS:Record<number,string>={0:'Sa',2:'Re',4:'Ga',5:'Ma',7:'Pa',9:'Dha',11:'Ni',12:"Sa'"};
export const noteName=(degree:number)=>SWARS[degree]??'Swar';
export const noteFrequency=(saHz:number,degree:number)=>saHz*2**(degree/12);
export function assessPattern(w:CaptureWindow,saHz:number,degrees:readonly number[],slotMs:number,toleranceCents=50):PatternReport {
 const invalid=():PatternReport=>({summary:{status:'retry',reason:'invalid_input'},notes:[]});
 if(!isValidHz(saHz)||!Number.isFinite(slotMs)||slotMs<1800||degrees.length<2||degrees.length>12||w.endMs-w.startMs!==degrees.length*slotMs||degrees.some(degree=>!(degree in SWARS)||!isValidHz(noteFrequency(saHz,degree))))return invalid();
 const notes=degrees.map((degree,i)=>{
  // Allow the singer time to move to the next swar before scoring.
  const startMs=w.startMs+i*slotMs+250,endMs=w.startMs+(i+1)*slotMs;
  const observations=w.observations.filter(o=>o.timestampMs>=startMs&&o.timestampMs<endMs);
  return {degree,result:assessHeldPitch({startMs,endMs,observations},noteFrequency(saHz,degree),toleranceCents)};
 });
 const measured=notes.filter((n):n is {degree:number;result:PitchAssessment}=>n.result.status==='measured');
 const coverage=round(notes.reduce((sum,n)=>sum+(n.result.coverage??0),0)/notes.length,3);
 if(measured.length<Math.ceil(notes.length*.6))return {summary:{status:'retry',reason:'insufficient_signal',coverage},notes};
 const matched=measured.filter(n=>n.result.withinTolerance>=.75).length;
 const signed=quantile(measured.map(n=>({value:n.result.medianSignedCents,weight:1})),.5);
 const median=quantile(measured.map(n=>({value:n.result.medianAbsoluteCents,weight:1})),.5);
 const weakest=[...notes].sort((a,b)=>(a.result.status==='retry'?-1:a.result.withinTolerance)-(b.result.status==='retry'?-1:b.result.withinTolerance))[0];
 const ratio=matched/notes.length;
 return {notes,summary:{status:'measured',coverage,medianSignedCents:round(signed),medianAbsoluteCents:round(median),withinTolerance:round(ratio,3),toleranceCents,correction:ratio>=.75?'on_target':'steady',notesMatched:matched,notesTotal:notes.length,weakestNote:matched===notes.length?'':noteName(weakest.degree),weakestDirection:matched===notes.length?'none':weakest.result.status==='retry'?'retry':weakest.result.correction==='on_target'?'steady':weakest.result.correction}};
}
