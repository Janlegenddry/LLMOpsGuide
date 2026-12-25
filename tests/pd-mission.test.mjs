import test from 'node:test';
import assert from 'node:assert/strict';
import {pdMission} from '../src/lib/pd-mission.ts';
test('P/D mission: 4 groups, control and reverse waiting use same clock',()=>{
  assert.deepEqual(pdMission(20,120,80),{end:80,ready:120,start:80,groups:4,control:false,ok:false,wait:0});
  assert.equal(pdMission(20,120,100).wait,20);
  assert.equal(pdMission(20,120,120).ok,true);
  assert.equal(pdMission(20,120,500).wait,40);
  assert.equal(pdMission(20,80,80).wait,0);
  assert.equal(pdMission(40,120,120).groups,3);
  assert.equal(pdMission(40,120,160).wait,40);
  assert.equal(pdMission(40,120,160).ok,true);
  assert.equal(pdMission(20,0,0).control,true);
});
