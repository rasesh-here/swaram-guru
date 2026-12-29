
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {measureSignal, steadyPitch} from '../src/features/labs/tools/lens-signal.ts';
import {midiHz} from '../src/features/labs/tools/music.ts';
import {pitchDistribution, recentNotes, scaleCandidates, type PitchFrame} from '../src/features/labs/tools/analysis.ts';

function fixture(notes: readonly number[], repetitions = 6) {
  const frames: PitchFrame[] = [];
  let time = 0;
  for (const midi of notes) {
    for (let i = 0; i < repetitions; i++) {
      frames.push({time, hz:midiHz(midi), cents:0});
      time += 90;
    }
    frames.push({time, hz:null, cents:null});
    time += 90;
  }
  return frames;
}

test('histogram counts measured fundamentals and ignores silence', () => {
  const frames = fixture([60,72,64,67]);
  const distribution = pitchDistribution(frames);
  assert.equal(distribution.total,24);
  assert.equal(distribution.counts[0],12);
  assert.equal(distribution.counts[4],6);
  assert.equal(distribution.distinct,3);
  assert.deepEqual(scaleCandidates(frames,60),{western:[],indian:[]});
});

test('scale comparison reports compatible collections rather than identifying a raga', () => {
  const frames = fixture([62,64,66,67,69,71,73]);
  const result = scaleCandidates(frames,62);
  assert.ok(result.western.some(candidate => candidate.name === 'D major'));
  assert.ok(result.western.some(candidate => candidate.name === 'B natural minor'));
  assert.ok(result.indian.some(candidate => candidate.name === 'Bilawal / Shankarabharanam'));
  assert.ok(!result.indian.some(candidate => candidate.name === 'Yaman / Kalyani'));
});

test('history groups sustained notes, distinguishes silence and rejects transient frames', () => {
  const frames = fixture([60,60,64]);
  frames.push({time:frames.at(-1)!.time+90,hz:midiHz(66),cents:0});
  const notes = recentNotes(frames,60);
  assert.equal(notes.length,3);
  assert.equal(notes[0].name,'E4');
  assert.equal(notes[0].swar,'Ga');
  assert.equal(notes[1].name,'C4');
  assert.equal(notes[2].name,'C4');
  assert.equal(notes[2].duration,450);
});


test('quiet input meter uses dBFS and rejects DC, detects clipping', () => {
  const samples = Float32Array.from({length:8192},(_,i) => .00065*Math.sin(2*Math.PI*65.41*i/48000));
  const signal = measureSignal(samples);
  assert.ok(signal.level > .1 && signal.level < .25);
  assert.ok(signal.dbfs !== null && signal.dbfs < -65);
  assert.ok(!signal.clipping);
  assert.deepEqual(measureSignal(new Float32Array(8).fill(.01)),{rms:0,dbfs:null,level:0,clipping:false});
  assert.equal(measureSignal(new Float32Array([1,-1])).clipping,true);
});

test('accuracy smoothing only combines nearby pitches and clears on silence', () => {
  const history: {hz:number;confidence:number}[] = [];
  assert.equal(steadyPitch(history,{hz:220,confidence:.94})?.hz,220);
  assert.equal(steadyPitch(history,{hz:218,confidence:.92})?.hz,218);
  assert.equal(steadyPitch(history,{hz:221,confidence:.93})?.hz,220);
  assert.equal(steadyPitch(history,{hz:246.94,confidence:.97})?.hz,246.94);
  assert.equal(steadyPitch(history,null),null);
  assert.equal(history.length,0);
});

test('non-consecutive transient pitch classes cannot fabricate scale support', () => {
  const frames = Array.from({length:12},(_,i)=>({time:i*350,hz:midiHz(60+(i%6)),cents:0}));
  assert.equal(pitchDistribution(frames).total,0);
  assert.deepEqual(scaleCandidates(frames,60),{western:[],indian:[]});
});
