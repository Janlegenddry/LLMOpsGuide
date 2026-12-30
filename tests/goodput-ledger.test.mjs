import {test} from 'node:test';import assert from 'node:assert/strict';
import {goodputCohort,goodputLedger,judgeRequest,defaultSlo,goodputModes} from '../src/lib/goodput-lab.ts';
test('goodput ledger preserves offered identity and arrival, while success-only fraction can reverse apparent ranking',()=>{
 const base=goodputLedger(),shed=goodputLedger('shed'),better=goodputLedger('improve'),missing=goodputLedger('missing');
 for(const mode of goodputModes)assert.deepEqual(goodputCohort(mode).map(x=>[x.id,x.arrive,x.tokens]),goodputCohort().map(x=>[x.id,x.arrive,x.tokens]));
 assert.deepEqual([base.good,base.late,base.error,base.goodput,base.decision],[9,2,1,.9,'pass']);
 assert.deepEqual([shed.good,shed.late,shed.error,shed.goodput,shed.decision],[8,0,4,.8,'fail']);
 assert(shed.survivorFraction>base.survivorFraction);
 assert.deepEqual([better.good,better.late,better.error,better.goodput,better.decision],[11,0,1,1.1,'pass']);
 assert.deepEqual([missing.good,missing.unknown,missing.late,missing.error,missing.decision],[8,2,1,1,'insufficient']);
 assert.equal(missing.upper,100*10/12);
});
test('one-token N/A, exact boundaries, unknown evidence and replay do not masquerade as latency success',()=>{
 const x={id:1,arrive:0,tokens:2,status:'complete',ttft:500,last:540,e2e:3500};
 assert.equal(judgeRequest(x,defaultSlo).outcome,'good');
 assert.equal(judgeRequest({...x,last:540.01},defaultSlo).outcome,'late');
 assert.equal(judgeRequest({...x,tokens:1,last:500},defaultSlo).tpot,null);
 assert.equal(judgeRequest({...x,tokens:1,last:500},defaultSlo).outcome,'good');
 assert.equal(judgeRequest({...x,last:null},defaultSlo).outcome,'unknown');
 assert.equal(judgeRequest({...x,status:'error'},defaultSlo).outcome,'error');
 assert.equal(goodputLedger('improve',defaultSlo,11).decision,'replay');
 assert.equal(goodputLedger('missing',{...defaultSlo,target:50}).decision,'insufficient');
 for(const mode of ['base',...goodputModes])for(let v=0;v<=12;v++){const r=goodputLedger(mode,defaultSlo,v);assert.equal(r.good+r.late+r.error+r.unknown+r.pending,12);assert(r.lower<=r.upper);assert(r.goodput<=r.known/10)}
 assert.throws(()=>goodputLedger('base',{...defaultSlo,target:101}));
});
