import test from 'node:test';import assert from 'node:assert/strict';
import{lifeCases,lifecycleState,renderFastRSI,replayRows,winnerFractions,observationBudget}from'../src/lib/fastrsi-walkthrough.ts';
test('synthetic R2 retires before rebuilding; no publish until all ranks ready; R3 rebuild refreshes identity',()=>{
 const c=lifeCases[0];assert.equal(lifecycleState(c,0).activeCandidate,'C');assert.equal(lifecycleState(c,2).generation,'—');assert.equal(lifecycleState(c,2).activeCandidate,'none');assert.equal(lifecycleState(c,3).published,false);assert.equal(lifecycleState(c,4).published,true);assert.equal(lifecycleState(c,4).passing,false);assert.equal(lifecycleState(c,5).passing,true);
 for(const id of ['layout','native']){const c=lifeCases.find(c=>c.id===id),s=lifecycleState(c,5);assert.equal(s.route,'R3');assert.equal(s.group,'proc2');assert.equal(s.epoch,'a2');assert.equal(s.generation,'g3');}
 const f=lifecycleState(lifeCases[1],5);assert.equal(f.scored,false);assert.equal(f.published,false);assert.equal(f.cert,false);assert.equal(f.activeCandidate,'A');assert.equal(f.generation,'g4');assert.equal(f.group,'proc2');assert.equal(f.epoch,'a2');assert(!f.passing);
 for(const id of ['drift','dirty','wrong'])assert(!lifecycleState(lifeCases.find(c=>c.id===id),5).passing);
});
test('fixed Table 5C ratios and actual hardware-winner denominators without invented performance',()=>{
 assert.deepEqual(replayRows.map(x=>x.wall),[1564.1,889.9,892.3,691.3]);assert.equal((replayRows[0].wall/replayRows[3].wall).toFixed(2),'2.26');assert.equal((replayRows[2].wall/replayRows[3].wall).toFixed(2),'1.29');assert(replayRows[2].wall>replayRows[1].wall);
 assert.deepEqual(winnerFractions,{rank:0,veto2:18,veto5:13,veto10:12,capacity:0});
 for(const [id,n]of Object.entries(winnerFractions)){const html=renderFastRSI('reva',id,5);assert.equal((html.match(/data-winner=/g)||[]).length,77);assert.equal((html.match(/data-winner="lost"/g)||[]).length,n);assert.match(html,new RegExp('data-submit="'+(id!=='capacity')+'"'));}
});
test('separate teaching resource and service denominators',()=>{const a=observationBudget(false),b=observationBudget(true);assert.equal(a.activeRate,b.activeRate);assert.equal(a.activeRate,10);assert.equal(a.totalRate,8);assert.equal(a.cardHours,20);assert.equal(a.cardRate,1);assert.equal(b.totalRate,20/3);assert.equal(b.cardHours,24);assert.equal(b.cardRate,20/24);assert.equal(a.goodput,b.goodput);assert.equal(a.goodput,.8);});
