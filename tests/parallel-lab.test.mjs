import test from 'node:test';import assert from 'node:assert/strict';import {heads,plans,planMetrics,schedule,layerPosition} from '../src/lib/parallel-lab.ts';
test('four equal-card plan controls quantify logical head replication, rank KV, calls and ring traffic',()=>{
 const x=plans.map(p=>planMetrics(p,32768,2048));
 assert.deepEqual(x.map(m=>m.weightGiB),[32,32,16,16]);
 assert.deepEqual(x.map(m=>m.kvKiB),[40,40,40,20]);
 assert.deepEqual(x.map(m=>m.kvMiB),[1280,1280,1280,640]);
 assert.deepEqual(x.map(m=>m.copies),[1,1,2,1]);
 assert.deepEqual(x.map(m=>m.collectives),[160,80,160,80]);
 assert.deepEqual(x.map(m=>m.ringMiB),[56,48,60,56]);assert.deepEqual(x.map(m=>m.ppMiB),[0,32,0,32]);
 assert.deepEqual(heads(16,1),[0]);assert.deepEqual(heads(8,1),[1]);assert.deepEqual(heads(4,1),[2,3]);
 assert.equal(planMetrics(plans[0],65536,1024).kvMiB,2560);assert.equal(planMetrics(plans[0],65536,1024).ringMiB,28);
});
test('pipeline bubble is explicit idle slots; imbalance and microbatch alter exact schedule',()=>{
 assert.equal(schedule([2,2],1).util,.5);assert.equal(schedule([2,2],4).util,.8);assert.equal(schedule([2,2],8).util,8/9);
 const x=schedule([2,3],4);assert.equal(x.total,14);assert.equal(x.util,5/7);assert.equal(x.idle,8);
 assert.deepEqual(x.jobs.map(s=>s.map(j=>j.end)),[[2,4,6,8],[5,8,11,14]]);
 for(const b of [1,2,4,8])for(const d of [[2],[2,2],[2,3]]){const x=schedule(d,b);assert.ok(x.util<=1);for(let i=0;i<d.length;i++)for(let j=0;j<b;j++){const q=x.jobs[i][j];if(i)assert.ok(q.start>=x.jobs[i-1][j].end);if(j)assert.ok(q.start>=x.jobs[i][j-1].end);}}
});
test('PP handoff occurs at actual split, not every layer or the final output',()=>{
 assert.equal(layerPosition(plans[1],39).boundary,false);assert.equal(layerPosition(plans[1],40).boundary,true);assert.equal(layerPosition(plans[1],41).stage,1);assert.equal(layerPosition(plans[1],80).final,true);assert.equal(layerPosition(plans[0],40).boundary,false);
});
