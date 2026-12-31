import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/ascend-hybrid-cow-source-ownership-fixture.json',import.meta.url)));
test('source ownership needs capture and next exact continuation',()=>{
 assert.equal(f.ownership.length,480);assert.equal(f.assertions,584);const keys=new Set();
 for(const c of f.ownership){const k=[c.scratch,c.packed,c.capture,c.continuation].join(':');assert(!keys.has(k));keys.add(k);assert.equal(c.tails.length>0,c.capture==='valid');assert.equal(Object.keys(c.owners).length>0,c.capture==='valid'&&c.continuation==='exact')}
});
test('mixed plan keeps unknown full and preserves the order; unsafe plans fall back',()=>{
 assert.equal(f.plans.length,15);
 for(const c of f.plans){assert.equal(c.base!==null,c.scenario==='normal');assert.equal(c.head!==null,['normal','reverse-only','mixed'].includes(c.scenario))}
 const c=f.plans.find(c=>c.scenario==='mixed');assert.deepEqual(c.head.flatMap(x=>x.pairs),c.pairs);assert.deepEqual(c.head.map(x=>x.pages.length),[1,2,1]);
});
test('one update consumes previous evidence, gated configuration cannot capture',()=>{
 assert.equal(f.lifecycle.length,8);
 for(const c of f.lifecycle){assert.equal(c.captured,!['pp2','kv-transfer','custom-scheduler','no-config'].includes(c.scenario));assert.equal(c.retained,c.scenario==='new-request');assert.equal(c.consumed,c.captured&&c.scenario!=='gap')}
});
