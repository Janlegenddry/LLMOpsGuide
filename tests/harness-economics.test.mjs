import{test}from'node:test';import assert from'node:assert/strict';import{studies,gateDecision,taskLedger,taskFixtures,leverage}from'../src/lib/harness-economics.mjs';
test('pre-specified one-sided non-inferiority bound and resource coverage gate',()=>{
 assert.equal(gateDecision(studies.tool).result,'valid');assert.equal(gateDecision(studies.ptc).result,'incomplete');
 assert.equal(gateDecision({...studies.ptc,complete:true}).result,'no-margin');
 assert.equal(gateDecision(studies.borderline).result,'inconclusive');assert.equal(gateDecision(studies.inferior).result,'inferior');assert.equal(gateDecision(studies.superior).result,'valid');
 assert.equal(gateDecision({...studies.tool,lower:-5}).result,'inconclusive');assert.equal(gateDecision({...studies.tool,candidate:100}).result,'tradeoff')
});
test('all failed attempts count, and incomplete usage is not zero',()=>{
 const a=taskLedger(taskFixtures.base),b=taskLedger(taskFixtures.cheap),c=taskLedger(taskFixtures.good),d=taskLedger(taskFixtures.missing);
 assert.equal(a.perTask,25);assert.equal(a.perAccepted,100/3);assert.equal(b.perTask,20);assert.equal(b.perAccepted,40);
 assert(c.perAccepted<a.perAccepted);assert.equal(d.perAccepted,null);assert.equal(taskLedger([{accepted:false,cost:10}]).perAccepted,null);
});
test('skill reuse break-even is unit fixed, holding tax can eliminate benefit',()=>{
 assert.equal(leverage().breakEven,8);assert.equal(leverage().total,0);assert.equal(leverage({holding:10}).breakEven,null);assert.equal(leverage({holding:5}).breakEven,16);assert.equal(leverage({holding:5,uses:8}).total,-40);
});
