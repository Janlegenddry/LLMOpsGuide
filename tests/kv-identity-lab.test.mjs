import test from 'node:test';import assert from 'node:assert/strict';
import {headAt,shardKey,simulateLayout,canaryLesson} from '../src/lib/kv-identity-lab.ts';
test('equal-size old namespace collides across TP widths; first writer wins',()=>{
 assert.deepEqual(Array.from({length:8},(_,i)=>headAt(8,i)),[0,0,1,1,2,2,3,3]);
 assert.deepEqual(simulateLayout(4,8,'legacy').before.map(r=>r.result),['correct','wrong','wrong','wrong','miss','miss','miss','miss']);
 assert.equal(simulateLayout(4,8,'legacy').after.filter(r=>r.result==='wrong').length,3);
 assert.equal(shardKey(4,1,'V','legacy'),shardKey(8,1,'V','legacy'));
 assert.notEqual(shardKey(4,1,'V','isolated'),shardKey(8,1,'V','isolated'));
 assert.notEqual(shardKey(4,1,'V','isolated'),shardKey(4,1,'K','isolated'));
});
test('width isolation is safe miss and rewarm; same-width matched control hits',()=>{
 for(const w of [4,8])for(const r of [4,8]){
 const x=simulateLayout(w,r,'isolated');assert.ok(x.before.every(k=>k.result===(w===r?'correct':'miss')));assert.ok(x.after.every(k=>k.result==='correct'));
 if(w===r)assert.ok(simulateLayout(w,r,'legacy').before.every(k=>k.result==='correct'));
 }
});
test('canary coverage distinguishes self-consistent wrong baseline, sample, source, sweep',()=>{
 for(const mode of ['none','partial','all']){
 assert.equal(canaryLesson('baseline',mode,true,true,true).detected,false);
 assert.equal(canaryLesson('baseline',mode,true,true,false).detected,false);
 assert.equal(canaryLesson('other-layer',mode,true,true,true).detected,false);
 assert.equal(canaryLesson('k-early',mode,false,false,true).detected,mode!=='none');
 assert.equal(canaryLesson('k-late',mode,true,true,true).detected,mode==='all');
 assert.equal(canaryLesson('v-early',mode,false,true,true).detected,false);
 assert.equal(canaryLesson('v-early',mode,true,true,true).detected,mode!=='none');
 assert.equal(canaryLesson('idle-early',mode,true,false,true).detected,false);
 assert.equal(canaryLesson('idle-early',mode,true,true,true).detected,mode!=='none');
 }
});
