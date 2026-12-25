import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimatePitch} from '../src/features/guru/core/pitch-estimator.ts';
// Numeric analysis fixtures only, never render or play these buffers.
const fixture=(f:number,sr:number)=>Float32Array.from({length:4096},(_,i)=>0.12*Math.sin(2*Math.PI*f*i/sr));
test('rejects silence and invalid rates',()=>{assert.equal(estimatePitch(new Float32Array(4096),48000),null);assert.equal(estimatePitch(new Float32Array(4096),0),null)});
test('single-frequency measurement is accurate across common voice range',()=>{for(const f of [80,110,220,440,700]){const r=estimatePitch(fixture(f,48000),48000);assert.ok(r,'missing pitch '+f);assert.ok(Math.abs(r!.hz-f)/f<0.02,'wrong pitch '+f+': '+r!.hz);assert.ok(r!.confidence>=.75)}});
test('supports 44.1kHz microphone rate',()=>{const r=estimatePitch(fixture(220,44100),44100);assert.ok(r&&Math.abs(r.hz-220)<2)});
