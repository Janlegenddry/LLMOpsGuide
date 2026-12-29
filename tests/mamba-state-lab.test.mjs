import test from 'node:test';import assert from 'node:assert/strict';
import{defaults,checkpoint,liveState,gold,simulateState,decideReuse,renderStateLab,phases}from '../src/lib/mamba-state-lab.ts';
test('exact toy complete and aligned checkpoint state, wrong live repeats inputs',()=>{
 assert.deepEqual(checkpoint,{s:41,history:[3,4],consumed:[1,2,3,4]});
 assert.deepEqual(liveState,{s:203,history:[5,6],consumed:[1,2,3,4,5,6]});
 assert.equal(gold.s,424);
 const f=simulateState('full'),a=simulateState('aligned'),w=simulateState('wrong');
 assert(f.correct&&a.correct&&!w.correct);assert.deepEqual(f.state,a.state);assert.equal(a.count,3);assert.equal(f.count,7);
 assert.deepEqual(w.duplicates,[5,6]);assert.equal(w.state.s,1740);assert.deepEqual(w.state.history,f.state.history);assert.deepEqual(w.rows,f.rows);assert.equal(w.state.consumed.length,9);
 assert.deepEqual(w.trace.map(t=>[t.input,t.conv,t.after.s]),[[5,16,422],[6,17,861],[7,18,1740]]);
});
test('guard requires position, checkpoint availability, identity and isolation in both scopes; wrong state not recovered automatically',()=>{
 for(const scope of ['local','shared'])for(const candidate of ['aligned','live'])for(const checkpoint of [false,true])for(const identity of [false,true])for(const isolated of [false,true]){
 const x={scope,candidate,checkpoint,identity,isolated},g=decideReuse(x);assert.equal(g.allowed,candidate==='aligned'&&checkpoint&&identity&&isolated);assert(g.result.correct);assert.equal(g.result.count,g.allowed?3:7);assert.equal(g.slots,checkpoint?2:1);
 }
});
test('all stages use only teaching state and actual row index; negative control visible',()=>{
 for(let frame=0;frame<phases.length;frame++)for(const k of ['full','aligned','wrong']){const s=simulateState(k,frame);assert.equal(s.trace.length,k==='full'?frame:Math.max(0,frame-4));assert(!/undefined|NaN/.test(renderStateLab(defaults,frame)))}
 assert.match(renderStateLab(defaults,7),/data-duplicates>5, 6/);assert.match(renderStateLab(defaults,7),/data-state-value>1740/);
 assert.match(renderStateLab({...defaults,candidate:'aligned'},7),/data-verdict="allow"/);
 assert.match(renderStateLab({...defaults,candidate:'aligned',checkpoint:false},7),/对齐 checkpoint 不可用/);
 assert.match(renderStateLab({...defaults,candidate:'aligned',scope:'shared',isolated:false},7),/独立可变目标槽未证实/);
 assert.match(renderStateLab(defaults,3),/非同步时间线/);
 assert.throws(()=>simulateState('wrong',8));assert.throws(()=>decideReuse({...defaults,scope:'bogus'}));
});
