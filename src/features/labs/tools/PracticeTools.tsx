import {useState} from 'react';
import {Gauge, LayoutGrid, Piano, Radio, Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {DroneRack} from './DroneRack';
import {TempoRack} from './TempoRack';
import {PianoRack} from './PianoRack';
import {PitchLens} from './PitchLens';
import './tools.css';

type Route = 'studio' | 'pitch-lens' | 'tanpura' | 'tapper-tempo' | 'live-piano';
type View = 'all' | 'tanpura' | 'metronome' | 'piano';
const HEADINGS: Record<Route, {title: string; text: string}> = {
  studio: {title: 'Sound Studio', text: 'Tanpura drone, metronome and three-octave piano in one workstation.'},
  'pitch-lens': {title: 'Pitch Lens', text: 'Real-time pitch detection and note analysis.'},
  tanpura: {title: 'Tanpura', text: 'Set a comfortable Sa and keep a gentle reference running while you practise.'},
  'tapper-tempo': {title: 'Metronome', text: 'Develop your laya with a steady pulse or measure the tempo of your taps.'},
  'live-piano': {title: 'Piano', text: 'Hear and practise individual notes across three octaves.'},
};
const tabs = [
  {value:'all', label:'All Racks', icon:LayoutGrid},
  {value:'tanpura', label:'Tanpura', icon:Radio},
  {value:'metronome', label:'Metronome', icon:Gauge},
  {value:'piano', label:'Piano', icon:Piano},
] as const;

export function PracticeTools({route}: {route: Route}) {
  const [stopSignal, setStopSignal] = useState(0);
  const [view, setView] = useState<View>('all');
  const [drone, setDrone] = useState('');
  const [metronome, setMetronome] = useState('');
  const page = HEADINGS[route];
  const studio = route === 'studio';
  const active = route === 'studio' ? view : route === 'tanpura' ? 'tanpura' : route === 'tapper-tempo' ? 'metronome' : 'piano';
  return <div className="labs-instruments">
    <div className="labs-tools-heading">
      <div><h1>{page.title}</h1><p>{page.text}</p></div>
      {route !== 'pitch-lens' && <Button variant="outline" onClick={() => setStopSignal(previous => previous + 1)}><Square size={15} aria-hidden="true"/>Stop all sounds</Button>}
    </div>
    {route === 'pitch-lens' ? <PitchLens/> : <>
      {studio && <div className="labs-studio-toolbar">
        <div className="labs-rack-status" aria-label="Instrument status">
          <button type="button" onClick={() => setView('tanpura')} data-active={!!drone}><Radio size={14}/><span>Tanpura: {drone || 'Off'}</span></button>
          <button type="button" onClick={() => setView('metronome')} data-active={!!metronome}><Gauge size={14}/><span>Metronome: {metronome || 'Off'}</span></button>
        </div>
        <div className="labs-segments labs-rack-tabs" aria-label="Rack view">{tabs.map(tab => <button type="button" key={tab.value} aria-pressed={view === tab.value} onClick={() => setView(tab.value)}><tab.icon size={15} aria-hidden="true"/>{tab.label}</button>)}</div>
      </div>}
      <div className="labs-racks" data-studio={studio && view === 'all'}>
        {(studio || route === 'tanpura') && <div hidden={active !== 'all' && active !== 'tanpura'}><DroneRack stopSignal={stopSignal} onStatus={setDrone}/></div>}
        {(studio || route === 'tapper-tempo') && <div hidden={active !== 'all' && active !== 'metronome'}><TempoRack stopSignal={stopSignal} onStatus={setMetronome}/></div>}
        {(studio || route === 'live-piano') && <div className="labs-piano-slot" hidden={active !== 'all' && active !== 'piano'}><PianoRack stopSignal={stopSignal}/></div>}
      </div>
    </>}
    <div className="labs-instrument-footer"><p>These tools work independently of Guru and use your device audio.</p>{!studio && route !== 'pitch-lens' && <a href="/studio">Open Sound Studio</a>}<a href="/guru">Continue guided riyaz</a></div>
  </div>;
}
