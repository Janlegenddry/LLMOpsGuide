import{test}from'node:test';import assert from'node:assert/strict';import{densePairs,rankWindow,blockAdmission,prefillGate,readinessCases,toyRankModes}from'../src/lib/eqt-model.mjs';
test('equal token total and prefix summary can conceal large paired attention difference',()=>{
 const a=densePairs(1024,250000)+densePairs(7168,4000),b=densePairs(7168,250000)+densePairs(1024,4000);
 assert.equal(b-a,1511424000n);assert.equal(densePairs(8192,250000)-densePairs(8192,4000),2015232000n);
 assert.deepEqual(rankWindow(toyRankModes.token),{step:900,waiting:[0,780,780,780,780,780,780,780],total:5460,rankMs:7200});
 assert(Math.abs(rankWindow(toyRankModes.time).total-.44)<1e-9)
});
test('block admission whole remainder, grid bisection, progress floor, and KV rollback',()=>{
 const x={remaining:8192,intercept:54,slope:.10327,target:200};assert.equal(blockAdmission(x).tokens,1408);assert.equal(blockAdmission({...x,target:206.02}).tokens,1472);
 assert.equal(blockAdmission({...x,remaining:31}).tokens,31);assert.equal(blockAdmission({...x,target:40}).reason,'progress-floor');assert.equal(blockAdmission({...x,target:40,already:true}).tokens,0);assert.equal(blockAdmission({...x,kvAvailable:false}).reason,'kv-rollback');
});
test('deferral uses fit per rank, not aggregate queued work; wait limit and no-decode override',()=>{
 const a=prefillGate(readinessCases.concentrated),b=prefillGate(readinessCases.spread);assert.equal(a.sum,b.sum);assert.equal(a.fit,1200);assert.equal(b.fit,2400);assert.equal(a.threshold,2280);assert.equal(a.decision,'decode');assert.equal(b.decision,'prefill');
 assert.equal(prefillGate(readinessCases.concentrated,{waited:5}).reason,'wait limit expired');assert.equal(prefillGate(readinessCases.concentrated,{decode:false}).reason,'no decode');
 assert.equal(prefillGate(readinessCases.empty,{decode:false}).decision,'idle');assert.equal(prefillGate(readinessCases.fuller).fit,2320)
});
