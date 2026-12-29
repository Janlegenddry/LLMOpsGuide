import test from 'node:test';import assert from 'node:assert/strict';import{intentCases,graphState,dpState,dtypeBytes,authorMetrics,fixtureIntent,renderSimulator}from'../src/lib/sglang-simulator-walkthrough.ts';
test('Graph priority same as fixed extracted function and logical dtype mapping',()=>{
 assert.deepEqual(intentCases.map(x=>graphState(x).enabled),[true,false,true,true,false,true]);
 assert.deepEqual(intentCases.map(x=>graphState(x).level),[1,0,1,2,4,1]);
 assert.deepEqual(dtypeBytes,{bfloat16:2,fp8_e4m3:1,fp8_e5m2:1,nvfp4:.5});
 assert.deepEqual(fixtureIntent[2],['moe_a2a_backend','none（Waterfill开）','deepep（有效）','none']);
 assert.match(renderSimulator('intent','fixture',5),/EP=TP=8/);
 assert.match(renderSimulator('intent','fp4',5),/16 B vs 4 B/);
});
test('DP count and historical work preserve peak and idle ranks; draft width does not duplicate requests',()=>{
 const a=dpState('balanced'),b=dpState('skewed'),c=dpState('draft1');
 assert.deepEqual(a.count,[2,2,2,2]);assert.deepEqual(b.count,[8,0,0,0]);assert.deepEqual(a.work,[200,200,200,200]);assert.deepEqual(b.work,[800,0,0,0]);assert.deepEqual(a.vector,[8,2,800,200,8,1]);assert.deepEqual(b.vector,[8,8,800,800,8,1]);assert.deepEqual(c.vector,b.vector);assert.equal(b.width,4);assert.equal(c.width,1);
 assert.equal((renderSimulator('dp','skewed',5).match(/data-request=/g)||[]).length,8);
});
test('reported held-out model errors exact; mismatch never implies production admission',()=>{
 assert.deepEqual(authorMetrics.map(m=>m.requestNext),[3.62,5.45,8.58]);
 for(const m of authorMetrics)assert(Math.abs(Math.abs(m.next/m.gpu-1)*100-m.meanNext)<.02);
 for(const id of ['device','load','phase'])assert.match(renderSimulator('calibration',id,5),/data-order-eligible="false"/);
 assert.match(renderSimulator('calibration','matched',5),/data-order-eligible="true"/);
});
