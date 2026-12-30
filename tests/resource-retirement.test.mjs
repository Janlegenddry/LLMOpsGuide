import test from 'node:test';import assert from 'node:assert/strict';import{retirementCases,retirementFrame}from'../src/lib/resource-retirement.mjs';
test('all retirement cases stop new work, preserve ownership before proof and distinguish eligible release from unknown',()=>{
 for(const c of retirementCases){
  assert.equal(retirementFrame(c.id,0).admission,'open');
  for(const step of [1,2]){const f=retirementFrame(c.id,step);assert.equal(f.admission,'stopped');assert.equal(f.controlled,'retained')}
  const last=retirementFrame(c.id,3);assert.equal(last.controlled,c.terminal==='done'?'eligible':'quarantine');assert.equal(last.pending,c.terminal==='done'?0:c.pending);
 }
});
test('direct early release is disallowed when initial in-flight exists; non-terminal failed transfer does not become safe',()=>{
 assert.equal(retirementFrame('cuda-running',3).direct,'blocked');assert.equal(retirementFrame('cuda-idle',3).direct,'eligible');
 for(const id of ['nixl-stuck','nixl-error']){const f=retirementFrame(id,3);assert.equal(f.controlled,'quarantine');assert.equal(f.proof,'终态未知')}
 assert.throws(()=>retirementFrame('unknown',3));assert.throws(()=>retirementFrame('cuda-idle',4));
});
