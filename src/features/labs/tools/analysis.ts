import {describePitch, pitchName} from './music.ts';

export type PitchFrame = {time: number; hz: number | null; cents: number | null};
const pc = (midi: number) => ((midi % 12) + 12) % 12;

function midiOf(hz: number) {
  return Math.round(69 + 12 * Math.log2(hz / 440));
}

/** Distribution of measured, monophonic fundamentals, not FFT harmonics. */
export function pitchDistribution(frames: readonly PitchFrame[]) {
  const counts = Array<number>(12).fill(0);
  let total = 0;
  let previous = -1, run = 0, lastTime = -Infinity;
  const flush = () => {
    if (previous >= 0 && run >= 3) {counts[previous] += run; total += run;}
  };
  for (const frame of frames) {
    const note = frame.hz === null || !Number.isFinite(frame.hz) || frame.hz <= 0 ? -1 : pc(midiOf(frame.hz));
    if (note !== previous || frame.time-lastTime > 220) {flush(); run = 0;}
    previous = note;
    if (note >= 0) run++;
    lastTime = frame.time;
  }
  flush();
  return {counts, total, distinct: counts.filter(count => count >= 3).length};
}

const profiles = [
  {name: 'Bilawal / Shankarabharanam', notes: [0, 2, 4, 5, 7, 9, 11]},
  {name: 'Yaman / Kalyani', notes: [0, 2, 4, 6, 7, 9, 11]},
  {name: 'Bhupali / Mohanam', notes: [0, 2, 4, 7, 9]},
  {name: 'Bhairav', notes: [0, 1, 4, 5, 7, 8, 11]},
  {name: 'Kafi / Kharaharapriya', notes: [0, 2, 3, 5, 7, 9, 10]},
  {name: 'Hamsadhwani', notes: [0, 2, 4, 7, 11]},
] as const;

const scales = [
  {name:'major', notes:[0, 2, 4, 5, 7, 9, 11]},
  {name:'natural minor', notes:[0, 2, 3, 5, 7, 8, 10]},
] as const;

function matches(counts: readonly number[], tonic: number, notes: readonly number[]) {
  const allowed = notes.map(note => pc(tonic + note));
  const reliable = counts.map(count => count >= 3 ? count : 0);
  const total = reliable.reduce((sum, value) => sum + value, 0);
  const covered = allowed.filter(note => reliable[note] > 0).length;
  const inside = allowed.reduce((sum, note) => sum + reliable[note], 0);
  return {coverage: covered / notes.length, fit: total ? inside / total : 0};
}

export function scaleCandidates(frames: readonly PitchFrame[], tonic: number) {
  const distribution = pitchDistribution(frames);
  if (distribution.distinct < 5 || distribution.total < 28) return {western: [], indian: []};
  // Keep all strong fits. Relative major and minor share a pitch collection.
  const western = Array.from({length: 12}, (_, root) => scales.map(scale => ({
    name: pitchName(root + 60).slice(0, -1) + ' ' + scale.name,
    ...matches(distribution.counts, root, scale.notes)
  }))).flat();
  const indian = profiles.map(profile => ({name: profile.name, ...matches(distribution.counts, tonic, profile.notes)}));
  const strongest = <T extends {fit: number; coverage: number}>(candidates: T[]) =>
    candidates.filter(candidate => candidate.fit >= .94 && candidate.coverage >= .7)
      .sort((a, b) => b.fit - a.fit || b.coverage - a.coverage).slice(0, 4);
  return {western: strongest(western), indian: strongest(indian)};
}

export function recentNotes(frames: readonly PitchFrame[], tonic: number) {
  const notes: {name: string; swar: string; hz: number; time: number; duration: number; count: number}[] = [];
  let current: typeof notes[number] | null = null;
  let lastTime = -Infinity;
  for (const frame of frames) {
    const note = frame.hz === null ? null : describePitch(frame.hz, tonic);
    if (!note || frame.time - lastTime > 220 || current?.name !== note.name) {
      if (current && current.count >= 3) notes.push(current);
      current = note ? {...note, time: frame.time, duration: 0, count: 1} : null;
    } else if (current) {
      current.hz = (current.hz * current.count + note.hz) / (current.count + 1);
      current.count++;
      current.duration = frame.time - current.time;
    }
    lastTime = frame.time;
  }
  if (current && current.count >= 3) notes.push(current);
  return notes.slice(-12).reverse();
}
