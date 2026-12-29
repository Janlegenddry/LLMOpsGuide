import test from'node:test';import assert from'node:assert/strict';
import{swaCases,c2Cases,packedCases,slotResult,packedState,batchState,renderIdle}from'../src/lib/ascend-idle-walkthrough.ts';
const s=id=>swaCases.find(x=>x.id===id),c=id=>c2Cases.find(x=>x.id===id),p=id=>packedCases.find(x=>x.id===id);
test('pinned CPU SWA broadcast, short shape, PAD tail, full dirty producer boundary',()=>{
 let a=slotResult(s('one'),'old'),b=slotResult(s('one'),'candidate');assert.equal(a.valid,512);assert.equal(a.dirty,511);assert(a.flat.every(x=>x===130));assert.equal(b.valid,1);assert.equal(b.pad,511);assert.deepEqual(b.coords[0],[2,2]);assert.deepEqual(b.coords[1],[-1,-1]);
 for(const id of ['three','empty'])assert(slotResult(s(id),'old').failure);
 b=slotResult(s('three'),'candidate');assert.deepEqual(b.flat.slice(0,3),[130,131,132]);assert.equal(b.pad,509);
 assert.equal(slotResult(s('empty'),'candidate').pad,512);
 for(const v of ['old','candidate']){assert.equal(slotResult(s('full'),v).valid,512);assert.equal(slotResult(s('full'),v).dirty,0);assert.equal(slotResult(s('dirty'),v).dirty,511);assert.equal(slotResult(s('clean'),v).pad,511);}
});
test('C2 in-place shape failure and short positions clamp in candidate',()=>{
 for(const id of ['pad-one','short-pos','zero'])assert(slotResult(c(id),'old').failure);
 assert.equal(slotResult(c('pad-one'),'candidate').pad,512);
 let x=slotResult(c('short-pos'),'candidate');assert.equal(x.flat[0],65);assert.deepEqual(x.coords[0],[1,1]);assert.equal(x.pad,511);assert.equal(slotResult(c('zero'),'candidate').pad,512);
});
test('packed source mask domain arithmetic, no simulated memory loads',()=>{
 let x=packedState(p('p-one'));assert.equal(x.oldSlotOob,511);assert.equal(x.newReads,1);assert.equal(x.plannedPad,511);
 x=packedState(p('p-short'));assert.equal(x.oldSlotOob,509);assert.equal(x.oldPosOob,511);assert.equal(x.bounded,1);assert.equal(x.newReads,1);
 x=packedState(p('p-empty'));assert.equal(x.oldSlotOob,512);assert.equal(x.bounded,0);assert.equal(x.newReads,0);assert.equal(x.plannedPad,512);
});
test('source batch shape and repeat storage identity; exact grid cell count',()=>{
 let a=batchState(3),b=batchState(4);assert.deepEqual(a.heads,[130,260]);assert.deepEqual(b.heads,[132,264]);assert.deepEqual(b.coords,[[2,4],[4,8]]);assert.deepEqual(b.oldCoordShape,[2,1,2]);assert.deepEqual(b.newCoordShape,[2,512,2]);assert.equal(b.sharedStorage,true);assert.equal(b.padPerGroup,511);
 let html=renderIdle('swa','one',5);assert.equal((html.match(/<rect /g)||[]).length,1024);assert.match(html,/data-pad="511" data-dirty="0" data-valid="1"/);assert.match(html,/data-pad="0" data-dirty="511" data-valid="512"/);
 assert.match(renderIdle('packed','p-one',5),/data-slot-oob="511"/);assert.match(renderIdle('buffer','batch',5),/data-shares-memory="true"/);
});
