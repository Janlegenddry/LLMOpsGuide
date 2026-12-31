import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const f=JSON.parse(readFileSync(new URL('../src/lib/hicache-registration-fixture.json',import.meta.url)));
test('fixed source registration matrix preserves normal alignment, failures and single registration controls',()=>{
 assert.equal(f.registrations.length,48);
 for(const [k,ex]of [['base',[34,8,6]],['head',[44,0,4]]]){
  const a=f.registrations.map(r=>r[k]);assert.deepEqual([a.filter(x=>!x.error&&x.aligned).length,a.filter(x=>!x.error&&!x.aligned).length,a.filter(x=>x.error).length],ex);
 }
 for(const r of f.registrations){for(const k of ['base','head']){const z=r[k];if(!z.error){let next=0;for(const [o,s]of z.ranges){assert.equal(o,next);assert(s>0);next+=s}assert.equal(z.total,r.huge?Math.ceil(r.total/r.huge)*r.huge:r.total)}}}
});
test('all 432 valid staged rows preserve source page coverage and no candidate cross, with explicit negative range controls',()=>{
 assert.equal(f.batches.length,432);assert.equal(f.batches.filter(x=>x.baseCross.length).length,114);assert.equal(f.batches.filter(x=>x.headCross.length).length,0);
 for(const r of f.batches)for(const k of ['base','head']){let pos=0;for(const [a,b]of r[k]){assert.equal(a,pos);assert(b>a&&b-a<=r.capacity);pos=b}assert.equal(pos,r.pages.length)}
 assert.deepEqual(f.negative.filter(x=>x.error).map(x=>x.name),['wrong-length','misaligned-offset','misaligned-chunk','capacity-zero']);assert.deepEqual(f.range_controls.map(x=>Boolean(x.cross.length)),[false,false,true,true,true]);
});
