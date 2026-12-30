import test from'node:test';import assert from'node:assert/strict';import{workspace}from'../src/lib/moe-pd-workspace.mjs';
test('fixed exact role workspace memory',()=>{assert.equal(workspace({role:'decode'}).bytes,136331520);assert.equal(workspace({staging:2048}).bytes,167903744);assert.equal(workspace({staging:4096}).bytes,293732864);assert.equal(workspace({staging:0}).bytes,545391104)});
test('uneven prefill split keeps row count order',()=>{assert.deepEqual(workspace().parts,[[850,2424,4096,372],[0,0,2458,0]])});
test('decode uses total cap across four ranks',()=>{assert.deepEqual(workspace({role:'decode',sizes:[4100,10,0,0]}).parts,[[2038,10,0,0],[2038,0,0,0],[24,0,0,0]])});
test('balanced prefill 4096 across ranks split 2048',()=>{assert.deepEqual(workspace({sizes:[4096,4096,4096,4096]}).parts,[[2048,2048,2048,2048],[2048,2048,2048,2048]])});
test('mixed, role switch, topology and cached weight guard',()=>{for(const x of[{role:'mixed'},{switchRole:true},{topology:'tp8'},{cached:true},{weightGood:false}])assert.equal(workspace(x).eligible,false)});
test('0 rows across ranks do not create an invalid split',()=>{assert.deepEqual(workspace({sizes:[0,0,0,0]}).parts,[[0,0,0,0]])});
