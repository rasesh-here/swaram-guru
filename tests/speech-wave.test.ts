import {test} from 'node:test';
import assert from 'node:assert/strict';
import {speechWave} from '../src/features/guru/core/speech-wave.ts';

test('browser speech is normalized to mono 16 kHz 16-bit PCM WAV',async()=>{
 const samples=new Float32Array(48000).fill(.5);
 const clip=speechWave([samples,new Float32Array(48000).fill(-.1)],48000);
 assert.equal(clip.audio.type,'audio/wav');
 assert.equal(clip.durationMs,1000);
 const bytes=await clip.audio.arrayBuffer(),data=new DataView(bytes);
 assert.equal(new TextDecoder().decode(bytes.slice(0,4)),'RIFF');
 assert.equal(new TextDecoder().decode(bytes.slice(8,12)),'WAVE');
 assert.equal(data.getUint16(20,true),1);
 assert.equal(data.getUint16(22,true),1);
 assert.equal(data.getUint32(24,true),16000);
 assert.equal(data.getUint16(34,true),16);
 assert.equal(data.getUint32(40,true),32000);
 assert.ok(Math.abs(data.getInt16(44,true)-6553)<3);
});
test('empty, silent and overlong recordings are rejected before upload',()=>{
 assert.throws(()=>speechWave([new Float32Array(16000)],16000),/No usable speech/);
 assert.throws(()=>speechWave([],16000),/could not be read/);
 assert.throws(()=>speechWave([new Float32Array(336000)],16000),/short spoken/);
});