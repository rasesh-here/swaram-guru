import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimatePitch,estimateVocalPitch} from '../src/features/guru/core/pitch-estimator.ts';
// Numeric analysis fixtures only, never render or play these buffers.
const fixture=(f:number,sr:number)=>Float32Array.from({length:4096},(_,i)=>0.12*Math.sin(2*Math.PI*f*i/sr));
test('rejects silence and invalid rates',()=>{assert.equal(estimatePitch(new Float32Array(4096),48000),null);assert.equal(estimatePitch(new Float32Array(4096),0),null)});
test('single-frequency measurement is accurate across common voice range',()=>{for(const f of [80,110,220,440,700]){const r=estimatePitch(fixture(f,48000),48000);assert.ok(r,'missing pitch '+f);assert.ok(Math.abs(r!.hz-f)/f<0.02,'wrong pitch '+f+': '+r!.hz);assert.ok(r!.confidence>=.75)}});
test('supports 44.1kHz microphone rate',()=>{const r=estimatePitch(fixture(220,44100),44100);assert.ok(r&&Math.abs(r.hz-220)<2)});

test('quiet periodic vocal-like signal is not mistaken for silence',()=>{
 const sr=48000,f=146.83;
 const samples=Float32Array.from({length:4096},(_,i)=>{
  const t=2*Math.PI*f*i/sr;
  return .004*Math.sin(t)+.002*Math.sin(2*t)+.0009*Math.sin(3*t);
 });
 const r=estimatePitch(samples,sr);assert.ok(r);assert.ok(Math.abs(r.hz-f)<2);
});
test('low-volume DC and seeded nonperiodic background do not pass',()=>{
 let state=12345;
 const noise=Float32Array.from({length:4096},()=>{state=(1664525*state+1013904223)>>>0;return .03*(state/4294967296-.5)});
 assert.equal(estimatePitch(noise,48000),null);
 assert.equal(estimatePitch(new Float32Array(4096).fill(.015),48000),null);
 assert.equal(estimatePitch(Float32Array.from({length:4096},(_,i)=>.0002*Math.sin(2*Math.PI*220*i/48000)),48000),null);
});

test('quiet low-register voices stay measurable as volume falls',()=>{
 for(const sr of [44100,48000])for(const f of [55,65.41,82.41,110])for(const amplitude of [.035,.004,.001,.00065]){
  const samples=Float32Array.from({length:8192},(_,i)=>{
   const t=2*Math.PI*f*i/sr;
   return amplitude*(Math.sin(t)+.5*Math.sin(2*t)+.25*Math.sin(3*t));
  });
  const r=estimatePitch(samples,sr);assert.ok(r,`missing ${f} Hz at ${amplitude}`);assert.ok(Math.abs(r.hz-f)/f<.02,`incorrect ${f}: ${r.hz}`);
 }
});
test('weak nonperiodic input and a muted buffer do not acquire a pitch',()=>{
 let seed=48291;
 const noise=Float32Array.from({length:8192},()=>{seed=(1664525*seed+1013904223)>>>0;return .002*(seed/4294967296-.5)});
 assert.equal(estimatePitch(noise,48000),null);
 assert.equal(estimatePitch(new Float32Array(8192),48000),null);
});


test('pitch remains measurable within a rapidly fading analysis window',()=>{
 const sr=48000,f=73.42;
 const samples=Float32Array.from({length:8192},(_,i)=>{
  const t=2*Math.PI*f*i/sr,g=.04*Math.exp(-i/900);
  return g*(Math.sin(t)+.45*Math.sin(2*t)+.2*Math.sin(3*t));
 });
 const r=estimatePitch(samples,sr);assert.ok(r);assert.ok(Math.abs(r.hz-f)/f<.025,`incorrect ${r.hz}`);
});


test('voice band retains a measured bass tone with broadband noise and rejects noise alone',()=>{
 let seed=871236;
 const sr=48000,f=113.6;
 const noise=Float32Array.from({length:8192},()=>{seed=(1664525*seed+1013904223)>>>0;return .025*(seed/4294967296-.5)});
 const vocal=Float32Array.from(noise,(n,i)=>n+.012*Math.sin(2*Math.PI*f*i/sr)+.006*Math.sin(4*Math.PI*f*i/sr));
 const r=estimateVocalPitch(vocal,sr);assert.ok(r);assert.ok(Math.abs(r.hz-f)/f<.03,`incorrect ${r.hz}`);
 assert.equal(estimateVocalPitch(noise,sr),null);
 assert.equal(estimateVocalPitch(new Float32Array(8192),sr),null);
});
