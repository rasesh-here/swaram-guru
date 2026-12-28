import {test} from 'node:test';
import assert from 'node:assert/strict';
import {learningPath} from '../src/features/guru/core/learning-path.ts';
test('a beginner starts with calibration and sees all three tracks without false completions',()=>{
 const path=learningPath({saHz:null,exercise:'hold-sa',completed:false});
 assert.equal(path.count,0);assert.equal(path.total,6);assert.equal(path.activeTrack?.id,'sur');
 assert.equal(path.tracks[0].lessons[0].state,'current');
 assert.equal(path.tracks[1].lessons[0].state,'locked');
});
test('progress reflects the actual current lesson and revisits do not inflate progress',()=>{
 const path=learningPath({saHz:220,exercise:'tap-pulse',completed:false});
 assert.equal(path.count,3);assert.equal(path.activeTrack?.id,'laya');
 assert.equal(path.tracks[0].complete,true);assert.equal(path.tracks[2].complete,false);
 assert.equal(learningPath({saHz:220,exercise:'steady-sa',completed:false}).count,2);
 assert.equal(learningPath({saHz:220,exercise:'palta',completed:true}).count,6);
 assert.equal(learningPath({saHz:220,exercise:'palta',completed:true}).complete,true);
});