import test from 'node:test';import assert from 'node:assert/strict';import{ownerCases,ownerState,triggerState,reuseState,renderAscendWriteback}from'../src/lib/ascend-writeback-walkthrough.ts';
test('exact five fixed-source group splits: physical, nonuniform descriptors, sparse owner and MTP',()=>{
 const all=ownerCases.map(ownerState);
 assert.deepEqual(all[0].old.map(r=>r.desc.length),[7,0]);assert.deepEqual(all[0].candidate.map(r=>r.desc.length),[3,4]);
 assert.deepEqual(all.map(s=>s.candidate.map(r=>[r.rank,r.start,r.end])),[[[0,0,3],[1,3,7]],[[0,0,3]],[[1,0,6]],[[0,0,1],[1,1,3],[2,3,7]],[[1,0,7]]]);
 for(const s of all){assert.deepEqual(s.candidate.flatMap(r=>r.desc),Array.from({length:s.total},(_,i)=>i));assert(s.candidate.every(r=>r.desc.length>0));assert.deepEqual(s.putKeys,s.probeKeys)}
 assert.deepEqual(all[1].oldKeys,['demo@pp_rank:0','demo@pp_rank:1']);assert.deepEqual(all[1].putKeys,['demo@pp_rank:0']);assert.deepEqual(all[2].putKeys,['demo@pp_rank:1']);
 assert.match(renderAscendWriteback('ownership','main',5),/data-old="7,0" data-candidate="3,4"/);
});
test('author trigger observations are exact, not a threshold rule',()=>{
 assert.deepEqual(['1151','1152','1153','1167'].map(id=>triggerState(id).put),[false,false,false,true]);
 assert.equal(triggerState('1167').keys.length,2);assert.equal(triggerState('1153').keys.length,0);
 assert.match(renderAscendWriteback('trigger','1152',5),/无PUT/);
});
test('write success and existence do not imply second request readback or qualification',()=>{
 const layer=reuseState('layerwise'),bulk=reuseState('bulk');assert.equal(layer.found.length,0);assert.equal(layer.ownPrefix,1152);assert.deepEqual(bulk.found,['whole-g1-r0','whole-g1-r1']);assert(!bulk.matched&&!bulk.get);assert(reuseState('exists').matched&&!reuseState('exists').get);assert(reuseState('terminal').get&&!reuseState('terminal').terminal);assert(reuseState('positive').qualified);
 for(const id of ['layerwise','bulk','exists','terminal'])assert(!reuseState(id).qualified,id);
});
