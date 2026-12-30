import {test} from'node:test';import assert from'node:assert/strict';
import{ropeGrid,ropePaths,ropeGuards}from'../src/lib/rope-grid.mjs';
test('HIP dtype paths preserve FP32 only on candidate after conversion; exact gate negative controls',()=>{
 for(const env of [false,true])for(const dtype of ['bf16','fp16'])for(const same of [false,true])for(const path of ropePaths){
  const old=ropeGrid({mode:'base',env,dtype,same,path}),candidate=ropeGrid({mode:'candidate',env,dtype,same,path});
  assert.equal(old.final,dtype);assert.equal(old.verdict,'eager');assert.equal(candidate.final,'fp32');assert.equal(candidate.verdict,'fused');
  assert.equal(ropeGrid({mode:'base',env,dtype,same,path,stage:0}).cache,env?'fp32':dtype);
  assert.equal(ropeGrid({mode:'candidate',env,dtype,same,path,stage:0}).cache,'fp32');
 }
 for(const gate of ropeGuards.slice(1))assert.equal(ropeGrid({mode:'candidate',gate}).verdict,'eager');
 assert.equal(ropeGrid({stage:1}).verdict,'not-judged');
});
test('CU group capacity is limited by 256, is not measured utilization',()=>{
 assert.deepEqual([ropeGrid().groupsOld,ropeGrid().groupsNew,ropeGrid().oldCapacity,ropeGrid().newCapacity],[16,176,16,176]);
 assert.equal(ropeGrid({rows:128,splits:11}).groupsNew,2816);
 assert.equal(ropeGrid({rows:128,splits:11}).newCapacity,256);
 assert.equal(ropeGrid({rows:16,splits:2}).canonicalGrid,false);
});
