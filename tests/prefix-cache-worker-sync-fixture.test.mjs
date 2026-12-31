import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/prefix-cache-worker-sync-fixture.json',import.meta.url)));
test('real config guard/control and consensus simulation distinguish shared and independent copies',()=>{
 assert.equal(f.cases.length,160);assert.equal(f.assertions,609);
 assert.equal(f.cases.filter(x=>!x.modelFailed&&x.base.core!==x.base.workers.every(Boolean)).length,12);
 assert.equal(f.cases.filter(x=>!x.modelFailed&&x.head.core!==x.head.workers.every(Boolean)).length,0);
 for(const x of f.cases){if(x.modelFailed){assert.equal(x.head.scheduler,null);assert.deepEqual(x.head.rpc,[]);continue}assert.equal(x.head.core,x.coreBefore&&x.afterWorkers.every(Boolean));assert.equal(x.head.scheduler,x.head.core);if(x.coreBefore&&!x.afterWorkers.every(Boolean)){assert.deepEqual(x.head.rpc,['prefix_caching_enabled','disable_prefix_caching']);assert(x.head.workers.every(v=>!v))}else if(!x.coreBefore){assert.deepEqual(x.head.rpc,[])}else assert.deepEqual(x.head.rpc,['prefix_caching_enabled'])}
 const c=f.cases.find(c=>c.n===2&&c.topology==='mp'&&c.initial&&c.bi&&!c.hybrid&&c.pattern==='first-triton');assert.deepEqual(c.afterWorkers,[false,true]);assert.equal(c.base.scheduler,true);assert.equal(c.head.scheduler,false);assert.deepEqual(c.head.workers,[false,false]);
});
