import test from 'node:test';import assert from 'node:assert/strict';import{striped,cohort,split,localMulti,prefixState,localityState,serviceCases,serviceState,sourceExperiment,expectedSeven,renderHiCachePlacement}from'../src/lib/hicache-placement-walkthrough.ts';
test('formal batch_exists teaching cases: count objects separately from first hole',()=>{
 for(const [pages,lost,expected]of [[striped,['B'],[0,16,24]],[cohort,['B'],[8,16,24]],[split,['B'],[0,7,8]],[localMulti,['A2'],[0,6,8]]]){const s=prefixState(pages,new Set(lost));assert.deepEqual([s.prefix,s.alive,s.total],expected);assert.equal(new Set(s.objects.map(x=>x.page+x.type)).size,s.total)}
 for(const p of [striped,cohort])assert.equal(prefixState(p,new Set()).prefix,12);
 assert.equal((renderHiCachePlacement('prefix','compare',5).match(/data-object=/g)||[]).length,48);
 assert.equal((renderHiCachePlacement('prefix','compare',5).match(/data-prefix-page="true"/g)||[]).length,8);
});
test('host priority, per-key synthetic residues, capacity and explicit preference; unknown branch not guessed',()=>{
 assert.deepEqual(localityState('host').placements.map(x=>x.chosen),['A1','A2','A2','A1']);
 assert.deepEqual(localityState('overflow').placements.map(x=>x.chosen),['A1','A2','C1','C1']);
 assert.deepEqual(localityState('preferred').placements.map(x=>x.chosen),['C1','C1','C1','C1']);
 for(const id of ['replicas','unknown']){const s=localityState(id);assert(!s.active);assert(s.placements.every(x=>x.chosen===null));assert.deepEqual(s.remaining,s.capacities)}
});
test('read/recompute/terminal/SLO independent; author ratios are not service qualification',()=>{
 assert.deepEqual(serviceCases.map(c=>serviceState(c).qualified),[true,true,false,false,false]);
 assert.deepEqual(serviceCases.map(c=>serviceState(c).recomputed),[12,4,12,0,0]);
 assert.deepEqual(sourceExperiment.map(x=>x.prefix),[0,39.5]);assert.deepEqual(sourceExperiment.map(x=>x.sessions),[0,17]);assert.equal((expectedSeven*100).toFixed(4),'26.8992');
});
