import {useEffect, useRef, useState} from 'react';
import {estimatePitch, type PitchEstimate} from '../../guru/core/pitch-estimator';
import {describePitch} from './music';
import type {PitchFrame} from './analysis';

export type LensSource = 'mic' | 'system';
export type DetectionMode = 'accurate' | 'live';
type Capture = {stream: MediaStream; context: AudioContext; interval: ReturnType<typeof setInterval>};

export function usePitchLens() {
  const capture = useRef<Capture | null>(null);
  const request = useRef(0);
  const pending = useRef(false);
  const [state, setState] = useState<'idle' | 'starting' | 'live'>('idle');
  const [pitch, setPitch] = useState<PitchEstimate | null>(null);
  const [frames, setFrames] = useState<PitchFrame[]>([]);
  const [error, setError] = useState('');
  const [source, setSource] = useState<LensSource>('mic');
  const [mode, setMode] = useState<DetectionMode>('accurate');
  const activeMode = useRef<DetectionMode>(mode);
  activeMode.current = mode;
  const [level, setLevel] = useState(0);
  const hasSystemCapture = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';

  function release() {
    request.current++;
    pending.current = false;
    const current = capture.current;
    capture.current = null;
    if (current) {
      clearInterval(current.interval);
      current.stream.getTracks().forEach(track => track.stop());
      void current.context.close().catch(() => {});
    }
  }

  function stop() {
    release();
    setState('idle');
    setPitch(null);
    setLevel(0);
  }

  useEffect(() => release, []);

  function chooseSource(value: LensSource) {
    if (value !== source) {
      stop();
      setSource(value);
      setError('');
      setFrames([]);
    }
  }

  function changeMode(value: DetectionMode) {
    setMode(value);
    if (value !== mode) {
      setPitch(null);
      setFrames([]);
    }
  }

  async function start() {
    if (pending.current || capture.current) return;
    const token = ++request.current;
    pending.current = true;
    setState('starting');
    setError('');
    setFrames([]);
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    try {
      const media = navigator.mediaDevices;
      if (source === 'system') {
        if (!media?.getDisplayMedia) throw new Error('System audio is not supported in this browser.');
        stream = await media.getDisplayMedia({audio: true, video: true});
        if (!stream.getAudioTracks().length) throw new Error('No shared audio. Select a tab or screen with Share audio enabled.');
      } else {
        if (!media?.getUserMedia) throw new Error('Microphone is not available in this browser.');
        stream = await media.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}, video: false});
      }
      if (request.current !== token) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      context = new AudioContext();
      await context.resume();
      if (request.current !== token) {
        stream.getTracks().forEach(track => track.stop());
        await context.close().catch(() => {});
        return;
      }
      const analyser = context.createAnalyser();
      analyser.fftSize = 8192;
      const audio = new MediaStream(stream.getAudioTracks());
      context.createMediaStreamSource(audio).connect(analyser);
      const full = new Float32Array(8192);
      const short = full.subarray(4096);
      const sampleRate = context.sampleRate;
      const interval = setInterval(() => {
        if (request.current !== token) return;
        analyser.getFloatTimeDomainData(full);
        const sound = activeMode.current === 'accurate' ? full : short;
        const measured = estimatePitch(sound, sampleRate);
        let energy = 0;
        for (let i = 0; i < sound.length; i += 8) energy += sound[i] * sound[i];
        setLevel(Math.min(1, 3 * Math.sqrt(energy / Math.ceil(sound.length / 8))));
        setPitch(measured);
        const now = performance.now();
        setFrames(previous => [...previous.filter(frame => frame.time > now - 30000), {time: now, hz: measured?.hz ?? null, cents: measured ? describePitch(measured.hz, 60)?.cents ?? null : null}]);
      }, 90);
      capture.current = {stream, context, interval};
      stream.getTracks().forEach(track => track.addEventListener('ended', () => {
        if (request.current === token) {
          stop();
          setError('Audio capture ended. Select Start listening to resume.');
        }
      }));
      pending.current = false;
      setState('live');
    } catch (cause) {
      stream?.getTracks().forEach(track => track.stop());
      if (context && context.state !== 'closed') void context.close().catch(() => {});
      if (request.current !== token) return;
      pending.current = false;
      setState('idle');
      setError(cause instanceof Error && cause.name === 'Error' ? cause.message : source === 'mic' ? 'Microphone access is unavailable. Allow it in your browser and try again.' : 'Audio sharing was not started. Select a tab with its audio included and try again.');
    }
  }
  return {state, pitch, frames, error, source, chooseSource, mode, changeMode, level, hasSystemCapture, start, stop, clear: () => setFrames([])};
}
