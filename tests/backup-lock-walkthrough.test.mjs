import test from'node:test';import assert from'node:assert/strict';
import{backupFixtures,backupState,backupMaxPhase,renderBackup}from'../src/lib/backup-lock-walkthrough.ts';
const f=id=>backupFixtures.find(x=>x.id===id);
test('8 CPU fixtures reproduce base and closed candidate outcomes, check counts and guard',()=>{
 const expected={inflight:['abort','keep',2],queued:['abort','keep',2],none:['abort','abort',1],insufficient:['abort','abort',2],'other-lock':['abort','abort',2],pipeline:['abort','abort',1],'no-controller':['abort','abort',1],enough:['keep','keep',1]};
 for(const[id,[old,next,checks]]of Object.entries(expected)){
  const a=backupState(f(id),'old',7),b=backupState(f(id),'candidate',7);assert.equal(a.outcome,old,id);assert.equal(a.checks.length,1);assert.equal(a.ack,false);assert.equal(b.outcome,next);assert.equal(b.checks.length,checks);assert.equal(b.ack,checks===2);assert.equal(b.drain,checks===2);
 }
});
test('B EOS does not clear lock; queued submit then wait -> ACK releases reference -> evictable -> recheck free',()=>{
 const x=f('queued'),v='candidate';let s=backupState(x,v,0);assert.equal(s.queued,8);assert.equal(s.locked,8);assert.equal(s.free,0);assert.equal(s.evictable,0);
 s=backupState(x,v,3);assert.equal(s.queued,0);assert.equal(s.inflight,8);assert.equal(s.backupLock,8);
 s=backupState(x,v,4);assert.equal(s.waiting,true);assert.equal(s.ack,false);assert.equal(s.free,0);assert.equal(s.checks.length,1);
 s=backupState(x,v,5);assert.equal(s.ack,true);assert.equal(s.backupLock,0);assert.equal(s.evictable,8);assert.equal(s.free,0);assert.equal(s.checks.length,1);
 s=backupState(x,v,6);assert.equal(s.evictable,0);assert.equal(s.evicted,8);assert.deepEqual(s.checks,[[0,0],[0,8]]);assert.equal(s.free,8);assert.equal(s.secondFit,true);
 const a=backupState(x,'old',7);assert.equal(a.outcome,'abort');assert.equal(a.backupLock,8);assert.equal(a.free,0);
});
test('ACK pending, other reference, insufficient release, and already enough prevent false success',()=>{
 let s=backupState(f('pending-ack'),'candidate',backupMaxPhase(f('pending-ack')));assert.equal(s.outcome,'waiting');assert.equal(s.free,0);assert.equal(s.ack,false);assert.equal(s.locked,8);assert.equal(s.checks.length,1);assert.equal(backupMaxPhase(f('pending-ack')),4);
 s=backupState(f('other-lock'),'candidate',7);assert.equal(s.ack,true);assert.equal(s.backupLock,0);assert.equal(s.locked,8);assert.equal(s.otherLock,8);assert.equal(s.evictable,0);assert.equal(s.free,0);assert.equal(s.secondFit,false);
 s=backupState(f('insufficient'),'candidate',7);assert.equal(s.evicted,1);assert.equal(s.free,1);assert.equal(s.secondFit,false);assert.equal(s.outcome,'abort');
 s=backupState(f('enough'),'candidate',7);assert.equal(s.ack,false);assert.equal(s.backupLock,8);assert.equal(s.free,1);assert.equal(s.checks.length,1);
});
test('render stage presents locks and actual free as different states',()=>{
 const a=renderBackup(f('inflight'),5),b=renderBackup(f('inflight'),7);
 assert.match(a,/data-free="0" data-evictable="8" data-locked="0"/);assert.match(a,/ACK 已处理/);assert.match(a,/A HOLD \/ 待容量判决/);assert.match(b,/data-free="8" data-evictable="0" data-locked="0"/);assert.match(b,/\(0, 8\) → free 8 → fit/);
 assert.match(renderBackup(f('pending-ack'),4),/data-outcome="waiting"/);assert.match(renderBackup(f('pending-ack'),4),/非|额外教学分支/);
});
