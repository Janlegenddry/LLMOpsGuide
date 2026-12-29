import test from 'node:test';import assert from 'node:assert/strict';
import {simulate,scenarios,counted,renderEjectionBoard,frames} from '../src/lib/endpoint-ejection-lab.ts';
test('The same five bad probes reject under both policies but only old status-based attribution wrongly ejects healthy B',()=>{
 const old=simulate('admission','status',6),fixed=simulate('admission','attribution',6);
 assert.equal(old.receipts.length,5);assert.equal(fixed.receipts.length,5);assert(old.receipts.every(r=>r.status==='503'));assert(fixed.receipts.every(r=>r.status==='503'&&!r.counted));
 assert.equal(old.firstEject,5);assert.equal(old.end,35);assert.equal(fixed.firstEject,null);assert.equal(fixed.streak,0);
 assert.deepEqual(old.flow,[12,0]);assert.deepEqual(fixed.flow,[6,6]);assert.equal(old.queue.A.length,2);assert.equal(fixed.queue.A.length,0);
 const peak=simulate('admission','status',9),readmit=simulate('admission','status',35);
 assert.equal(peak.peakQueue,8);assert.equal(readmit.eligibleAgain,35);assert.equal(readmit.firstRecovered,35);assert.equal(readmit.wrongEject,30);
});
test('No-header 503, genuine TCP failure, 502 sidecar and gRPC remain negative controls; blanket 503 ignore misses genuine TCP',()=>{
 for(const k of ['missing','tcp','grpc','sidecar'])assert.equal(simulate(k,'attribution',6).firstEject,5);
 const missed=simulate('tcp','ignore503',9),fixed=simulate('tcp','attribution',9);assert(missed.normalFail>0);assert.equal(fixed.normalFail,0);assert.equal(missed.eligible,2);assert.equal(fixed.eligible,1);
 assert.equal(simulate('stall','attribution',9).firstEject,null);assert(simulate('stall','attribution',9).normalFail>0);
 assert.equal(counted(scenarios.grpc,'ignore503'),true);assert.equal(counted(scenarios.sidecar,'ignore503'),true);
});
test('FIFO request accounting conserves independent logical normal requests in all scenarios/steps; actual recovery is independent of eligibility',()=>{
 for(const k of Object.keys(scenarios))for(const p of ['status','attribution','ignore503'])for(const t of frames){
 const x=simulate(k,p,t);assert.equal(x.normalTotal,x.normalSuccess+x.normalFail+x.queue.A.length+x.queue.B.length);
 assert(x.served.filter(r=>r.worker==='A').length<=10);assert(x.served.filter(r=>r.worker==='B').length<=10);
 }
 const x=simulate('tcp','attribution',30);assert.equal(x.physical,2);assert.equal(x.eligible,1);assert.equal(x.firstRecovered,null);assert.equal(x.wrongEject,0);
 assert.equal(simulate('tcp','attribution',35).firstRecovered,35);assert.match(renderEjectionBoard('admission','status',6),/R6-01/);
});
