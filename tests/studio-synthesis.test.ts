import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tonePartials} from '../src/features/labs/tools/synthesis.ts';
import type {ToneKind} from '../src/features/labs/tools/synthesis.ts';

test('instrument models retain exact fundamentals and omit inaudible high modes', () => {
  const kinds: ToneKind[]=['drone','piano','woodblock','bell','click'];
  for(const kind of kinds){
    for(const hz of [65.41,130.81,440,987.77]){
      const modes=tonePartials(kind,hz,48000);
      assert.ok(modes.length>0);
      assert.equal(modes[0].ratio,1);
      assert.ok(modes.every(mode=>hz*mode.ratio<21600));
      assert.ok(modes.every(mode=>mode.attack>0&&mode.decay>0&&mode.hold>0&&mode.hold<=1));
    }
    assert.deepEqual(tonePartials(kind,0,48000),[]);
    assert.deepEqual(tonePartials(kind,80000,48000),[]);
  }
});

test('string models use varied mode envelopes and richer upper partials',()=>{
  const drone=tonePartials('drone',130.81,48000),piano=tonePartials('piano',440,48000);
  assert.ok(drone.length>=8&&piano.length>=6);
  assert.ok(drone.some(mode=>mode.attack>.05));
  assert.ok(piano.some(mode=>mode.ratio>2&&mode.ratio%1!==0));
  assert.ok(piano.at(-1)!.decay<piano[0].decay);
  assert.ok(tonePartials('bell',880,48000).some(mode=>mode.ratio===2.76));
});
