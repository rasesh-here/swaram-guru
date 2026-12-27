import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COUNT_IN_MS,countInSeconds} from '../src/features/guru/core/count-in.ts';
test('three-second count-in ends before measured practice',()=>{
  assert.equal(COUNT_IN_MS,3000);
  for(const [ms,seconds] of [[3500,3],[3000,3],[2001,3],[2000,2],[1000,1],[1,1],[0,0],[-150,0]]){
    assert.equal(countInSeconds(ms),seconds);
  }
});
