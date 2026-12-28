import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describePitch, midiHz, pitchName, tapBpm} from '../src/features/labs/tools/music.ts';

test('reference notes use equal-tempered concert pitch', () => {
  assert.equal(midiHz(69), 440);
  assert.equal(midiHz(57), 220);
  assert.equal(pitchName(60), 'C4');
  assert.equal(pitchName(61), 'C#4');
  assert.equal(pitchName(72), 'C5');
});

test('pitch labels report actual deviation and selected tonic', () => {
  const measured = describePitch(440 * 2 ** (18 / 1200), 69);
  assert.equal(measured?.name, 'A4');
  assert.equal(measured?.swar, 'Sa');
  assert.equal(measured?.cents, 18);
  assert.equal(describePitch(440 * 2 ** (-18 / 1200), 67)?.swar, 'Re');
  assert.equal(describePitch(440 * 2 ** (-18 / 1200), 67)?.cents, -18);
  assert.equal(describePitch(0, 60), null);
  assert.equal(describePitch(Number.NaN, 60), null);
});

test('tap tempo measures median interval and rejects implausible taps', () => {
  assert.equal(tapBpm([100, 600, 1100, 1680, 2100, 2600]), 120);
  assert.equal(tapBpm([100, 1100, 2100, 3100]), 60);
  assert.equal(tapBpm([100]), null);
  assert.equal(tapBpm([100, 180]), null);
  assert.equal(tapBpm([100, 2300]), null);
});
