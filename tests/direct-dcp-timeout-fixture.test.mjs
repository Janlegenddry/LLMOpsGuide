import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/direct-dcp-timeout-fixture.json',import.meta.url)));
test('exact Python ns parsing preserves bigint and error boundary',()=>{
 assert.equal(f.cases.length,81);assert.equal(f.assertions,162);
 for(const c of f.cases){const sec=c.override!==null?c.override:c.distributed===null?600:Math.trunc(c.distributed);const ns=BigInt(sec)*1000000000n,err=ns<=0n||ns>=2n**63n;assert.equal(c.error,err);assert.equal(c.ns,err?null:String(ns))}
});
test('compiled wait method with CPU stubs reports peer and epoch without declaring missing peer success',()=>{
 assert.equal(f.waits.length,189);assert.equal(f.waitAssertions,774);assert.equal(f.waits.filter(c=>c.reports.length>0).length,132);
 for(const c of f.waits){assert.equal(c.completed,!c.arrivals.includes(-1));for(const r of c.reports){assert(r.tick>=c.deadline);assert.equal(r.epoch,c.epoch);assert(r.source>=0&&r.source<c.world)}}
 const c=f.waits.find(c=>c.world===2&&c.epoch===2&&c.deadline===6&&c.pattern===4);assert.deepEqual(c.reports,[{tick:6,source:0,epoch:2},{tick:10,source:1,epoch:2}]);assert(c.completed);
 const missing=f.waits.find(c=>c.world===2&&c.epoch===2&&c.deadline===6&&c.pattern===3);assert.equal(missing.completed,false);
});
