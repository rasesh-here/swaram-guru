import {useEffect, useRef, useState} from 'react';
import {midiHz, pitchName} from './music';
import {playTone, useAudioSession} from './audio';

const WHITES = [0, 2, 4, 5, 7, 9, 11, 12];
const BLACKS = [{degree: 1, after: 0}, {degree: 3, after: 1}, {degree: 6, after: 3}, {degree: 8, after: 4}, {degree: 10, after: 5}];
const KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k'];

export function PianoRack({stopSignal}: {stopSignal: number}) {
  const [octave, setOctave] = useState(4);
  const [volume, setVolume] = useState(.65);
  const [active, setActive] = useState<number[]>([]);
  const [recent, setRecent] = useState<number | null>(null);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const audio = useAudioSession();
  const root = useRef<HTMLElement>(null);
  const base = (octave + 1) * 12;
  const play = useRef<(degree: number) => void>(() => {});

  async function strike(degree: number) {
    const midi = base + degree;
    const context = await audio.open();
    if (!context) return;
    playTone(context, context.currentTime + .01, midiHz(midi), volume * .09, .75, 'piano');
    setRecent(midi);
    setActive(previous => [...previous.filter(value => value !== midi), midi]);
    const prior = timers.current.get(midi);
    if (prior) clearTimeout(prior);
    timers.current.set(midi, setTimeout(() => {
      timers.current.delete(midi);
      setActive(previous => previous.filter(value => value !== midi));
    }, 170));
  }
  play.current = degree => void strike(degree);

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
      // Only listen while the keyboard instrument has focus. Never steal typing.
      if (!root.current?.contains(document.activeElement) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
      const degree = KEYS.indexOf(event.key.toLowerCase());
      if (degree < 0) return;
      event.preventDefault();
      play.current(degree);
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
      clear();
    };
  }, []);

  return <section className="labs-tool-card labs-piano-rack" aria-label="Reference piano" ref={root} tabIndex={0}>
    <div className="labs-rack-head">
      <div><span className="labs-rack-kicker">03 / Notes</span><h2>Reference piano</h2><p>Play individual reference notes with your mouse, touch or keyboard.</p></div>
      <div className="labs-octave-control" aria-label="Piano octave">{[3, 4, 5].map(value => <button type="button" key={value} aria-pressed={octave === value} onClick={() => setOctave(value)}>C{value}</button>)}</div>
    </div>
    <div className="labs-piano-board">
      <div className="labs-piano-top"><span>Equal-tempered reference</span><strong>{recent === null ? 'Choose a note' : pitchName(recent) + ' / ' + midiHz(recent).toFixed(1) + ' Hz'}</strong></div>
      <div className="labs-keyboard" aria-label={'Piano keys, octave ' + octave}>
        <div className="labs-white-keys">
          {WHITES.map(degree => <button type="button" key={degree} className="labs-white-key" aria-label={'Play note ' + pitchName(base + degree)} data-active={active.includes(base + degree)} onClick={() => void strike(degree)}>
            <span>{pitchName(base + degree)}</span><small>{KEYS[degree].toUpperCase()}</small>
          </button>)}
        </div>
        {BLACKS.map(({degree, after}) => <button type="button" key={degree} className="labs-black-key" aria-label={'Play note ' + pitchName(base + degree)} data-active={active.includes(base + degree)} onClick={() => void strike(degree)} style={{left: ((after + 1) * 12.5) + '%'}}>
          <span>{pitchName(base + degree)}</span><small>{KEYS[degree].toUpperCase()}</small>
        </button>)}
      </div>
    </div>
    <div className="labs-piano-foot">
      <p className="labs-tool-note">Focus the piano to use the letter keys shown on each note. Switch between three octaves for a comfortable pitch.</p>
      <label className="labs-control labs-range"><span>Volume <strong>{Math.round(volume * 100)}%</strong></span><input type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(Number(event.target.value))}/></label>
    </div>
    {audio.error && <p className="labs-error" role="alert">{audio.error}</p>}
  </section>;
}
