import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/vllm-parser-error-coverage-fixture.json',import.meta.url)));
test('real registry control preserves unit-specific counts and unregistered versus zero outcomes',()=>{
 assert.equal(f.cases.length,108);assert.equal(f.assertions,18468);
 const keys=new Set();
 for(const c of f.cases){const key=[c.request,c.stream,c.repeats,c.pattern].join(':');assert(!keys.has(key));keys.add(key);assert.equal(c.events.length,c.repeats);assert.deepEqual(c.base,c.release);
 for(let i=0;i<c.events.length;i++){const events=c.events.slice(0,i+1),count=k=>events.filter(e=>e===k).length;const tool=count('tool'),no=count('no_tool')+count('swallow'),error=count('raise');
 assert.deepEqual(c.release.states[i],{counts:{tool_call:tool,no_tool_call:no+error,error:null},raised:error});assert.deepEqual(c.head.states[i],{counts:{tool_call:tool,no_tool_call:no,error},raised:error});assert.equal(c.release.series,12);assert.equal(c.head.series,18);
 }}
});
test('real Hermes nonstream internal exception does not appear as candidate outer error',()=>{
 assert.equal(f.hermes.length,12);
 for(const r of f.hermes){const bad=['bad-json','missing-name'].includes(r.name);assert.equal(r.log,bad?1:0);assert.equal(r.tool,r.name==='valid');assert.equal(r.counts.error,r.version==='head'?0:null)}
 const end=f.hermes.filter(r=>r.name==='missing-name');for(const r of end)assert.deepEqual(r.counts,{tool_call:1,no_tool_call:3,error:r.version==='head'?0:null});
});
