import test from'node:test';import assert from'node:assert/strict';import{round}from'../src/lib/llada-self-spec.mjs';
test('first rejection discards suffix',()=>{let r=round({width:8,reject:3});assert.equal(r.accepted,2);assert.equal(r.discarded,4);assert.equal(r.pending,'residual');assert.equal(r.committed,3)});
test('full accept emits bonus',()=>{let r=round({width:8,reject:0});assert.equal(r.accepted,7);assert.equal(r.committed,8);assert.equal(r.pending,'AR bonus')});
test('W4 last pending excludes from accepted',()=>{let r=round({width:4,reject:0,bonus:false});assert.equal(r.accepted,3);assert.equal(r.committed,4);assert.equal(r.pending,'accepted-last-pending')});
test('greedy bypasses TVCE',()=>{assert.equal(round({mode:'greedy',topK:1}).head,false);assert.equal(round({mode:'greedy',topK:20}).passed,false)});
test('single request sampled top k gate',()=>{assert.equal(round({topK:8}).passed,false);assert.equal(round({topK:20}).passed,true)});
test('seed invalid batched',()=>{assert.equal(round({mode:'batched',seed:true}).passed,false)});
test('unsupported and identity gate',()=>{assert.equal(round({unsupported:true}).committed,0);assert.equal(round({identity:false}).committed,0)});
