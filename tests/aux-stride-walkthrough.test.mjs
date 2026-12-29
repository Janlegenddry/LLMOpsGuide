import test from 'node:test';import assert from 'node:assert/strict';
import {auxCases,simulateAux,renderAux} from '../src/lib/aux-stride-walkthrough.ts';
const get=id=>auxCases.find(c=>c.id===id);
test('64B source into 128B D rows: old falls back to 64, candidate registers 128; exact bytes unchanged elsewhere',()=>{
 const a=simulateAux(get('hidden'),'old'),b=simulateAux(get('hidden'),'candidate');
 assert.equal(a.gate,'pass');assert.equal(a.remoteStride,null);assert.equal(a.offset,64);assert.equal(a.neighborChanged,64);assert.equal(a.targetChanged,0);assert.deepEqual(a.changed,Array.from({length:64},(_,i)=>i+64));
 assert.equal(b.remoteStride,128);assert.equal(b.offset,128);assert.equal(b.neighborChanged,0);assert.equal(b.targetChanged,64);assert.equal(b.tailUnwritten,64);
 assert(b.after.slice(0,128).every(x=>x===0xA0));assert(b.after.slice(128,192).every(x=>x===0xC7));assert(b.after.slice(192,256).every(x=>x===0xB1));assert(a.after.slice(128).every(x=>x===0xB1));
});
test('same-width positive control, ordinary and reverse hidden invalid, no-size compatibility is unknown',()=>{
 for(const v of ['old','candidate']){
  let x=simulateAux(get('equal'),v);assert.equal(x.offset,64);assert.equal(x.neighborChanged,0);assert.equal(x.targetChanged,64);assert.equal(x.tailUnwritten,0);
  for(const id of ['ordinary','reverse']){x=simulateAux(get(id),v);assert.equal(x.gate,'reject');assert.equal(x.offset,null);assert.deepEqual(x.before,x.after);assert.equal(x.changed.length,0)}
  x=simulateAux(get('legacy'),v);assert.equal(x.gate,'unknown');assert.equal(x.registered,false);assert.equal(x.offset,64);assert.equal(x.neighborChanged,64)
 }
});
test('render step distinguishes planned destination from actual write and preserves all original tail bytes',()=>{
 const p=renderAux(get('hidden'),2),w=renderAux(get('hidden'),4);
 assert.match(p,/slot1 × 64B = 64B/);assert.match(p,/slot1 × 128B = 128B/);assert.match(p,/as-plan/);assert(!p.includes('as-written'));assert.match(w,/data-neighbor-changed="64" data-target-changed="0"/);assert.match(w,/data-neighbor-changed="0" data-target-changed="64" data-tail="64"/);assert.match(w,/data-offset="192" data-value="B1" data-written="false"/);
});
