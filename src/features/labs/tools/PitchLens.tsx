import {useMemo, useState} from 'react';
import {Mic, RotateCcw, Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {describePitch, pitchName} from './music';
import {pitchDistribution, recentNotes, scaleCandidates} from './analysis';
import {usePitchLens} from './usePitchLens';

const TONICS = Array.from({length: 12}, (_, index) => 60 + index);

function Needle({cents}: {cents: number | null}) {
  const angle = (cents ?? 0) * Math.PI / 100;
  return <svg className="labs-dial" viewBox="0 0 240 134" role="img" aria-label={cents === null ? 'No pitch measured' : cents + ' cents from target'}>
    <path d="M22 120 A98 98 0 0 1 218 120" fill="none" stroke="var(--stage-line)" strokeWidth="3"/>
    <path d="M89.7 26.8 A98 98 0 0 1 150.3 26.8" fill="none" stroke="var(--stage-strong)" strokeWidth="4" strokeLinecap="round"/>
    {[-50,-40,-30,-20,-10,0,10,20,30,40,50].map(value => {
      const rad = value * Math.PI / 100;
      return <line key={value} x1={120 + 98 * Math.sin(rad)} y1={120 - 98 * Math.cos(rad)} x2={120 + (value % 20 === 0 ? 84 : 90) * Math.sin(rad)} y2={120 - (value % 20 === 0 ? 84 : 90) * Math.cos(rad)} stroke="var(--stage-muted)" strokeWidth={value === 0 ? 2 : 1}/>;
    })}
    <text x="120" y="15" textAnchor="middle" fill="var(--stage-muted)" fontSize="9">0</text>
    {cents !== null && <line x1="120" y1="120" x2={120 + 78 * Math.sin(angle)} y2={120 - 78 * Math.cos(angle)} stroke="var(--stage-strong)" strokeWidth="2.5" strokeLinecap="round"/>}
    <circle cx="120" cy="120" r="4" fill="var(--stage-muted)"/>
    <text x="22" y="132" textAnchor="middle" fontSize="9" fill="var(--stage-muted)">-50</text><text x="218" y="132" textAnchor="middle" fontSize="9" fill="var(--stage-muted)">+50</text>
  </svg>;
}

export function PitchLens() {
  const lens = usePitchLens();
  const [tonic, setTonic] = useState(60);
  const [mode, setMode] = useState<'western' | 'swar'>('swar');
  const note = lens.pitch ? describePitch(lens.pitch.hz, tonic) : null;
  const live = lens.state === 'live';
  const inTune = !!note && Math.abs(note.cents) <= 10;
  const toneLabel = note ? (inTune ? 'In tune' : note.cents < 0 ? 'Flat' : 'Sharp') : !live ? 'Ready to listen' : lens.inputState === 'muted' ? 'Audio input temporarily muted' : lens.inputState === 'paused' ? 'Audio capture paused' : lens.inputState === 'quiet' ? 'Signal is very quiet' : lens.inputState === 'clipping' ? 'Input too loud, reduce gain' : 'Waiting for a clear tone';
  const distribution = useMemo(() => pitchDistribution(lens.frames), [lens.frames]);
  const candidates = useMemo(() => scaleCandidates(lens.frames, tonic), [lens.frames, tonic]);
  const history = useMemo(() => recentNotes(lens.frames, tonic), [lens.frames, tonic]);
  const end = lens.frames.at(-1)?.time ?? 0;
  const timeline = lens.frames.filter(frame => frame.time > end - 10000);
  let path = '';
  let connected = false;
  let previousTime = -Infinity;
  for (const frame of timeline) {
    if (frame.time-previousTime > 220) connected = false;
    previousTime = frame.time;
    if (frame.cents === null) {connected = false; continue;}
    const x = Math.max(0, Math.min(600, (frame.time - (end - 10000)) * .06));
    const y = 70 - frame.cents * 1.15;
    path += (connected ? ' L' : ' M') + x.toFixed(1) + ' ' + y.toFixed(1);
    connected = true;
  }
  return <section className="labs-lens" aria-label="Pitch Lens">
    <div className="labs-lens-settings">
      <section className="labs-tool-card labs-lens-setting">
        <h2>Detection mode</h2>
        <div className="labs-segments" aria-label="Detection mode">{(['accurate','live'] as const).map(value => <button key={value} type="button" aria-pressed={lens.mode === value} onClick={() => lens.changeMode(value)}>{value === 'accurate' ? 'Accurate' : 'Live'}</button>)}</div>
        <p>{lens.mode === 'accurate' ? 'Longer measurement window for sustained notes.' : 'Shorter window for faster changes.'}</p>
      </section>
      <section className="labs-tool-card labs-lens-setting">
        <h2>Audio source</h2>
        <div className="labs-segments" aria-label="Audio source">
          <button type="button" aria-pressed={lens.source === 'mic'} onClick={() => lens.chooseSource('mic')}>Microphone</button>
          <button type="button" disabled={!lens.hasSystemCapture} aria-pressed={lens.source === 'system'} onClick={() => lens.chooseSource('system')}>System audio</button>
        </div>
        <p>{lens.source === 'mic' ? 'Listen to your microphone when you are ready.' : 'Choose a tab or screen with audio sharing enabled.'}</p>
        {lens.source === 'mic' && <label className="labs-control">Microphone input<select value={lens.device} disabled={lens.state !== 'idle'} onChange={event => lens.chooseDevice(event.target.value)}><option value="">Default microphone</option>{lens.devices.map((device,index) => <option key={device.deviceId} value={device.deviceId}>{device.label || ('Microphone '+(index+1))}</option>)}</select></label>}
        {lens.actualInput && <p>{lens.actualInput}</p>}
      </section>
    </div>
    <div className="labs-lens-display">
      <section className="labs-tool-card">
        <div className="labs-rack-head">
          <div><h2>Tuner</h2><p>Monophonic, equal-tempered pitch measurement</p></div>
          <Button onClick={lens.state === 'idle' ? () => void lens.start() : lens.stop}>{lens.state === 'idle' ? <><Mic size={16} aria-hidden="true"/>Start listening</> : <><Square size={14} aria-hidden="true"/>{lens.state === 'starting' ? 'Cancel' : 'Stop listening'}</>}</Button>
        </div>
        <div className="labs-meter">
          <div className="labs-meter-top">
            <span className="labs-signal"><i data-live={live}/>{lens.state === 'starting' ? 'Requesting audio' : live ? 'Listening' : 'Idle'}</span>
            <span>A4 = 440 Hz</span>
          </div>
          <div className="labs-pitch-readout">
            <div><p>{mode === 'swar' ? 'Detected swar' : 'Detected note'}</p><strong>{note ? mode === 'swar' ? note.swar : note.name : 'No pitch'}</strong><span>{note ? mode === 'swar' ? note.name : note.swar : 'Waiting for signal'}</span></div>
            <div className="labs-hz"><strong>{note ? note.hz.toFixed(1) : '...'}</strong><span>Hz</span></div>
          </div>
          <Needle cents={note?.cents ?? null}/>
          <div className="labs-tuner"><div className="labs-tuner-rail"><span className="labs-tuner-band"/>{note && <span className="labs-tuner-pointer" style={{left: (note.cents + 50) + '%'}} data-tuned={inTune}/>}</div><div className="labs-tuner-labels"><span>Flat</span><span>In tune</span><span>Sharp</span></div></div>
          <div className="labs-meter-bottom"><span>{toneLabel}</span><strong>{note ? (note.cents > 0 ? '+' : '') + note.cents + ' cents' : 'No reading'}</strong></div>
        </div>
        <div className="labs-control-grid">
          <label className="labs-control">Note naming<select value={mode} onChange={event => setMode(event.target.value as typeof mode)}><option value="swar">Sargam</option><option value="western">Western</option></select></label>
          <label className="labs-control">Sa reference<select value={tonic} onChange={event => setTonic(Number(event.target.value))}>{TONICS.map(midi => <option key={midi} value={midi}>{pitchName(midi).slice(0,-1)} as Sa</option>)}</select></label>
          <div className="labs-control">Signal level<progress className="labs-signal-meter" max="1" value={lens.signal.level} aria-label="Audio signal level"/><span>{lens.signal.dbfs === null ? 'No signal' : Math.round(lens.signal.dbfs) + ' dBFS'}</span></div>
          <div className="labs-control">Pitch confidence<strong>{lens.pitch ? Math.round(lens.pitch.confidence * 100) + '%' : 'Not measured'}</strong></div>
        </div>
        {lens.error && <p className="labs-error" role="alert">{lens.error}</p>}
        {live && lens.source === 'mic' && (lens.inputState === 'quiet' || lens.inputState === 'muted') && <p className="labs-tool-note">Try singing close to your microphone. If sustained notes fade, try a built-in or wired input; Bluetooth processing can suppress them.</p>}
      </section>
      <div className="labs-lens-analysis">
        <section className="labs-tool-card labs-lens-setting">
          <h2>Western scale</h2><p>Possible major or natural minor fits</p>
          {candidates.western.length ? <ul className="labs-candidate-list">{candidates.western.map(candidate => <li key={candidate.name}>{candidate.name}</li>)}</ul> : <p className="labs-analysis-empty">Sing at least five distinct, sustained notes.</p>}
        </section>
        <section className="labs-tool-card labs-lens-setting">
          <h2>Raga scale comparison</h2><p>Pitch collections relative to your selected Sa</p>
          {candidates.indian.length ? <ul className="labs-candidate-list">{candidates.indian.map(candidate => <li key={candidate.name}>{candidate.name}</li>)}</ul> : <p className="labs-analysis-empty">No reliable scale match yet.</p>}
          <p className="labs-analysis-note">Matching swars does not establish a raga. Phrasing and ornamentation matter too.</p>
        </section>
        <section className="labs-tool-card labs-lens-setting">
          <h2>Pitch class distribution</h2><p>Measured fundamentals from the most recent 30 seconds of capture</p>
          <div className="labs-chroma" aria-label="Pitch class distribution">{distribution.counts.map((count,i) => <div key={i}><span>{pitchName(60+i).slice(0,-1)}</span><span className="labs-chroma-rail"><i style={{width: distribution.total ? (count / Math.max(...distribution.counts) * 100) + '%' : '0%'}}/></span></div>)}</div>
        </section>
      </div>
    </div>
    <section className="labs-tool-card labs-history">
      <div className="labs-rack-head"><div><h2>Note history</h2><p>Pitch deviation over the last 10 seconds. Observed notes below.</p></div><Button variant="outline" onClick={lens.clear}><RotateCcw size={14} aria-hidden="true"/>Clear</Button></div>
      <div className="labs-graph" aria-label="Cents deviation timeline">
        <svg viewBox="0 0 600 140" preserveAspectRatio="none" role="img" aria-label="Live pitch deviation graph"><title>Live pitch deviation</title><rect x="0" y="58.5" width="600" height="23" className="labs-graph-band"/>{[12.5,41.25,70,98.75,127.5].map((y,index) => <line key={y} className={index === 2 ? 'labs-graph-midline' : 'labs-graph-grid'} x1="0" x2="600" y1={y} y2={y}/>)}<path d={path} className="labs-graph-trace" fill="none" vectorEffect="non-scaling-stroke"/></svg>
        {!timeline.some(frame => frame.cents !== null) && <span className="labs-graph-empty">A clear note will appear here.</span>}
      </div>
      <div className="labs-tuner-labels"><span>10 seconds ago</span><span>Now</span></div>
      {history.length > 0 ? <ol className="labs-note-history">{history.map((entry) => <li key={entry.time}><strong>{entry.name}</strong><span>{entry.swar}</span><span>{entry.hz.toFixed(1)} Hz</span><small>{(entry.duration / 1000).toFixed(1)} s</small></li>)}</ol> : <p className="labs-tool-note">Sustained notes will appear as you practise.</p>}
    </section>
    <p className="labs-tool-note">Audio is processed on your device. No capture is saved or uploaded. Scale comparisons are approximate and work best on a single voice or instrument.</p>
  </section>;
}
