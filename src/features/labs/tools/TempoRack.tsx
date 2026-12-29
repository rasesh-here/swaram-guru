import {useEffect, useState} from 'react';
import {Play, RotateCcw, Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {playTone, usePulseLoop} from './audio';
import {tapBpm} from './music';

export function TempoRack({stopSignal,onStatus}: {stopSignal: number; onStatus?: (text: string) => void}) {
  const [bpm, setBpm] = useState(80);
  const [meter, setMeter] = useState(4);
  const [volume, setVolume] = useState(.7);
  const [sound,setSound] = useState<'click' | 'woodblock' | 'bell'>('woodblock');
  const [taps, setTaps] = useState<number[]>([]);
  const estimated = tapBpm(taps);
  const loop = usePulseLoop((context, time, beat, output) => {
    const first = beat % meter === 0;
    playTone(context, time, sound === 'bell' ? first ? 1320 : 880 : sound === 'woodblock' ? first ? 980 : 650 : first ? 1600 : 1000, (first ? .13 : .085), sound === 'bell' ? .17 : sound === 'woodblock' ? .062 : .026, sound, output);
    return 60 / bpm;
  }, stopSignal, volume);

  useEffect(() => onStatus?.(loop.playing ? bpm + ' BPM' : ''), [loop.playing, bpm, onStatus]);

  function tap() {
    const now = performance.now();
    const last = taps.at(-1);
    if (last !== undefined && now - last < 200) return;
    const next = last === undefined || now - last > 2000 ? [now] : [...taps, now].slice(-8);
    setTaps(next);
    const measured = tapBpm(next);
    if (measured !== null) setBpm(measured);
  }
  function selectBpm(value: number) {
    setBpm(Math.max(30, Math.min(300, Math.round(value))));
  }

  return <section className="labs-tool-card" aria-label="Metronome">
    <div className="labs-rack-head">
      <div><span className="labs-rack-kicker">02 / Rhythm</span><h2>Metronome &amp; tap tempo</h2><p>Keep time or measure the pace of your own taps.</p></div>
      <Button onClick={loop.playing || loop.starting ? loop.stop : () => void loop.start()}>
        {loop.playing || loop.starting ? <><Square size={14} aria-hidden="true"/>Stop</> : <><Play size={15} aria-hidden="true"/>Play beat</>}
      </Button>
    </div>
    <div className="labs-tempo-face">
      <div className="labs-tempo-display"><button type="button" aria-label="Decrease tempo" onClick={() => selectBpm(bpm - 1)}>-</button><div><strong>{bpm}</strong><span>BPM</span></div><button type="button" aria-label="Increase tempo" onClick={() => selectBpm(bpm + 1)}>+</button></div>
      <div className="labs-beats" aria-label="Beat position">
        {Array.from({length: meter}, (_, i) => <span key={i} data-active={loop.playing && loop.beat % meter === i} data-first={i === 0}>{i + 1}</span>)}
      </div>
      <label className="labs-control labs-range labs-tempo-slider"><span>Tempo <strong>{bpm} BPM</strong></span><input type="range" aria-label="Tempo in BPM" min="30" max="300" step="1" value={bpm} onChange={event => selectBpm(Number(event.target.value))}/></label>
      <div className="labs-presets">{[60, 72, 90, 108, 120, 140, 160].map(value => <button type="button" aria-pressed={value === bpm} key={value} onClick={() => selectBpm(value)}>{value}</button>)}</div>
    </div>
    <div className="labs-control-grid">
      <label className="labs-control">Beats per measure
        <select value={meter} onChange={event => setMeter(Number(event.target.value))}>{[2, 3, 4, 5, 6, 7, 8, 10, 12, 16].map(count => <option key={count} value={count}>{count} beats</option>)}</select>
      </label>
      <label className="labs-control">Click sound
        <select value={sound} onChange={event => setSound(event.target.value as typeof sound)}><option value="woodblock">Woodblock</option><option value="bell">Bell</option><option value="click">Digital click</option></select>
      </label>
      <label className="labs-control labs-range"><span>Volume <strong>{Math.round(volume * 100)}%</strong></span><input type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(Number(event.target.value))}/></label>
    </div>
    <div className="labs-tap-area">
      <div><h3>Tap your tempo</h3><p>{estimated ? 'Detected ' + estimated + ' BPM from ' + taps.length + ' taps.' : 'Tap at least twice, then continue for a more stable measurement.'}</p></div>
      <div className="labs-tap-actions"><Button variant="outline" onClick={() => setTaps([])} aria-label="Reset tap tempo"><RotateCcw size={15} aria-hidden="true"/></Button><Button onClick={tap}>Tap beat</Button></div>
    </div>
    {loop.error && <p role="alert" className="labs-error">{loop.error}</p>}
    <p className="labs-tool-note">The first beat is accented. Changing tempo or meter takes effect on upcoming beats.</p>
  </section>;
}
