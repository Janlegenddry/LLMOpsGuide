import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,hidden,weight,logits,simulateSampling,renderSampling,phases} from '../src/lib/logits-sampling-lab.ts';
const near=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} ≠ ${b}`);
test('3x4 times 4x6 real dot products and default sample',()=>{
 assert.deepEqual(logits[2],[2,0,3,-1,1,2]);
 assert.deepEqual(logits[0],[3,-1,3,-2,1,0]);
 assert.deepEqual(logits[1],[-1,3,-3,1,0,3]);
 const a=simulateSampling(defaults);
 assert.deepEqual(a.products[2],[2,1,0,0]);
 assert.deepEqual(a.order,[2,0,5,4,1,3]);
 assert.deepEqual(a.topK,[2,0,5,4]);assert.deepEqual(a.topP,[2,0,5]);
 assert.equal(a.chosen,0);assert.equal(a.token,'请');
 near(a.prob[2],1/(1+2*Math.exp(-1)+Math.exp(-2)+Math.exp(-3)+Math.exp(-4)));
});
test('probability mass, stable ties, thresholds, fixed u and exact greedy boundaries',()=>{
 for(let row=0;row<3;row++)for(const temperature of [0,.25,.5,1,2,4])for(let k=1;k<=6;k++)for(const p of [.1,.2,.5,.8,.9,1])for(const u of [0,.123,.65,.999]){
  const s=simulateSampling({row,temperature,k,p,u});for(const v of [s.prob,s.kProb,s.final])near(v.reduce((a,b)=>a+b,0),1);
  assert(s.topP.includes(s.chosen));assert(s.final[s.chosen]>0);assert(s.topP.every(id=>s.topK.includes(id)));assert(s.topK.length<=k);
  if(temperature===0){assert.equal(s.chosen,s.order[0]);assert.deepEqual(s.topP,[s.order[0]])}
  else {assert(s.topP.reduce((v,i)=>v+s.kProb[i],0)>=p-1e-12);assert(s.topP.slice(0,-1).reduce((v,i)=>v+s.kProb[i],0)<p+1e-12)}
 }
 const one=simulateSampling({...defaults,k:1,u:.999});assert.equal(one.chosen,2);
 const boundary=simulateSampling({...defaults,k:6,p:1,u:0});assert.equal(boundary.chosen,2);
 const next=simulateSampling({...defaults,k:6,p:1,u:boundary.final[2]});assert.equal(next.chosen,0);
 for(const x of [{row:3},{temperature:-1},{k:0},{p:0},{u:1},{u:NaN}])assert.throws(()=>simulateSampling({...defaults,...x}));
 const tiny=simulateSampling({...defaults,temperature:1e-300});assert(Number.isFinite(tiny.final[2]));assert.equal(tiny.chosen,2);
});
test('all stages render numeric evidence without undefined or NaN',()=>{
 for(let frame=0;frame<phases.length;frame++){const h=renderSampling(defaults,frame);assert(!/NaN|undefined/.test(h));assert(h.includes('data-chosen="'+(frame===10?0:-1)+'"'));}
 const dot=renderSampling(defaults,3);assert.match(dot,/2 \+ 1 \+ 0 \+ 0 = 3/);
 assert.match(renderSampling({...defaults,temperature:0},10),/argmax 选 ID 2/);
});
