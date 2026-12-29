import test from 'node:test';import assert from 'node:assert/strict';
import {simulateWarmup,frameFor,strategies,renderWarmupBoard} from '../src/lib/warmup-coverage-lab.ts';
test('Short health warms only S and probe; shape-only avoids 180, representative avoids schema A and shape, not p1',()=>{
 const health=simulateWarmup('health'),shape=simulateWarmup('shape'),rep=simulateWarmup('representative'),none=simulateWarmup('none');
 assert.equal(health.business[0].total,940);assert.equal(none.business[0].total,940);assert.equal(shape.business[0].total,760);assert.equal(rep.business[0].total,160);
 assert.equal(health.readyWork,340);assert.equal(shape.readyWork,680);assert.equal(rep.readyWork,1280);assert.equal(none.readyWork,0);
 assert.deepEqual(rep.start,{schema:['A'],shape:['S','L'],prefix:['probe','warm-p0']});assert.equal(rep.business[0].prefixHit,false);
});
test('A2 same prefix saves exactly 83; different schema B remains cold; A3 is 77',()=>{
 for(const p of Object.keys(strategies)){const a=simulateWarmup(p,false),b=simulateWarmup(p,true);
 assert.equal(a.business[1].total-b.business[1].total,83);assert.equal(a.business[2].total,760);assert.equal(a.business[3].total,77);assert.equal(b.business[3].total,77);}
});
test('Each frame commits only its own state; 24 frames and 6 stage clock sum match totals',()=>{
 const x=frameFor('health',false,0);assert.deepEqual(x.currentFrame.state.schema,[]);assert.deepEqual(x.currentFrame.state.shape,['S']);
 assert.deepEqual(frameFor('health',false,1).currentFrame.state.schema,['A']);assert.deepEqual(frameFor('health',false,2).currentFrame.state.shape,['S','L']);assert(frameFor('health',false,3).currentFrame.state.prefix.includes('p1'));
 for(const p of Object.keys(strategies))for(let i=0;i<24;i++){const x=frameFor(p,false,i);assert.equal(x.currentFrame.elapsed,x.current.costs.slice(0,x.stageIndex+1).reduce((a,b)=>a+b,0));}
 assert.match(renderWarmupBoard('health',false,23),/940/);assert.match(renderWarmupBoard('representative',false,23),/160/);
});
