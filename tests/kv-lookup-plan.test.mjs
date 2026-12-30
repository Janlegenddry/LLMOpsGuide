import test from'node:test';import assert from'node:assert/strict';import{plan}from'../src/lib/kv-lookup-plan.mjs';
test('56K hit 16K capacity early caps 896 to256 keys',()=>{const x=plan();assert.equal(x.keys,896);assert.equal(x.cap,256);assert.equal(x.lookup,256);assert.equal(x.reuseTokens,16384)});
test('unbounded probe still can only reuse16K',()=>{let x=plan({bounded:false});assert.equal(x.lookup,896);assert.equal(x.reuseTokens,16384);assert.equal(x.noSpace,true)});
test('capacity is not free slots, dynamic NoSpace remains',()=>{let x=plan({free:8});assert.equal(x.lookup,256);assert.equal(x.commit,128);assert.equal(x.noSpace,true)});
test('serial below 12, parts at most ceil per policy',()=>{assert.equal(plan({paths:11}).parts,1);assert.equal(plan({paths:12}).parts,2);assert.equal(plan({paths:56}).parts,8)});
test('uneven partition covers every original index once',()=>{for(const paths of[0,1,11,12,25,56,64])for(const threads of[1,2,4,8]){let a=plan({paths,threads});assert.deepEqual(a.shards.flatMap(([s,e])=>Array.from({length:e-s},(_,i)=>i+s)),Array.from({length:paths},(_,i)=>i))}});
