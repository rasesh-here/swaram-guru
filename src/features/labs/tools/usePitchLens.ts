import {useEffect, useRef, useState} from 'react';
import {estimatePitch, MIN_PITCH_RMS, type PitchEstimate} from '../../guru/core/pitch-estimator';
import {describePitch} from './music';
import {measureSignal, steadyPitch} from './lens-signal';
import type {PitchFrame} from './analysis';

export type LensSource = 'mic' | 'system';
export type DetectionMode = 'accurate' | 'live';
type Capture = {stream: MediaStream; context: AudioContext; interval: ReturnType<typeof setInterval>; input: MediaStreamAudioSourceNode; analyser: AnalyserNode; silent: GainNode};
type InputState = 'idle' | 'measuring' | 'quiet' | 'muted' | 'paused' | 'clipping';
const emptySignal = measureSignal(new Float32Array(0));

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
  const [signal, setSignal] = useState(emptySignal);
  const [inputState, setInputState] = useState<InputState>('idle');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState('');
  const [actualInput, setActualInput] = useState('');
  const hasSystemCapture = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';

  function release() {
    request.current++;
    pending.current = false;
    const current = capture.current;
    capture.current = null;
    if (current) {
      clearInterval(current.interval);
      current.input.disconnect(); current.analyser.disconnect(); current.silent.disconnect();
      current.stream.getTracks().forEach(track => track.stop());
      void current.context.close().catch(() => {});
    }
  }

  function stop() {
    release();
    setState('idle');
    setPitch(null);
    setSignal(emptySignal);
    setInputState('idle');
    setActualInput('');
  }

  async function refreshDevices() {
    try {
      const list = await navigator.mediaDevices?.enumerateDevices();
      if (list) setDevices(list.filter(item => item.kind === 'audioinput' && item.deviceId && item.deviceId !== 'default' && item.deviceId !== 'communications'));
    } catch { /* device names may be withheld until permission is granted */ }
  }

  useEffect(() => {
    void refreshDevices();
    navigator.mediaDevices?.addEventListener('devicechange', refreshDevices);
    return () => {
      release();
      navigator.mediaDevices?.removeEventListener('devicechange', refreshDevices);
    };
  }, []);

  function chooseSource(value: LensSource) {
    if (value !== source) {
      stop();
      setSource(value);
      setError('');
      setFrames([]);
    }
  }

  function chooseDevice(value: string) {
    if (value !== device) {
      stop();
      setDevice(value);
      setError('');
      setFrames([]);
    }
  }

  function changeMode(value: DetectionMode) {
    setMode(value);
    if (value !== mode) {
      activeMode.current = value;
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
        stream = await media.getUserMedia({audio: {...(device ? {deviceId: {exact: device}} : {}), channelCount: {ideal: 1}, echoCancellation: false, noiseSuppression: false, autoGainControl: false}, video: false});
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
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack || audioTrack.readyState !== 'live') throw new Error('No active audio input. Choose another input and retry.');
      const analyser = context.createAnalyser();
      analyser.fftSize = 8192;
      const input = context.createMediaStreamSource(new MediaStream([audioTrack]));
      const silent = context.createGain();
      silent.gain.value = 0;
      input.connect(analyser); analyser.connect(silent); silent.connect(context.destination);
      const settings = audioTrack.getSettings();
      const inputName = audioTrack.label || (source === 'mic' ? 'Microphone' : 'Shared audio');
      setActualInput(inputName + ' (' + Math.round(context.sampleRate/100)/10 + ' kHz)');
      if (source === 'mic') void refreshDevices();
      if (source === 'mic' && (settings.echoCancellation || settings.noiseSuppression || settings.autoGainControl)) setError('Your device is applying audio processing. A built-in or wired microphone may detect sustained notes better.');
      const full = new Float32Array(8192);
      const short = full.subarray(4096);
      const sampleRate = context.sampleRate;
      const smooth: PitchEstimate[] = [];
      let previousMode = activeMode.current;
      let last = -Infinity;
      let lastAudioTime = -Infinity;
      let resumeRequested = false;
      const update = () => {
        if (request.current !== token) return;
        if (audioTrack.readyState !== 'live') {
          stop(); setError('Audio capture ended. Select Start listening to resume.'); return;
        }
        const now = performance.now();
        const selectedMode = activeMode.current;
        if (selectedMode !== previousMode || now-last > 220) smooth.length = 0;
        previousMode = selectedMode;
        last = now;
        let measured: PitchEstimate | null = null;
        let nextSignal = emptySignal;
        let quality: InputState = 'measuring';
        if (audioTrack.muted || !audioTrack.enabled) quality = 'muted';
        else if (context!.state !== 'running' || context!.currentTime <= lastAudioTime) {
          quality = 'paused';
          if (context!.state === 'suspended' && !resumeRequested) {
            resumeRequested = true;
            void context!.resume().catch(() => {});
          }
        } else {
          resumeRequested = false;
          lastAudioTime = context!.currentTime;
          analyser.getFloatTimeDomainData(full);
          const samples = selectedMode === 'accurate' ? full : short;
          nextSignal = measureSignal(samples);
          quality = nextSignal.clipping ? 'clipping' : nextSignal.rms < MIN_PITCH_RMS ? 'quiet' : 'measuring';
          if (quality === 'measuring') measured = estimatePitch(samples, sampleRate);
        }
        measured = selectedMode === 'accurate' ? steadyPitch(smooth, measured) : measured;
        setSignal(nextSignal);
        setInputState(quality);
        setPitch(measured);
        setFrames(previous => [...previous.filter(frame => frame.time > now - 30000), {time: now, hz: measured?.hz ?? null, cents: measured ? describePitch(measured.hz, 60)?.cents ?? null : null}]);
      };
      const interval = setInterval(update, 90);
      capture.current = {stream, context, interval, input, analyser, silent};
      stream.getTracks().forEach(track => track.addEventListener('ended', () => {
        if (request.current === token) {
          stop();
          setError('Audio capture ended. Select Start listening to resume.');
        }
      }));
      audioTrack.addEventListener('mute', update);
      pending.current = false;
      setState('live');
    } catch (cause) {
      stream?.getTracks().forEach(track => track.stop());
      if (context && context.state !== 'closed') void context.close().catch(() => {});
      if (request.current !== token) return;
      pending.current = false;
      setState('idle');
      setActualInput('');
      setError(cause instanceof Error && cause.name === 'Error' ? cause.message : source === 'mic' ? 'Microphone access is unavailable. Allow it in your browser and try again.' : 'Audio sharing was not started. Select a tab with its audio included and try again.');
    }
  }
  return {state, pitch, frames, error, source, chooseSource, mode, changeMode, signal, inputState, devices, device, chooseDevice, actualInput, hasSystemCapture, start, stop, clear: () => setFrames([])};
}
