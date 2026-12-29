import test from'node:test';import assert from'node:assert/strict';
import{headerCases,headerState,attentionState,decisionState,renderMobius,POSITION_LIMIT,TOTAL_LIMIT}from'../src/lib/mobius-walkthrough.ts';
const c=id=>headerCases.find(x=>x.id===id);
test('fixed Flash list threshold and independent longest/aggregate limits',()=>{
 let r=headerState(c('64'));assert(r.initialListed&&r.finalListed&&r.admitted);assert.equal(r.front,2128);
 r=headerState(c('65'));assert(!r.initialListed&&!r.finalListed&&r.admitted);assert.equal(r.front,2000);
 r=headerState(c('fallback'));assert(r.initialListed&&r.fallback&&!r.finalListed&&r.admitted);assert.equal(r.initialLongest,65544);assert.equal(r.longest,65512);
 r=headerState(c('longest'));assert(r.fallback&&!r.admitted);assert.equal(r.longest,65542);
 r=headerState(c('aggregate'));assert(!r.initialListed&&r.longest<POSITION_LIMIT&&!r.admitted);assert.equal(r.total,530000);assert(r.total>TOTAL_LIMIT);
 assert.equal(headerState({...c('65'),count:1,bare:65504,listed:65504,block:32}).admitted,true,'exact longest boundary allowed');
 const boundary=headerState({id:'fixture',label:'fixture',count:512,bare:0,listed:0,block:1024});assert.equal(boundary.total,TOTAL_LIMIT);assert.equal(boundary.admitted,true);
});
test('CPU fixture split normalizer equals joint, average wrong; equal LSE positive control',()=>{
 let r=attentionState();assert(Math.abs(r.merged-r.joint.output)<1e-12);assert(Math.abs(r.joint.output-7.936634256986227)<1e-12);assert(r.error>1);assert(Math.abs(r.text.lse-2.3132616875182226)<1e-12);assert(Math.abs(r.own.lse-3.048587351573742)<1e-12);
 r=attentionState(true);assert.equal(r.share,.5);assert(Math.abs(r.mean-r.joint.output)<1e-12);
});
test('Choice and Noul from given probabilities, no correctness claim',()=>{
 let r=decisionState(.9);assert.equal(r.top,'A');assert(Math.abs(r.confidence-.8)<1e-12);assert(Math.abs(r.noul-.1)<1e-12);
 r=decisionState(.5);assert.equal(r.top,'A');assert.equal(r.confidence,0);assert.equal(r.noul,.5);
 r=decisionState(.1);assert.equal(r.top,'B');assert(Math.abs(r.confidence-.8)<1e-12);assert.equal(r.noul,.9);
});
test('render hides uncomputed scores, rejects without read, preserves both independent answers',()=>{
 assert.match(renderMobius('header','fallback',5),/data-fallback="true" data-list-final="false" data-admitted="true"/);
 assert.match(renderMobius('header','aggregate',5),/不执行 Request.read/);assert(!renderMobius('header','aggregate',5).includes('mb-fan'));
 assert.match(renderMobius('attention','fixture',0),/data-merged=""/);assert.match(renderMobius('attention','fixture',5),/data-joint="7.936634257"/);
 assert.match(renderMobius('readout','fixture',5),/data-choice="A" data-confidence="0.800000" data-noul="0.100000"/);
});
