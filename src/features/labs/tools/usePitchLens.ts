import {useEffect, useRef, useState} from 'react';
import {estimatePitch, type PitchEstimate} from '../../guru/core/pitch-estimator';
import {describePitch} from './music';

type Frame = {time: number; cents: number | null};
type Capture = {stream: MediaStream; context: AudioContext; interval: ReturnType<typeof setInterval>};

export function usePitchLens() {
  const capture = useRef<Capture | null>(null);
  const request = useRef(0);
  const [state, setState] = useState<'idle' | 'starting' | 'live'>('idle');
  const [pitch, setPitch] = useState<PitchEstimate | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [error, setError] = useState('');

  function release() {
    request.current += 1;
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
  }

  useEffect(() => release, []);

  async function start() {
    if (state !== 'idle') return;
    const token = ++request.current;
    setState('starting');
    setError('');
    setFrames([]);
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Unavailable');
      stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}, video: false});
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
      analyser.fftSize = 4096;
      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      const sound = new Float32Array(analyser.fftSize);
      const sampleRate = context.sampleRate;
      const interval = setInterval(() => {
        if (request.current !== token) return;
        analyser.getFloatTimeDomainData(sound);
        const measured = estimatePitch(sound, sampleRate);
        setPitch(measured);
        const now = performance.now();
        setFrames(previous => [...previous.filter(frame => frame.time > now - 10000), {time: now, cents: measured ? describePitch(measured.hz, 60)?.cents ?? null : null}]);
      }, 90);
      capture.current = {stream, context, interval};
      stream.getAudioTracks().forEach(track => track.addEventListener('ended', () => {
        if (request.current === token) {
          stop();
          setError('The microphone was disconnected. Start again when it is available.');
        }
      }));
      setState('live');
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (context && context.state !== 'closed') void context.close().catch(() => {});
      if (request.current !== token) return;
      setState('idle');
      setError('Microphone access is unavailable. Allow it in your browser and try again.');
    }
  }
  return {state, pitch, frames, error, start, stop, clear: () => setFrames([])};
}
