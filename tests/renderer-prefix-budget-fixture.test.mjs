import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/renderer-prefix-budget-fixture.json',import.meta.url)));
test('exact renderer cache source with BPE: oversize admission, retained membership and token budget',()=>{
assert.equal(f.rows.length,96);let overBase=0,overHead=0,encodes=0;for(const x of f.rows){for(const v of ['base','head']){let previous=[],before=0;for(const [i,s]of x[v].entries()){encodes++;assert.equal(s.before,before);assert.equal(s.retained,s.entries.reduce((a,e)=>a+e.ids,0));assert(s.enabled);assert(s.batchChars<=x.requests[i].chars);assert.equal(s.verifyChars,x.verify?x.requests[i].chars:0);if(s.retained>x.budget){if(v==='base')overBase++;else overHead++}if(v==='head' && x.requests[i].ids>x.budget){assert.equal(s.inserted,false);assert.equal(s.retained,before);assert.deepEqual(s.entries.map(e=>e.entry).sort(),previous.map(e=>e.entry).sort())}before=s.retained;previous=s.entries}}}
assert.equal(encodes,1152);assert.equal(overBase,168);assert.equal(overHead,0);assert.equal(f.gates.length,16);for(const g of f.gates)assert.equal(g.created,g.cap>0&&!g.strip&&!g.split);
});
