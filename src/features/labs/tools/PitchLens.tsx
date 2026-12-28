import {useState} from 'react';
import {Mic, RotateCcw, Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {describePitch, pitchName} from './music';
import {usePitchLens} from './usePitchLens';

const TONICS = Array.from({length: 12}, (_, index) => 60 + index);

export function PitchLens() {
  const lens = usePitchLens();
  const [tonic, setTonic] = useState(60);
  const [mode, setMode] = useState<'western' | 'swar'>('swar');
  const note = lens.pitch ? describePitch(lens.pitch.hz, tonic) : null;
  const live = lens.state === 'live';
  const inTune = !!note && Math.abs(note.cents) <= 10;
  const toneLabel = note ? (inTune ? 'In tune' : note.cents < 0 ? 'Below target' : 'Above target') : live ? 'Waiting for a clear tone' : 'Ready to listen';
  const end = lens.frames.at(-1)?.time ?? 0;
  let path = '';
  let connected = false;
  for (const frame of lens.frames) {
    if (frame.cents === null) {
      connected = false;
      continue;
    }
    const x = Math.max(0, Math.min(600, (frame.time - (end - 10000)) * .06));
    const y = 70 - frame.cents * 1.15;
    path += (connected ? ' L' : ' M') + x.toFixed(1) + ' ' + y.toFixed(1);
    connected = true;
  }

  return <section className="labs-tool-card labs-lens" aria-label="Pitch Lens">
    <div className="labs-rack-head">
      <div><h2>Find your pitch</h2><p>Sing a single steady note, then watch how closely you match it.</p></div>
      <Button onClick={lens.state === 'idle' ? () => void lens.start() : lens.stop}>
        {lens.state === 'idle' ? <><Mic size={16} aria-hidden="true"/>Start listening</> : <><Square size={14} aria-hidden="true"/>{lens.state === 'starting' ? 'Cancel' : 'Stop listening'}</>}
      </Button>
    </div>
    <div className="labs-lens-display">
      <div className="labs-meter">
        <div className="labs-meter-top">
          <span className="labs-signal"><i data-live={live}/>{lens.state === 'starting' ? 'Requesting microphone' : live ? 'Microphone active' : 'Microphone off'}</span>
          <span>{note ? pitchName(tonic) + ' Sa' : 'A4 = 440 Hz'}</span>
        </div>
        <div className="labs-pitch-readout">
          <div>
            <p>{mode === 'swar' ? 'Detected swar' : 'Detected note'}</p>
            <strong>{note ? mode === 'swar' ? note.swar : note.name : 'No pitch'}</strong>
            <span>{note ? mode === 'swar' ? note.name : note.swar : 'Waiting for signal'}</span>
          </div>
          <div className="labs-hz"><strong>{note ? note.hz.toFixed(1) : '...'}</strong><span>Hz</span></div>
        </div>
        <div className="labs-tuner" aria-label={note ? String(note.cents) + ' cents' : 'No measurement'}>
          <div className="labs-tuner-rail">
            <span className="labs-tuner-band"/>
            {note && <span className="labs-tuner-pointer" style={{left: (note.cents + 50) + '%'}} data-tuned={inTune}/>}
          </div>
          <div className="labs-tuner-labels"><span>-50 cents</span><span>0</span><span>+50 cents</span></div>
        </div>
        <div className="labs-meter-bottom">
          <span>{toneLabel}</span>
          <strong>{note ? (note.cents > 0 ? '+' : '') + note.cents + ' cents' : 'No reading'}</strong>
        </div>
      </div>
      <div className="labs-lens-controls">
        <label className="labs-control">Note naming
          <select value={mode} onChange={event => setMode(event.target.value as typeof mode)}><option value="swar">Sargam</option><option value="western">Western</option></select>
        </label>
        <label className="labs-control">Sa reference
          <select value={tonic} onChange={event => setTonic(Number(event.target.value))}>{TONICS.map(midi => <option key={midi} value={midi}>{pitchName(midi).replace(/\d/g, '')} as Sa</option>)}</select>
        </label>
        <div className="labs-fact">
          <span>Signal confidence</span>
          <strong>{lens.pitch ? Math.round(lens.pitch.confidence * 100) + '%' : 'Not measured'}</strong>
          <p>Pitch detection is local and best for one voice or instrument at a time.</p>
        </div>
      </div>
    </div>
    {lens.error && <p className="labs-error" role="alert">{lens.error}</p>}
    <div className="labs-history">
      <div className="labs-rack-head">
        <div><h3>Pitch stability</h3><p>Deviation from the nearest equal-tempered note over the last 10 seconds.</p></div>
        <Button variant="outline" onClick={lens.clear}><RotateCcw size={14} aria-hidden="true"/>Clear</Button>
      </div>
      <div className="labs-graph" aria-label="Cents deviation timeline">
        <svg viewBox="0 0 600 140" preserveAspectRatio="none" role="img" aria-label="Live pitch deviation graph">
          <title>Live pitch deviation</title>
          <rect x="0" y="58.5" width="600" height="23" className="labs-graph-band"/>
          {[12.5, 41.25, 70, 98.75, 127.5].map((y, index) => <line key={y} className={index === 2 ? 'labs-graph-midline' : 'labs-graph-grid'} x1="0" x2="600" y1={y} y2={y}/>)}
          <path d={path} className="labs-graph-trace" fill="none" vectorEffect="non-scaling-stroke"/>
        </svg>
        {!lens.frames.some(frame => frame.cents !== null) && <span className="labs-graph-empty">A clear note will appear here.</span>}
      </div>
      <div className="labs-tuner-labels"><span>10 seconds ago</span><span>Now</span></div>
    </div>
    <p className="labs-tool-note">Your microphone audio is not recorded, saved or sent to a server. The swar names are equal-tempered references, not raga identification.</p>
  </section>;
}
