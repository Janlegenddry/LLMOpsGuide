import test from 'node:test';import assert from 'node:assert/strict';
import {simulateSpecBudget,roundTier,renderSpecBoard,strategies} from '../src/lib/spec-verify-budget-lab.ts';
test('k+1 logical rows and local→shared max tier distinguish one-rank pruning from global tier drop',()=>{
 assert.equal(roundTier(3),4);assert.equal(roundTier(5),8);assert.throws(()=>roundTier(9));
 const full=simulateSpecBudget('full'),one=simulateSpecBudget('trim-b'),both=simulateSpecBudget('trim-both');
 assert.deepEqual(full.ranks.map(r=>r.logical),[5,5]);assert.deepEqual(one.ranks.map(r=>r.logical),[5,3]);assert.deepEqual(one.ranks.map(r=>r.tier),[8,4]);
 assert.deepEqual([full.logical,one.logical,both.logical],[10,8,6]);assert.deepEqual([full.executed,one.executed,both.executed],[16,16,8]);assert.deepEqual([full.padded,one.padded,both.padded],[6,8,2]);
 assert.deepEqual([full.verify,one.verify,both.verify],[20,20,12]);assert.deepEqual([full.outputs,one.outputs,both.outputs],[6,6,5]);assert.deepEqual([full.total,one.total,both.total],[30,30,22]);assert(both.throughput>full.throughput);
});
test('High acceptance negative control: smaller graph tier can still reduce effective token throughput',()=>{
 const full=simulateSpecBudget('full',4,4),one=simulateSpecBudget('trim-b',4,4),both=simulateSpecBudget('trim-both',4,4);
 assert.deepEqual([full.outputs,one.outputs,both.outputs],[10,8,6]);assert(both.total<full.total);assert(both.throughput<full.throughput);assert(one.throughput<full.throughput);
 assert.deepEqual(full.ranks.map(r=>r.extra),['bonus','bonus']);assert.deepEqual(simulateSpecBudget('full').ranks.map(r=>r.extra),['correction','correction']);
});
test('Conserves logical rows, padding, accepted prefix and outputs across all 75 synthetic combinations and 6 frames',()=>{
 for(const p of strategies)for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){const x=simulateSpecBudget(p.id,a,b);assert.equal(x.executed,x.logical+x.padded);assert.equal(x.outputs,x.accepted+2);assert(x.accepted<=x.verifiedCandidates);assert(x.verifiedCandidates<=8);assert(x.ranks.every(r=>r.executed===x.globalTier&&r.padded>=0));for(let i=0;i<6;i++)assert.match(renderSpecBoard(p.id,a,b,i),/DP rank A/);}
 assert.throws(()=>simulateSpecBudget('full',5,0));
});
