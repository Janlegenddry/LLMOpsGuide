import test from 'node:test';import assert from 'node:assert/strict';import{coverageState,makeClaims,validateClaims,renderNixlCoverage,requiredLayers}from'../src/lib/nixl-pp-coverage-walkthrough.ts';
test('stage ownership is exactly once, not duplicated per rank; independent rank/sender and identity gates',()=>{
 const v=coverageState('valid',5);assert.deepEqual(Object.values(v.checks.counts),Array(8).fill(1));assert.equal(v.checks.valid,true);
 assert.equal(coverageState('missing',5).checks.counts.L7,0);assert.equal(coverageState('duplicate',5).checks.counts.L3,2);
 for(const id of ['rank','sender','layout','generation','direction']){const s=coverageState(id,5);assert.deepEqual(Object.values(s.checks.counts),Array(8).fill(1));assert(!s.checks.valid,id);}
 const x=makeClaims('valid');x.pop();assert(!validateClaims(x,v.identity).valid);
 const y=makeClaims('valid');y[0].layers.push('unrecognized');y[1].layers.push('unrecognized');assert(!validateClaims(y,v.identity).valid);
 for(const id of ['missing','duplicate','rank','sender','layout','generation','direction'])assert(coverageState(id,5).states.every(h=>h.state==='not-started'),id);
});
test('temporary receipt phase stays private, full publish all or abort; cleanup evidence is separate',()=>{
 for(let p=0;p<4;p++)assert.equal(coverageState('valid',p).registryCount,0);
 assert.deepEqual(coverageState('valid',3).states.map(h=>h.state),['temporary','temporary','pending','pending']);assert.equal(coverageState('valid',4).registryCount,1);
 assert(coverageState('valid',4).states.every(h=>h.state==='published'));assert(!coverageState('valid',4).complete);assert(coverageState('valid',5).complete);
 assert.deepEqual(coverageState('register',5).states.map(h=>h.state),['revoked','revoked','revoked','failed']);
 assert(coverageState('revoke',5).states.every(h=>h.state==='revoked'));
 const x=coverageState('cleanup',5);assert(x.cleanupUnknown);assert(x.states.slice(0,3).every(h=>h.state==='unconfirmed'));
 for(const id of ['register','revoke','cleanup']){const s=coverageState(id,5);assert(s.rollback);assert.equal(s.registryCount,0);assert(!s.published);assert(!s.complete)}
 for(const id of ['generation','direction']){const s=coverageState(id,5);assert.equal(s.registryCount,1);assert.equal(s.active,'prior');assert(!s.published);assert(!s.requestEligible)}
 const incomplete=coverageState('request',5);assert(incomplete.published);assert(incomplete.requestEligible);assert(!incomplete.complete);
 assert.equal((renderNixlCoverage('valid',5).match(/data-layer=/g)||[]).length,requiredLayers.length);
});
