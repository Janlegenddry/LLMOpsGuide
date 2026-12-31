import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/nixl-file-short-read-fixture.json',import.meta.url)));
test('fixed source FILE restore has complete logical v1 prefix and per-transfer v2 failure',()=>{
 assert.equal(f.cases.length,315);assert.equal(f.assertions,1953);
 const keys=new Set();
 for(const c of f.cases){const key=[c.mode,c.pages,c.broken,c.state].join(':');assert(!keys.has(key));keys.add(key);const incomplete=['missing','empty','short'].includes(c.state),prefix=incomplete?(c.mode.startsWith('v1')?Math.floor(c.broken/c.width):0):c.pages;
 assert.deepEqual(c.head.restored,Array.from({length:c.pages},(_,i)=>i<prefix));
 assert.deepEqual(c.head.buffers,Array.from({length:c.pages*c.width},(_,i)=>i<prefix*c.width?'complete':'untouched'));
 assert.deepEqual(c.head.metricPages,prefix?[prefix]:[]);assert.deepEqual(c.head.xferCalls,prefix?[prefix*c.width]:[]);
 assert.equal(c.head.existsPages,['missing','empty'].includes(c.state)?Math.floor(c.broken/c.width):c.pages);
 if(c.state==='short')assert.equal(c.base.buffers[c.broken],'partial');
 }
});
test('MHA V truncation leaves first logical pair and no part of the second',()=>{
 const c=f.cases.find(c=>c.mode==='v1-mha'&&c.pages===3&&c.broken===3&&c.state==='short');
 assert.deepEqual(c.base.restored,[true,true,true]);assert.deepEqual(c.head.restored,[true,false,false]);assert.deepEqual(c.head.buffers,['complete','complete','untouched','untouched','untouched','untouched']);
});
