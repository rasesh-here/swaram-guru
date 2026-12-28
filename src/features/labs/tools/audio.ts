import {useEffect, useRef, useState} from 'react';

type Pulse = (context: AudioContext, time: number, index: number) => number;

export function useAudioSession() {
  const context = useRef<AudioContext | null>(null);
  const generation = useRef(0);
  const [error, setError] = useState('');

  function close() {
    generation.current += 1;
    const current = context.current;
    context.current = null;
    if (current && current.state !== 'closed') void current.close().catch(() => {});
  }

  useEffect(() => close, []);

  async function open() {
    const request = generation.current;
    setError('');
    try {
      const current = context.current ?? new AudioContext();
      context.current = current;
      if (current.state !== 'running') await current.resume();
      if (generation.current !== request || context.current !== current || current.state !== 'running') return null;
      return current;
    } catch {
      close();
      setError('Sound could not start. Check your browser audio settings and try again.');
      return null;
    }
  }
  return {open, close, error};
}

export function playTone(context: AudioContext, at: number, hz: number, volume: number, duration: number, kind: 'click' | 'drone' | 'piano' | 'woodblock' | 'bell') {
  if (!Number.isFinite(hz) || hz <= 0 || volume <= 0) return;
  const harmonics = kind === 'drone' ? [1, .38, .19, .095, .04] : kind === 'piano' ? [1, .28, .12] : kind === 'bell' ? [1,.32,.16] : [1];
  harmonics.forEach((weight, i) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const amplitude = Math.max(0.0001, Math.min(.12, volume) * weight);
    oscillator.type = kind === 'woodblock' ? 'triangle' : kind === 'click' ? 'square' : 'sine';
    oscillator.frequency.value = hz * (i + 1);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.linearRampToValueAtTime(amplitude, at + Math.min(.012,duration * .2));
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + .02);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  });
}

// Schedule against the sample clock, not the visual timer.
export function usePulseLoop(pulse: Pulse, stopSignal: number) {
  const audio = useAudioSession();
  const action = useRef(pulse);
  action.current = pulse;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const run = useRef(0);
  const pendingStart = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [beat, setBeat] = useState(-1);

  function stop() {
    run.current += 1;
    pendingStart.current = false;
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    audio.close();
    setPlaying(false);
    setStarting(false);
    setBeat(-1);
  }

  useEffect(() => stop(), [stopSignal]);
  useEffect(() => () => {
    run.current += 1;
    pendingStart.current = false;
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    audio.close();
  }, []);

  async function start() {
    if (timer.current !== null || pendingStart.current) return;
    pendingStart.current = true;
    const request = ++run.current;
    setStarting(true);
    const context = await audio.open();
    if (run.current !== request) return;
    pendingStart.current = false;
    setStarting(false);
    if (!context) return;

    setPlaying(true);
    let next = context.currentTime + .05;
    let index = 0;
    let pending: {time: number; beat: number}[] = [];
    let lastBeat = -1;
    const tick = () => {
      if (context.state !== 'running') return;
      const now = context.currentTime;
      if (next < now - .1) next = now + .02;
      while (next < now + .14) {
        const duration = action.current(context, next, index);
        pending.push({time: next, beat: index});
        next += Math.max(.1, duration);
        index += 1;
      }
      for (const entry of pending) if (entry.time <= now) lastBeat = entry.beat;
      pending = pending.filter(entry => entry.time > now);
      if (lastBeat >= 0) setBeat(lastBeat);
    };
    tick();
    timer.current = setInterval(tick, 25);
  }
  return {playing, starting, beat, error: audio.error, start, stop};
}
