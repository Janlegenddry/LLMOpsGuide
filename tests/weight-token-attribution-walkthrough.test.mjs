import test from 'node:test';import assert from 'node:assert/strict';import{singleCases,multipleCases,tokenState,renderWeightAttribution,computeSpans}from'../src/lib/weight-token-attribution-walkthrough.ts';
test('base and candidate continuous half-open intervals; independent per-token oracle distinguishes attribution',()=>{
 const cases=[...singleCases,...multipleCases];for(const c of cases){const s=tokenState(c);assert(s.baseContiguous&&s.candidateContiguous);assert.deepEqual(s.candidate,s.oracleSpans);assert.deepEqual(s.candidateBad,[]);assert.deepEqual(s.baseBad,c.id==='one'||c.id==='two'?[4]:c.id==='grammar'?[0,1]:[]);}
 const a=tokenState(singleCases[0]);assert.deepEqual(a.base,[{version:'v1',start:0,end:4},{version:'v2',start:4,end:7}]);assert.deepEqual(a.candidate,[{version:'v1',start:0,end:5},{version:'v2',start:5,end:7}]);
 const b=tokenState(multipleCases[0]);assert.deepEqual(b.candidate,[{version:'v1',start:0,end:5},{version:'v3',start:5,end:7}]);assert(!b.candidate.some(x=>x.version==='v2'));
});
test('grammar four computed slots only two output tokens; no middle version phantom spans',()=>{
 const s=tokenState(multipleCases[1]);assert.deepEqual(s.slotIDs,[101,102,103,104]);assert.deepEqual(s.tokens.map(t=>t.id),[101,102,201]);assert.deepEqual(s.base,[{version:'v3',start:0,end:3}]);assert.deepEqual(s.candidate,[{version:'v1',start:0,end:2},{version:'v3',start:2,end:3}]);
 assert.match(renderWeightAttribution('multiple','grammar',4),/data-committed="2"/);
 assert.match(renderWeightAttribution('multiple','grammar',3),/data-first-tag="v1"/);
 assert.deepEqual(computeSpans([{version:'v1',end:4},{version:'v2',end:4},{version:'v1',end:5}],'v3',7),[{version:'v1',start:0,end:5},{version:'v3',start:5,end:7}]);
});
