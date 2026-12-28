const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const SWARS = ['Sa', 'Komal Re', 'Re', 'Komal Ga', 'Ga', 'Ma', 'Tivra Ma', 'Pa', 'Komal Dha', 'Dha', 'Komal Ni', 'Ni'] as const;
const modulo = (n: number) => ((n % 12) + 12) % 12;

export function midiHz(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function pitchName(midi: number) {
  return NOTES[modulo(midi)] + (Math.floor(midi / 12) - 1);
}

export function describePitch(hz: number, tonic: number) {
  if (!Number.isFinite(hz) || hz <= 0) return null;
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return {
    name: pitchName(midi),
    swar: SWARS[modulo(midi - tonic)],
    cents: Math.round(1200 * Math.log2(hz / midiHz(midi))),
    hz,
  };
}

export function tapBpm(taps: readonly number[]) {
  if (taps.length < 2) return null;
  const intervals = taps.slice(1).map((time, i) => time - taps[i]);
  if (intervals.some(value => !Number.isFinite(value) || value < 200 || value > 2000)) return null;
  intervals.sort((a, b) => a - b);
  const midpoint = Math.floor(intervals.length / 2);
  const median = intervals.length % 2 ? intervals[midpoint] : (intervals[midpoint - 1] + intervals[midpoint]) / 2;
  return Math.max(30, Math.min(300, Math.round(60000 / median)));
}
