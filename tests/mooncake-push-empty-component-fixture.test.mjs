import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/mooncake-push-empty-component-fixture.json',import.meta.url)));
const decode=c=>({mode:c[0],shape:c[1],heads:c[2],order:c[3],api:c[4],reject:c[5],base:f.results[c[6]],head:f.results[c[7]]});
test('real NumPy range controls preserve valid bytes, never emit zero in the candidate',()=>{
 assert.equal(f.cases.length,1440);assert.equal(f.assertions,3224);assert.equal(f.results.length,68);
 let oldZero=0,newZero=0;const a=f.cases.map(decode);for(const c of a){for(const w of c.base.calls)if(w.lengths)oldZero+=w.lengths.filter(n=>n===0).length;for(const w of c.head.calls)if(w.lengths)newZero+=w.lengths.filter(n=>n===0).length;if(c.shape==='local-empty'||c.shape==='remote-empty'){if(c.mode!=='nhd-mismatch')assert.equal(c.head.error,'P/D cache slice lengths differ')}if(!c.base.error&&!c.head.error){const total=v=>c[v].calls.flatMap(w=>w.lengths??[]).reduce((a,b)=>a+b,0);assert.equal(total('base'),total('head'))}}
 assert.equal(oldZero,720);assert.equal(newZero,0);
 const c=a.find(c=>c.mode==='mla'&&c.shape==='mixed'&&c.heads==='positive'&&c.order==='permuted'&&c.api==='array'&&c.reject);assert.deepEqual(c.base.calls[1].lengths,[16,16,16,0,0,0]);assert.deepEqual(c.head.calls[1].lengths,[16,16,16]);assert(c.base.error);assert.equal(c.head.error,null);
 const d=a.find(c=>c.mode==='mla'&&c.shape==='all-empty'&&c.heads==='positive'&&c.order==='permuted'&&c.api==='array'&&!c.reject);assert.deepEqual(d.head.calls,[{event:'synchronize'}]);
});
test('uint64 addresses above 2^63 stay exact decimal strings',()=>{
 assert.equal(f.high.length,4);
 for(const c of f.high){const w=c.calls.find(x=>x.api);assert.equal(w.src[0],String(2n**63n+1000n+128n));assert.equal(w.dst[0],String(2n**63n+3000n+7n*96n));assert.deepEqual(w.lengths,c.version==='base'?[64,64,64,0,0,0]:[64,64,64]);}
});
