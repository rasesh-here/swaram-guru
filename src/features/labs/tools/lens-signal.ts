import type {PitchEstimate} from '../../guru/core/pitch-estimator.ts';

/** AC signal strength in dBFS, including near-silent input. */
export function measureSignal(samples: Float32Array) {
  let sum = 0, energy = 0, peak = 0;
  for (const value of samples) {
    if (!Number.isFinite(value)) return {rms:0, dbfs:null, level:0, clipping:false};
    sum += value; energy += value * value; peak = Math.max(peak, Math.abs(value));
  }
  const mean = samples.length ? sum / samples.length : 0;
  const rms = Math.sqrt(Math.max(0, samples.length ? energy / samples.length - mean * mean : 0));
  const dbfs = rms > 0 ? 20 * Math.log10(rms) : null;
  return {rms, dbfs, level: dbfs === null ? 0 : Math.max(0, Math.min(1, (dbfs + 80) / 80)), clipping: peak >= .985};
}

/** Median of nearby measured pitches only; silence or a new note resets it. */
export function steadyPitch(history: PitchEstimate[], measured: PitchEstimate | null): PitchEstimate | null {
  if (!measured) {history.length = 0; return null;}
  if (history.some(frame => Math.abs(1200 * Math.log2(frame.hz / measured.hz)) > 35)) history.length = 0;
  history.push(measured);
  if (history.length > 3) history.shift();
  if (history.length < 3) return measured;
  return {hz: history.map(frame => frame.hz).sort((a,b) => a-b)[1], confidence: measured.confidence};
}
