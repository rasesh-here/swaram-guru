import {useState} from 'react';
import {Square} from 'lucide-react';
import {Button} from '../../../components/ui/button';
import {DroneRack} from './DroneRack';
import {TempoRack} from './TempoRack';
import {PianoRack} from './PianoRack';
import {PitchLens} from './PitchLens';
import './tools.css';

type Route = 'studio' | 'pitch-lens' | 'tanpura' | 'tapper-tempo' | 'live-piano';
const HEADINGS: Record<Route, {title: string; text: string}> = {
  studio: {title: 'Sound studio', text: 'Your independent practice instruments, ready for every riyaz session.'},
  'pitch-lens': {title: 'Pitch Lens', text: 'See your voice in real time. Tune your swar and build confidence in your sur.'},
  tanpura: {title: 'Tanpura', text: 'Set a comfortable Sa and keep a gentle reference running while you practise.'},
  'tapper-tempo': {title: 'Metronome', text: 'Develop your laya with a steady pulse, or detect the tempo you tap.'},
  'live-piano': {title: 'Piano', text: 'Explore and hear individual notes across three octaves.'},
};

export function PracticeTools({route}: {route: Route}) {
  const [stopSignal, setStopSignal] = useState(0);
  const page = HEADINGS[route];
  return <div className="labs-instruments">
    <div className="labs-tools-heading">
      <div><span className="labs-rack-kicker">Swaram Labs / Practice instruments</span><h1>{page.title}</h1><p>{page.text}</p></div>
      {route !== 'pitch-lens' && <Button variant="outline" onClick={() => setStopSignal(previous => previous + 1)}><Square size={15} aria-hidden="true"/>Stop all sounds</Button>}
    </div>
    {route === 'pitch-lens' ? <PitchLens/> : <div className="labs-racks" data-studio={route === 'studio'}>
      {(route === 'studio' || route === 'tanpura') && <DroneRack stopSignal={stopSignal}/>}
      {(route === 'studio' || route === 'tapper-tempo') && <TempoRack stopSignal={stopSignal}/>}
      {(route === 'studio' || route === 'live-piano') && <PianoRack stopSignal={stopSignal}/>}
    </div>}
    <div className="labs-instrument-footer"><p>These tools work independently of the Guru and use your device audio.</p><a href="/guru">Continue with guided riyaz</a></div>
  </div>;
}
