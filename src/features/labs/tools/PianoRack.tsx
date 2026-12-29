import {useEffect, useRef, useState} from 'react';
import {midiHz, pitchName} from './music';
import {playTone, useAudioSession} from './audio';

const WHITES = [0, 2, 4, 5, 7, 9, 11];
const BLACKS = [{degree: 1, after: 0}, {degree: 3, after: 1}, {degree: 6, after: 3}, {degree: 8, after: 4}, {degree: 10, after: 5}];
const KEYS = ['zsxdcvgbhnjm', 'q2w3er5t6y7u', 'i9o0p[=]akl;'].join('');

export function PianoRack({stopSignal}: {stopSignal: number}) {
  const [view, setView] = useState<'all' | 3 | 4 | 5>(() => typeof window !== 'undefined' && window.matchMedia('(max-width:600px)').matches ? 4 : 'all');
  const [volume, setVolume] = useState(.65);
  const [sustain, setSustain] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [active, setActive] = useState<number[]>([]);
  const [recent, setRecent] = useState<number | null>(null);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const audio = useAudioSession(volume);
  const root = useRef<HTMLElement>(null);
  const play = useRef<(midi: number) => void>(() => {});

  async function strike(midi: number) {
    const session = await audio.open();
    if (!session) return;
    const {context,output}=session;
    playTone(context, context.currentTime + .01, midiHz(midi), .12, sustain ? 2.4 : .85, 'piano',output);
    setRecent(midi);
    setActive(previous => [...previous.filter(value => value !== midi), midi]);
    const prior = timers.current.get(midi);
    if (prior) clearTimeout(prior);
    timers.current.set(midi, setTimeout(() => {
      timers.current.delete(midi);
      setActive(previous => previous.filter(value => value !== midi));
    }, sustain ? 2400 : 850));
  }
  play.current = midi => void strike(midi);

  function clear() {
    audio.close();
    timers.current.forEach(timer => clearTimeout(timer));
    timers.current.clear();
  }

  useEffect(() => {
    clear();
    setActive([]);
  }, [stopSignal]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!root.current?.contains(document.activeElement) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
      const index = KEYS.indexOf(event.key.toLowerCase());
      if (index < 0) return;
      event.preventDefault();
      play.current(48 + index);
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
      clear();
    };
  }, []);

  const octaves = view === 'all' ? [3, 4, 5] : [view];
  const noteButton = (midi: number, black: boolean, left?: number) => <button type="button" key={midi} className={black ? 'labs-black-key' : 'labs-white-key'} aria-label={'Play note ' + pitchName(midi)} data-active={active.includes(midi)} onClick={() => void strike(midi)} style={left === undefined ? undefined : {left:left + '%'}}>
    {showLabels && <><span>{pitchName(midi)}</span><small>{KEYS[midi - 48].toUpperCase()}</small></>}
  </button>;

  return <section className="labs-tool-card labs-piano-rack" aria-label="Reference piano" ref={root} tabIndex={0}>
    <div className="labs-rack-head">
      <div><h2>Reference piano</h2><p>Play individual notes with mouse, touch or keyboard.</p></div>
      <div className="labs-octave-control" aria-label="Piano octave">{(['all',3,4,5] as const).map(value => <button type="button" key={value} aria-pressed={view === value} onClick={() => setView(value)}>{value === 'all' ? 'All' : 'C' + value}</button>)}</div>
    </div>
    <div className="labs-piano-board">
      <div className="labs-piano-top"><span>Equal-tempered reference</span><strong>{recent === null ? 'Choose a note' : pitchName(recent) + ' / ' + midiHz(recent).toFixed(1) + ' Hz'}</strong></div>
      <div className="labs-keyboard-scroll" aria-label="Piano keyboard" data-all={view === 'all'}>
        <div className="labs-keyboard" data-octaves={octaves.length}>
          <div className="labs-white-keys" style={{gridTemplateColumns:'repeat(' + octaves.length * 7 + ',minmax(0,1fr))'}}>{octaves.flatMap(octave => WHITES.map(degree => noteButton((octave + 1) * 12 + degree,false)))}</div>
          {octaves.flatMap((octave,index) => BLACKS.map(({degree,after}) => noteButton((octave + 1) * 12 + degree,true,(index * 7 + after + 1) / (octaves.length * 7) * 100)))}
        </div>
      </div>
    </div>
    <div className="labs-piano-foot">
      <div className="labs-piano-options"><label><input type="checkbox" checked={sustain} onChange={event => setSustain(event.target.checked)}/> Longer sustain</label><label><input type="checkbox" checked={showLabels} onChange={event => setShowLabels(event.target.checked)}/> Key labels</label></div>
      <label className="labs-control labs-range"><span>Volume <strong>{Math.round(volume * 100)}%</strong></span><input type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(Number(event.target.value))}/></label>
      <p className="labs-tool-note">Focus the piano to use its letter and number keys. All 36 notes are synthesized locally; use the octave view for smaller screens.</p>
    </div>
    {audio.error && <p className="labs-error" role="alert">{audio.error}</p>}
  </section>;
}
