export type ToneKind = 'click' | 'drone' | 'piano' | 'woodblock' | 'bell';
type Partial = {ratio: number; weight: number; attack: number; hold: number; decay: number; type?: OscillatorType};

// Modal envelopes approximate individual instrument tones; no external samples,
// recordings or music are used. The reference fundamental stays exactly tuned.
const partials: Record<ToneKind, readonly Partial[]> = {
  drone: [
    {ratio:1, weight:1, attack:.025, hold:.78, decay:1},
    {ratio:2, weight:.66, attack:.014, hold:.68, decay:1},
    {ratio:3, weight:.33, attack:.03, hold:.75, decay:.95},
    {ratio:4, weight:.21, attack:.055, hold:.60, decay:.85},
    {ratio:5, weight:.13, attack:.075, hold:.48, decay:.75},
    {ratio:6, weight:.09, attack:.08, hold:.40, decay:.62},
    {ratio:7, weight:.065, attack:.008, hold:.20, decay:.48},
    {ratio:8, weight:.045, attack:.005, hold:.19, decay:.40},
    {ratio:9, weight:.032, attack:.005, hold:.18, decay:.32},
    {ratio:10, weight:.025, attack:.003, hold:.13, decay:.22},
    {ratio:3.005, weight:.055, attack:.055, hold:.52, decay:.85},
  ],
  piano: [
    {ratio:1, weight:1, attack:.004, hold:.66, decay:1},
    {ratio:2.001, weight:.45, attack:.003, hold:.30, decay:.8},
    {ratio:3.004, weight:.26, attack:.002, hold:.20, decay:.65},
    {ratio:4.009, weight:.12, attack:.002, hold:.15, decay:.42},
    {ratio:5.017, weight:.07, attack:.0015, hold:.10, decay:.27},
    {ratio:6.03, weight:.045, attack:.0015, hold:.08, decay:.19},
    {ratio:8.07, weight:.025, attack:.001, hold:.05, decay:.11},
  ],
  woodblock: [
    {ratio:1, weight:1, attack:.0015, hold:.22, decay:1},
    {ratio:1.52, weight:.37, attack:.001, hold:.16, decay:.65},
    {ratio:2.19, weight:.18, attack:.001, hold:.09, decay:.35},
  ],
  bell: [
    {ratio:1, weight:1, attack:.002, hold:.45, decay:1},
    {ratio:2.01, weight:.35, attack:.001, hold:.24, decay:.8},
    {ratio:2.76, weight:.24, attack:.001, hold:.17, decay:.6},
    {ratio:4.07, weight:.11, attack:.001, hold:.12, decay:.36},
  ],
  click: [{ratio:1, weight:1, attack:.001, hold:.1, decay:1, type:'triangle'}],
};

export function tonePartials(kind: ToneKind, hz: number, sampleRate: number) {
  if (!Number.isFinite(hz) || hz <= 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) return [];
  return partials[kind].filter(partial => hz * partial.ratio < sampleRate * .45);
}

export function playTone(context: BaseAudioContext, at: number, hz: number, volume: number, duration: number, kind: ToneKind, output: AudioNode = context.destination) {
  if (!Number.isFinite(volume) || volume <= 0 || !Number.isFinite(duration) || duration <= 0) return;
  const modes = tonePartials(kind,hz,context.sampleRate);
  if (!modes.length) return;
  const max = Math.min(.14,volume);
  // Keep the sum of individual modal amplitudes bounded in dense passages.
  const normalization = Math.max(1,modes.reduce((sum,mode)=>sum+mode.weight,0) / 1.65);
  modes.forEach(mode=>{
    const oscillator=context.createOscillator();
    const gain=context.createGain();
    const amplitude=max*mode.weight/normalization;
    const end=at+duration*mode.decay;
    const attack=at+Math.min(mode.attack,(end-at)*.2);
    const body=attack+(end-attack)*.17;
    oscillator.type=mode.type??'sine';
    oscillator.frequency.value=hz*mode.ratio;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(amplitude,attack);
    gain.gain.exponentialRampToValueAtTime(amplitude*mode.hold,body);
    gain.gain.exponentialRampToValueAtTime(Math.min(.000002,amplitude*.0001),end);
    gain.gain.linearRampToValueAtTime(0,end+.012);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(end+.015);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  });
}
