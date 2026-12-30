import test from'node:test';import assert from'node:assert/strict';import{mega}from'../src/lib/megatree-gates.mjs';
test('injected future lane cannot be selected after mask',()=>{for(let node=1;node<=8;node++){assert.equal(mega({node,fixed:false}).parent,node);assert(mega({node,fixed:true}).parent<node)}});
test('exhausted candidate count pads -1',()=>{let x=mega({mode:'exhaust',candidates:4,budget:8});assert.deepEqual(x.tokens,[0,1,2,3,-1,-1,-1,-1]);assert.equal(x.sentinels,4)});
test('without exhaustion guard duplicates synthetic tail',()=>{let x=mega({mode:'exhaust',fixed:false,candidates:4,budget:8});assert.equal(x.valid,false);assert.equal(x.sentinels,0)});
test('no exhaustion when budget <= candidates',()=>{assert.equal(mega({mode:'exhaust',candidates:8,budget:4,fixed:false}).valid,true)});
test('padded parent writes actual stride preserve rows',()=>{let x=mega({mode:'stride',fixed:true,budget:8,stride:32});assert.equal(x.wrong,0);assert.equal(x.missing,0);assert.equal(x.valid,true)});
test('old hardcoded stride corrupts padding',()=>{let x=mega({mode:'stride',fixed:false,budget:8,stride:32});assert.equal(x.wrong,8);assert.equal(x.missing,8);assert.equal(x.valid,false)});
