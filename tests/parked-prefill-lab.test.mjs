import test from 'node:test';import assert from 'node:assert/strict';
import{defaults,project,simulateParked,renderParked,phases}from '../src/lib/parked-prefill-lab.ts';
test('default matches independent fixed-method fixture arithmetic and parked old-decode shortage',()=>{
 const p=project(defaults);assert.equal(p.rem,1033);assert.equal(p.paged,2001);assert.equal(p.peak,1000);assert.equal(p.projection,3001);assert.equal(p.bound,5066);assert.equal(p.baseBranch,'projection');assert(p.oldAdmit&&!p.candidateAdmit&&p.fallback);
 const old=simulateParked('old',defaults),candidate=simulateParked('candidate',defaults);assert.equal(old.pool,4096);assert.equal(old.bHeld,1536);assert.equal(old.bRest,464);assert.equal(old.continuationBudget,-503);assert.equal(old.advance,2496);assert.equal(old.shortage,503);assert.equal(old.free,0);assert.equal(old.stageResult,'oom-risk');assert.equal(candidate.bHeld,0);assert.equal(candidate.advance,2999);assert.equal(candidate.shortage,0);assert.equal(candidate.stageResult,'wait');
});
test('small chunk parked but no A shortage, continuation fits, equality and one below match CPU fixture',()=>{
 const small=simulateParked('old',{...defaults,chunk:512});assert(small.parked);assert.equal(small.shortage,0);assert.equal(small.stageResult,'park-no-oom');
 const fit={...defaults,prompt:1000,chunk:512};assert(project(fit).candidateAdmit);assert(!simulateParked('old',fit).parked);assert.equal(project({...fit,available:3999}).rem,1000);assert(project({...fit,available:3999}).candidateAdmit);assert(!project({...fit,available:3998}).candidateAdmit);
 const whole={...defaults,chunk:2048};assert(project(whole).candidateAdmit);assert.equal(simulateParked('old',whole).stageResult,'no-park-proof');assert.match(renderParked(whole,2),/data-chunk-owner>—/);assert.match(renderParked(whole,2),/普通 Prefill（非 chunked_req）/);
});
test('pool invariants across all teaching phases, no physical allocation on rejected B, no fake timing',()=>{
 for(const available of [3998,3999,4032,5000])for(const prompt of [1000,2000])for(const chunk of [512,1536,2048])for(const policy of ['old','candidate'])for(let phase=0;phase<phases.length;phase++){
 const x={available,prompt,chunk},s=simulateParked(policy,x,phase);assert.equal(s.aHeld+s.bHeld+s.free,s.pool);assert(s.free>=0);if(!s.admit)assert.equal(s.bHeld,0);if(phase<2)assert.equal(s.bHeld,0);if(phase<4)assert.equal(s.advance,0);if(s.stageResult==='oom-risk')assert(s.parked&&s.shortage>0);
 assert(!/undefined|NaN/.test(renderParked(x,phase)));
 }
 assert.match(renderParked(defaults,5),/data-shortage>503/);assert.match(renderParked(defaults,5),/作者实际观察 A HTTP500/);
 assert.throws(()=>project({...defaults,chunk:0}));
});
