import test from'node:test';import assert from'node:assert/strict';import{drainFrame,drainCases}from'../src/lib/mooncake-tcp-drain.mjs';
test('late receive old returns before slice terminal; candidate waits',()=>{const a=drainFrame('late',1),b=drainFrame('late',2);assert(a.oldReturned&&!a.newReturned&&a.oldRisk&&!a.newRisk);assert.equal(a.aDone,1);assert(b.newReturned&&b.newSafe&&b.aDone===2&&b.bDone)});
test('stalled executor does not have a second fake deadline',()=>{const a=drainFrame('stalled',3);assert(a.oldReturned&&!a.newReturned&&!a.newSafe&&a.cancel);assert.equal(a.aDone,1)});
test('stale epoch cancel cannot touch new B fixture',()=>{const a=drainFrame('epoch',2);assert.match(a.lane,/e8保留/);assert(a.bDone&&a.newReturned)});
test('normal path does not seal batch',()=>{const a=drainFrame('normal',3);assert(a.newReturned&&a.oldReturned&&!a.cancel&&!a.oldRisk);assert.equal(drainCases.length,4);assert.throws(()=>drainFrame('invalid',0))});
