import test from 'node:test';import assert from 'node:assert/strict';import{capacityState,freeSlots,priorityState,priorityEvidence,reservationEvidence,renderPeerCapacity}from'../src/lib/llmd-peer-capacity-walkthrough.ts';
test('independent priority demand includes pending even when queued empty, recovery waits, delegate unchanged',()=>{
 assert.equal(priorityState('hold',0).low,1);assert.equal(priorityState('hold',1).low,0);assert.equal(priorityState('hold',2).queued,0);assert.equal(priorityState('hold',2).pending,1);assert.equal(priorityState('hold',2).low,0);assert(priorityState('hold',4).cooldown);assert.equal(priorityState('hold',5).low,1);
 assert.equal(priorityState('off',3).low,1);assert.equal(priorityState('tiered',3).highDelegate,.9375);assert.equal(priorityState('tiered',5).low,.875);
 assert.deepEqual(priorityEvidence.map(r=>[r.share,r.high,r.low]),[[100,.57,130],[72,79,5],[100,.55,129]]);
});
test('fixed toy free-slot arithmetic uses fresh peer pending, local pending and true placed independently',()=>{
 assert.deepEqual(['unseen','fresh','stale','zero','own','full','bound'].map(id=>capacityState(id).free),[1,0,1,1,0,0,0]);assert.equal(freeSlots(119,0,1,5).free,0);assert.equal(freeSlots(119,0,1,6).free,1);assert.equal(freeSlots(0,0,1000,1).effective,120);
 const s=renderPeerCapacity('capacity','fresh',3);assert.equal((s.match(/data-slot=/g)||[]).length,120);assert.equal((s.match(/data-state="placed"/g)||[]).length,119);assert.equal((s.match(/data-state="remote"/g)||[]).length,1);
 const later=renderPeerCapacity('capacity','fresh',4);assert.equal((later.match(/data-state="placed"/g)||[]).length,120);assert.equal((later.match(/data-state="remote"/g)||[]).length,0);
});
test('503 paired rows and both priority p50 values remain intact, no cross-row inference',()=>{
 assert.deepEqual(reservationEvidence.map(r=>[r.render,r.before,r.after,r.highBefore,r.highAfter,r.lowBefore,r.lowAfter]),[[50,95,22,.57,.58,106,126],[370,39,.7,.59,.63,137,146]]);
 const html=renderPeerCapacity('capacity','stale',3);assert.match(html,/>5 sync intervals/);assert.match(html,/TTL 2s/);assert.match(html,/TTFT p50/);
});
