import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/sglang-private-kv-preempt-fixture.json',import.meta.url)));
test('actual Torch allocator and preempt selection: credit, actual release and reservation accounting',()=>{
assert.equal(f.rows.length,144);assert.equal(f.controls.length,80);assert.equal(f.author.length,2);assert.equal(f.gates.length,160);
let base=0,head=0,fewer=0;for(const x of f.rows){base+=+x.base.allowed;head+=+x.head.allowed;if(x.base.victims.length===2&&x.head.victims.length===1)fewer++}assert.equal(base,48);assert.equal(head,96);assert.equal(fewer,24);
for(const x of [...f.rows,...f.controls,...f.author])for(const v of ['base','head']){const z=x[v];assert.equal(z.freeAfter-z.freeBefore,z.freed.reduce((a,b)=>a+b.tokens,0));assert.equal(z.offsetBefore-z.offsetAfter,8*z.victims.length);if(!z.allowed){assert.equal(z.freeBefore,z.freeAfter);assert.equal(z.offsetBefore,z.offsetAfter);assert.equal(z.victims.length,0)}}
assert.equal(f.author[0].head.freeAfter,48);assert.equal(f.author[0].base.allowed,false);assert.equal(f.author[0].head.allowed,true);assert.equal(f.author[1].head.allowed,false);
for(const x of f.gates){const ps=x.kind==='token'?1:16,enabled=['token','paged','npu-paged'].includes(x.kind)&&!x.cp&&!x.session&&x.holds;assert.equal(x.credit,enabled?Math.max(0,Math.ceil(x.owned/ps)*ps-Math.ceil(x.protected/ps)*ps):0)}
});
