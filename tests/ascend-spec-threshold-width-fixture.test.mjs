import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/ascend-spec-threshold-width-fixture.json',import.meta.url)));
test('fixed-source waiting controls preserve candidate declared width and old distinct failure types',()=>{
 assert.equal(f.waiting.length,1008);assert.equal(f.assertions,2856);
 for(const s of ['recompute','dyntra_lb'])for(const v of ['base','head','release']){
 const a=f.waiting.map(c=>c[s][v]);assert.equal(a.filter(x=>x[5]==='assert').length,v==='head'||s==='dyntra_lb'?0:84);assert.equal(a.filter(x=>x[5]==='scheduled'&&x[3]>0&&x[2]!==1+x[3]).length,v==='head'||s==='recompute'?0:84);
 }
 const c=f.waiting.find(c=>c.k===3&&c.threshold===2&&c.budget===8&&c.helper===null&&c.variant==='decode');assert.deepEqual(c.recompute.release,[4,2,2,0,true,'assert']);assert.deepEqual(c.dyntra_lb.release,[4,2,2,3,true,'scheduled']);assert.deepEqual(c.recompute.head,[4,4,4,3,true,'scheduled']);
 const d=f.waiting.find(c=>c.k===3&&c.threshold===2&&c.budget===8&&c.helper===2&&c.variant==='decode');assert.deepEqual(d.recompute.head,[4,4,1,0,false,'scheduled']);assert.deepEqual(d.dyntra_lb.head,[4,4,1,0,false,'scheduled']);
});
test('true running budget remains independent of long prefill threshold',()=>{
 assert.equal(f.running.length,140);
 for(const c of f.running)for(const s of ['recompute','dyntra_lb'])for(const v of ['base','head','release']){const x=c[s][v];assert.equal(x[2],Math.min(c.pending,Math.max(0,x[1]-1)));if(v==='head'&&c.pending)assert.equal(x[0],1+c.pending)}
 const c=f.running.find(c=>c.pending===3&&c.threshold===2&&c.budget===8);assert.deepEqual(c.recompute.release,[2,2,1]);assert.deepEqual(c.recompute.head,[4,4,3]);
 const d=f.running.find(c=>c.pending===3&&c.threshold===2&&c.budget===2);assert.deepEqual(d.recompute.head,[4,2,1]);
});
