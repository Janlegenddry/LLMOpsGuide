import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync(new URL('../src/lib/mooncake-bootstrap-fixture.json',import.meta.url)));
test('actual sampled proxy registration comparison preserves invalid ready and persistent negative controls',()=>{
 assert.equal(rows.length,59);
 const first=rows.slice(0,54),extra=rows.slice(54);
 assert.equal(new Set(rows.map(x=>[x.base.health,x.base.query,x.base.prefillers].join('|'))).size,59);
 for(const [k,expected]of [['base',[6,12,36]],['head',[36,6,12]]]){
  const a=first.map(x=>x[k]);
  assert.deepEqual([a.filter(x=>x.after===200&&x.contiguous).length,a.filter(x=>x.after===200&&!x.contiguous).length,a.filter(x=>x.after===503).length],expected);
  for(const x of rows.map(y=>y[k])){
   assert.equal(x.before,503);assert.equal(x.ready,x.after===200);
   assert.deepEqual(x.timeline.filter(e=>e[1]!=='sleep'),x.trace);assert.deepEqual(x.timeline.filter(e=>e[1]==='sleep').map(e=>e[2]),x.delays);
   if(x.contiguous)assert.ok(x.registered.every(r=>Object.keys(r).length>0));
   if(x.query==='sparse')assert.ok(x.route.some(y=>y.error==='KeyError'));
  }
 }
 assert.deepEqual(extra.map(x=>[x.base.after,x.head.after]),[[503,503],[200,503],[503,503],[503,503],[200,200]]);
 assert.equal(extra[1].base.sizes[0],0);assert.equal(extra[1].head.outcome,'Bound');
 assert.ok(extra[0].head.delays.every(x=>x===1));assert.equal(extra[4].head.contiguous,false);
});
