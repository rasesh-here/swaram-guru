
import {test} from 'node:test';
import assert from 'node:assert/strict';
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
