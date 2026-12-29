import {useEffect, useState} from 'react';
import {Play, Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {midiHz, pitchName} from './music';
import {playTone, usePulseLoop} from './audio';

const TONICS = Array.from({length: 36}, (_, index) => 36 + index);

export function DroneRack({stopSignal,onStatus}: {stopSignal: number; onStatus?: (text: string) => void}) {
  const [tonic, setTonic] = useState(48);
  const [interval, setInterval] = useState<'Pa' | 'Ma'>('Pa');
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(.65);
  const hz = midiHz(tonic);
  const labels = [interval, 'Sa', 'Sa', 'Lower Sa'];
  const loop = usePulseLoop((context, time, index, output) => {
    const spacing = 1.05 / speed;
    const ratio = [interval === 'Pa' ? 1.5 : 4 / 3, 1, 1, .5][index % 4];
    playTone(context, time, hz * ratio, [.105,.085,.079,.12][index%4], spacing * 4.3, 'drone',output);
    return spacing;
  }, stopSignal, volume, tonic + interval);

  useEffect(() => onStatus?.(loop.playing ? pitchName(tonic) + ' Sa' : ''), [loop.playing, tonic, onStatus]);

  return <section className="labs-tool-card" aria-label="Tanpura reference">
    <div className="labs-rack-head">
      <div><span className="labs-rack-kicker">01 / Drone</span><h2>Tanpura reference</h2><p>Overlapping plucked-string tones for steady swar practice.</p></div>
      <Button onClick={loop.playing || loop.starting ? loop.stop : () => void loop.start()}>
        {loop.playing || loop.starting ? <><Square size={14} aria-hidden="true"/>Stop</> : <><Play size={15} aria-hidden="true"/>Play drone</>}
      </Button>
    </div>
    <div className="labs-drone-face">
      <div className="labs-drone-title"><span>Reference Sa</span><div><strong>{pitchName(tonic)}</strong> <span>{hz.toFixed(1)} Hz</span></div></div>
      <div className="labs-strings">
        {labels.map((label, index) => <div key={index} className="labs-string" data-active={loop.playing && loop.beat % 4 === index}><span>{index + 1}</span><span className="labs-string-line"/><strong>{label}</strong></div>)}
      </div>
    </div>
    <div className="labs-control-grid">
      <label className="labs-control">Sa pitch
        <select value={tonic} onChange={event => setTonic(Number(event.target.value))}>{TONICS.map(midi => <option value={midi} key={midi}>{pitchName(midi)} ({midiHz(midi).toFixed(1)} Hz)</option>)}</select>
      </label>
      <label className="labs-control">Drone interval
        <select value={interval} onChange={event => setInterval(event.target.value as typeof interval)}><option value="Pa">Pa / perfect fifth</option><option value="Ma">Ma / perfect fourth</option></select>
      </label>
      <label className="labs-control labs-range"><span>Speed <strong>{speed.toFixed(2)}x</strong></span><input type="range" min=".75" max="1.3" step=".05" value={speed} onChange={event => setSpeed(Number(event.target.value))}/></label>
      <label className="labs-control labs-range"><span>Volume <strong>{Math.round(volume * 100)}%</strong></span><input type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(Number(event.target.value))}/></label>
    </div>
    {loop.error && <p role="alert" className="labs-error">{loop.error}</p>}
    <p className="labs-tool-note">Synthesized string resonance, locally generated. Pa and Ma use pure intervals; changing speed preserves pitch.</p>
  </section>;
}
