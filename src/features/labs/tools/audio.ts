import {useEffect, useRef, useState} from 'react';

type Pulse = (context: AudioContext, time: number, index: number, output: GainNode) => number;
export {playTone} from './synthesis';

export function useAudioSession(volume = 1) {
  const context = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);
  const level = useRef(volume);
  level.current = volume;
  const generation = useRef(0);
  const [error, setError] = useState('');

  function close() {
    generation.current += 1;
    const current = context.current;
    context.current = null;
    output.current?.disconnect();
    output.current = null;
    if (current && current.state !== 'closed') void current.close().catch(() => {});
  }

  useEffect(() => close, []);
  useEffect(() => {
    if (context.current && output.current) {
      const now = context.current.currentTime;
      output.current.gain.cancelScheduledValues(now);
      output.current.gain.setTargetAtTime(volume,now,.012);
    }
  }, [volume]);

  async function open() {
    const request = generation.current;
    setError('');
    try {
      const current = context.current ?? new AudioContext();
      context.current = current;
      if (!output.current) {
        const master = current.createGain();
        master.gain.value = level.current;
        const limiter=current.createDynamicsCompressor();
        limiter.threshold.value=-12;
        limiter.knee.value=10;
        limiter.ratio.value=7;
        limiter.attack.value=.003;
        limiter.release.value=.09;
        master.connect(limiter).connect(current.destination);
        output.current=master;
      }
      if (current.state !== 'running') await current.resume();
      if (generation.current !== request || context.current !== current || current.state !== 'running') return null;
      return {context:current,output:output.current!};
    } catch {
      close();
      setError('Sound could not start. Check your browser audio settings and try again.');
      return null;
    }
  }
  return {open, close, error};
}

// Schedule against the sample clock, not the visual timer.
export function usePulseLoop(pulse: Pulse, stopSignal: number, volume: number, tuningKey?: string) {
  const audio = useAudioSession(volume);
  const action = useRef(pulse);
  action.current = pulse;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const run = useRef(0);
  const pendingStart = useRef(false);
  const tuning = useRef(tuningKey);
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
  useEffect(() => {
    if (tuning.current === tuningKey) return;
    tuning.current = tuningKey;
    // Retuning clears the old resonating strings before starting the new tonic.
    if (timer.current !== null || pendingStart.current) {
      stop();
      void start();
    }
  }, [tuningKey]);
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
    const session = await audio.open();
    if (run.current !== request) return;
    pendingStart.current = false;
    setStarting(false);
    if (!session) return;
    const {context,output}=session;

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
        const duration = action.current(context, next, index, output);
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
