import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calibrateSa, assessHeldPitch, assessTapTempo, assessPattern, noteFrequency } from '../src/features/guru/core/assessment.ts';
import { nextPractice, EXERCISES, PATTERN_SLOT_MS } from '../src/features/guru/core/curriculum.ts';
const windowFor=(freqHz:number,confidence=0.98,step=80)=>({startMs:0,endMs:4000,observations:Array.from({length:Math.ceil(4000/step)},(_,i)=>({timestampMs:i*step,freqHz,confidence}))});
test('calibrates comfortable measured tonic',()=>{ const r=calibrateSa(windowFor(220)); assert.equal(r.status,'measured'); if(r.status==='measured'){assert.equal(r.saHz,220);assert.equal(r.spreadCents,0)} });
test('silence and weak confidence must not score',()=>{assert.equal(calibrateSa(windowFor(220,.2)).status,'retry');assert.equal(assessHeldPitch({...windowFor(220),observations:[]},220).status,'retry')});
test('sparse stale events cannot pass coverage',()=>{const r=assessHeldPitch(windowFor(220,.99,1000),220);assert.equal(r.status,'retry')});
test('unstable calibration rejected',()=>{const w=windowFor(220);w.observations.forEach((o,i)=>{if(i%2)o.freqHz=247});assert.deepEqual(calibrateSa(w),{status:'retry',reason:'unstable_sa',coverage:1})});
test('correct sustained pitch measured',()=>{const r=assessHeldPitch(windowFor(220),220);assert.equal(r.status,'measured');if(r.status==='measured'){assert.equal(r.withinTolerance,1);assert.equal(r.correction,'on_target')}});
test('flat and sharp produce correct direction',()=>{for(const [hz,expected] of [[214,'raise'],[226,'lower']] as const){const r=assessHeldPitch(windowFor(hz),220);assert.equal(r.status,'measured');if(r.status==='measured')assert.equal(r.correction,expected)}});
test('octave errors are preserved',()=>{const r=assessHeldPitch(windowFor(440),220);assert.equal(r.status,'measured');if(r.status==='measured')assert.equal(r.medianSignedCents,1200)});
test('invalid input does not produce a score',()=>{assert.equal(assessHeldPitch(windowFor(220),Infinity).status,'retry');assert.equal(assessTapTempo([0,1000,2000,3000,4000,5000],0).status,'retry')});
test('tap tempo correct and slow/fast',()=>{for(const [step,expected] of [[1000,'on_target'],[1300,'faster'],[750,'slower']] as const){const r=assessTapTempo(Array.from({length:8},(_,i)=>i*step),60);assert.equal(r.status,'measured');if(r.status==='measured')assert.equal(r.correction,expected)}});
test('tap duplicates and insufficient observations rejected',()=>{assert.equal(assessTapTempo([0,1000],60).status,'retry');assert.equal(assessTapTempo([0,1000,1000,2000,3000,4000],60).status,'retry')});
test('requires repeated passes and retry on insufficient evidence',()=>{const result=assessHeldPitch(windowFor(220),220);const a={exerciseId:'hold-sa' as const,result};assert.equal(nextPractice('hold-sa',0,a).passingAttempts,1);assert.equal(nextPractice('hold-sa',1,a).exerciseId,'steady-sa');assert.equal(nextPractice('hold-sa',1,{exerciseId:'hold-sa',result:{status:'retry',reason:'insufficient_signal'}}).reason,'repeat_for_signal')});

test('foundation advances only after consecutive passing attempts and resets the count',()=>{
 const hold=assessHeldPitch(windowFor(220),220);
 const flat=assessHeldPitch(windowFor(210),220);
 const first=nextPractice('hold-sa',0,{exerciseId:'hold-sa',result:hold});
 assert.deepEqual(first,{exerciseId:'hold-sa',reason:'repeat_for_accuracy',passingAttempts:1});
 assert.equal(nextPractice('hold-sa',first.passingAttempts,{exerciseId:'hold-sa',result:flat}).passingAttempts,0);
 const second=nextPractice('hold-sa',first.passingAttempts,{exerciseId:'hold-sa',result:hold});
 assert.deepEqual(second,{exerciseId:'steady-sa',reason:'advance',passingAttempts:0});
 assert.equal(nextPractice('steady-sa',1,{exerciseId:'hold-sa',result:hold}).passingAttempts,0);
 const steadier=nextPractice('steady-sa',1,{exerciseId:'steady-sa',result:hold});
 assert.equal(steadier.exerciseId,'tap-pulse');
 const rhythm=assessTapTempo(Array.from({length:8},(_,i)=>i*1000),60);
 assert.equal(nextPractice('tap-pulse',0,{exerciseId:'tap-pulse',result:rhythm}).passingAttempts,1);
 assert.deepEqual(nextPractice('tap-pulse',1,{exerciseId:'tap-pulse',result:rhythm}),{exerciseId:'sargam',reason:'advance',passingAttempts:0});
});

function patternFixture(degrees:readonly number[],miss=-1){
 const slot=PATTERN_SLOT_MS;
 return {startMs:0,endMs:degrees.length*slot,observations:degrees.flatMap((degree,i)=>Array.from({length:27},(_,j)=>({timestampMs:i*slot+j*73,freqHz:noteFrequency(220,degree+(i===miss?2:0)),confidence:.99})))};
}
test('swar patterns measure every note, preserve octave errors and report missed swars',()=>{
 const degrees=EXERCISES.sargam.notes!;
 const correct=assessPattern(patternFixture(degrees),220,degrees,PATTERN_SLOT_MS);
 assert.equal(correct.summary.status,'measured');assert.equal(correct.notes.length,degrees.length);
 if(correct.summary.status==='measured'){assert.equal(correct.summary.notesMatched,degrees.length);assert.equal(correct.summary.withinTolerance,1)}
 const wrong=assessPattern(patternFixture(degrees,2),220,degrees,PATTERN_SLOT_MS);
 assert.equal(wrong.summary.status,'measured');
 if(wrong.summary.status==='measured'){assert.equal(wrong.summary.notesMatched,degrees.length-1);assert.equal(wrong.summary.weakestNote,'Ga');assert.equal(wrong.summary.weakestDirection,'lower')}
 const silent=assessPattern({...patternFixture(degrees),observations:[]},220,degrees,PATTERN_SLOT_MS);
 assert.equal(silent.summary.status,'retry');assert.ok(silent.notes.every(n=>n.result.status==='retry'));
 assert.equal(assessPattern(patternFixture(degrees),1900,degrees,PATTERN_SLOT_MS).summary.status,'retry');
});
test('palta follows the alankar and completes only after two assessed passes',()=>{
 const s=EXERCISES.sargam.notes!,p=EXERCISES.palta.notes!;
 const sargam=assessPattern(patternFixture(s),220,s,PATTERN_SLOT_MS).summary;
 const palta=assessPattern(patternFixture(p),220,p,PATTERN_SLOT_MS).summary;
 assert.equal(nextPractice('sargam',1,{exerciseId:'sargam',result:sargam}).exerciseId,'palta');
 assert.equal(nextPractice('palta',0,{exerciseId:'palta',result:palta}).passingAttempts,1);
 assert.deepEqual(nextPractice('palta',1,{exerciseId:'palta',result:palta}),{exerciseId:'palta',reason:'practice_complete',passingAttempts:0});
});

test('Sa calibration accepts two stable seconds with breath gaps without lowering exercise standards',()=>{
 const w=windowFor(220);
 w.observations.forEach(o=>{if(o.timestampMs<800||o.timestampMs>=2960){o.freqHz=0;o.confidence=0}});
 const r=calibrateSa(w);assert.equal(r.status,'measured');if(r.status==='measured')assert.ok(r.coverage>=.5&&r.coverage<.6);
 assert.equal(assessHeldPitch(w,220).status,'retry');
});

test('brief coherent Sa establishes a reference without passing a hold exercise',()=>{
 const w=windowFor(82.41,.98,75);
 w.observations.forEach(o=>{if(o.timestampMs>=600){o.freqHz=0;o.confidence=0}});
 const r=calibrateSa(w);assert.equal(r.status,'measured');if(r.status==='measured'){assert.equal(r.saHz,82.41);assert.equal(r.coverage,.15)}
 assert.equal(assessHeldPitch(w,82.41).status,'retry');
});
test('brief calibration rejects isolated frames and weak confidence',()=>{
 const scattered=windowFor(82.41,.98,75);
 scattered.observations.forEach((o,i)=>{if(i%5!==0){o.freqHz=0;o.confidence=0}});
 assert.equal(calibrateSa(scattered).status,'retry');
 const weak=windowFor(82.41,.7,75);
 weak.observations.forEach(o=>{if(o.timestampMs>=600){o.freqHz=0;o.confidence=0}});
 assert.equal(calibrateSa(weak).status,'retry');
});


test('intermittent but consistent notes can set a reference; conflicting pitches cannot',()=>{
 const w=windowFor(82.41,.81,75);
 w.observations.forEach((o,i)=>{if(![3,4,5,11,12,25,26].includes(i)){o.freqHz=0;o.confidence=0}});
 assert.equal(calibrateSa(w).status,'measured');
 w.observations[25].freqHz=110;w.observations[26].freqHz=110;
 assert.equal(calibrateSa(w).status,'retry');
});
