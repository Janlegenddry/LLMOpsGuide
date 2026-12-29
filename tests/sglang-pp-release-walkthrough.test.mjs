import test from 'node:test';import assert from 'node:assert/strict';import{consensusCases,ppDecision,abortCases,abortDecision,drainState,renderPPRelease}from'../src/lib/sglang-pp-release-walkthrough.ts';
test('seven formal snapshot cases: current committed+held differs from historical all-success-only rule',()=>{
 const expected=['Bootstrapping','Transferring','Transferring','Transferring','Failed','Failed','Success'];
 assert.deepEqual(consensusCases.map(c=>ppDecision(c.statuses,c.held,c.committed).result),expected);
 for(let i=0;i<consensusCases.length;i++){const c=consensusCases[i];assert.equal(ppDecision(c.statuses.slice(0,2),c.held.slice(0,2),c.committed).result,expected[i]);}
 assert.equal(ppDecision(['Failed','WaitingForInput','Transferring'],[0,0,0],false).result,'WaitingForInput');
 assert.equal(ppDecision(consensusCases[3].statuses,consensusCases[3].held,true).gate,'held');
 assert.equal(ppDecision(consensusCases[4].statuses,consensusCases[4].held,false).gate,'terminal');
 assert.match(renderPPRelease('consensus','committed-held',5),/data-result="Transferring" data-gate="held"/);
});
test('requested_abort only if each failed flags abort; actual neutral=1 and any error=0 wins',()=>{
 assert.deepEqual(abortCases.map(c=>abortDecision(c).pp),[true,false,true,true]);
 assert.deepEqual(abortCases.map(c=>abortDecision(c).final),[true,false,true,false]);
 assert.equal(abortDecision(abortCases[0]).cp,1);
});
test('bounded local drain distinguishes release from physical completion; no real transfer timing',()=>{
 const d=drainState('drained',5),t=drainState('timeout',5),p=drainState('poison',5),f=drainState('fake',5);
 assert(d.released&&!d.unsafe&&d.physical==='drained');assert(t.released&&t.warn&&t.unsafe&&t.physical==='in-flight');assert(p.released&&!p.waits&&p.unsafe&&p.physical==='unknown');assert(f.released&&!f.waits&&!f.unsafe&&f.physical==='no-queue');
 for(const id of ['drained','timeout','poison','fake'])assert(!drainState(id,3).released);
 assert.match(renderPPRelease('drain','timeout',5),/freeing its rows with a chunk still in flight/);
});
