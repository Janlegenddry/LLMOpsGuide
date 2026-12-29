import test from 'node:test';import assert from 'node:assert/strict';
import {defaultRouting,compareRouting,runRouting,routingBreakdown,routingFrame,routingStage} from '../src/lib/agent-routing-lab.ts';
test('higher cache hit can lose to residual P work; low residual is a negative control',()=>{
 const a=compareRouting({...defaultRouting,workload:'single'});
 assert.equal(a.prefix.requests[0].p,0);assert.equal(a.prefix.requests[0].hit,96);assert.deepEqual(a.aware.requests[0].work,[100,4]);assert.equal(a.aware.requests[0].p,1);assert.equal(a.aware.requests[0].hit,50);
 const b=compareRouting({...defaultRouting,workload:'single',p0Work:10});assert.equal(b.aware.requests[0].p,0);
 assert.equal(b.aware.requests[0].first,b.prefix.requests[0].first);
});
test('invalid index is an advertised hit but never counted as physically reusable data',()=>{
 const a=compareRouting({...defaultRouting,valid:false,p0Work:0});
 assert.equal(a.prefix.requests[0].advertised,96);assert.equal(a.prefix.requests[0].hit,0);assert.equal(a.aware.requests[0].p,1);
});
test('D hard gate charges at dispatch and can shift waits rather than eliminate them',()=>{
 const a=compareRouting({...defaultRouting,dSlots:1,workload:'single',p0Work:0});
 assert.equal(a.aware.requests[0].admit,8);assert.equal(a.prefix.requests[0].admit,0);
 const r=a.aware.requests[0],job=a.aware.dJobs.find(j=>j.id===r.id);assert.equal(job.from,r.admit);assert.equal(job.end,r.end);assert.equal(routingStage(r,2),'gateway');
 assert.equal(routingFrame(a.aware,{...defaultRouting,dSlots:1},r.admit).d[r.d][0].state,'reserved');
 // With slow P1 and a severely busy D, the policy can be slower/tie.
 const pairs=[0,10,80,100].flatMap(p0Work=>[0,50,96].flatMap(p0Hit=>[1,2].map(dSlots=>compareRouting({...defaultRouting,workload:'single',p0Work,p0Hit,dSlots}))));
 assert.ok(pairs.some(p=>p.aware.requests[0].first>p.prefix.requests[0].first));
 const slower=compareRouting({...defaultRouting,workload:'single',p0Hit:0,p0Work:0,dSlots:1});assert.equal(slower.prefix.requests[0].first,13);assert.equal(slower.aware.requests[0].first,16);
});
test('exhaustive modeled conditions conserve D-slot windows and decompose each first-token latency',()=>{
 let count=0;
 for(const workload of ['single','burst','spaced']) for(const p0Hit of [0,50,96]) for(const p0Work of [0,10,80,100]) for(const valid of [true,false]) for(const dSlots of [1,2]){
  const config={workload,p0Hit,p0Work,valid,dSlots};
  for(const policy of ['prefix','aware']){
   const run=runRouting(config,policy);
   for(const r of run.requests){
    assert.ok(r.arrive<=r.admit&&r.admit<=r.pStart&&r.pStart<r.pEnd&&r.pEnd<r.transferEnd&&r.transferEnd<=r.dStart&&r.first<r.end);
    assert.equal(routingBreakdown(r).reduce((a,b)=>a+b,0),r.first-r.arrive);
    assert.equal(run.dJobs.filter(j=>j.id===r.id).length,1);
    if(policy==='aware')assert.equal(run.dJobs.find(j=>j.id===r.id).from,r.admit);
    else assert.equal(r.d,0);
   }
   for(let worker=0;worker<2;worker++)for(let slot=0;slot<dSlots;slot++){
     const jobs=run.dJobs.filter(j=>j.worker===worker&&j.slot===slot).sort((a,b)=>a.from-b.from);
     assert.ok(jobs.every((j,i)=>!i||jobs[i-1].end<=j.from));
   }
   for(const jobs of run.pJobs)assert.ok(jobs.every((j,i)=>!i||jobs[i-1].end<=j.start));
   const end=Math.max(...run.requests.map(r=>r.end),12);
   assert.ok(routingFrame(run,config,end).d.flat().every(s=>s.state==='free'));
   count++;
  }
 }
 assert.equal(count,288);
});
