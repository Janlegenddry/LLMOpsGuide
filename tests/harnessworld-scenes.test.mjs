import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {scenes} from '../src/lib/harnessworld-scenes.mjs';
import {renderScene,samplingState} from '../src/lib/harnessworld-render.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../src/content/animation-references.json',import.meta.url)));
test('14 verified topic candidates have dedicated authored interactive scenes',()=>{assert.equal(scenes.length,14);assert.equal(new Set(scenes.map(s=>s.slug)).size,14);for(const s of scenes){assert.ok(data.records.some(r=>r.id===s.id));assert.ok(s.steps.length>=4);assert.equal(s.modes.length,2);for(let i=0;i<s.steps.length;i++)for(const m of [0,1]){const svg=renderScene(s.slug,i,m,.5);assert.match(svg,/^<svg.*viewBox="0 0 1280 1424"/);assert.doesNotMatch(svg,/NaN|undefined|Infinity/);assert.ok(svg.endsWith('</svg>'));}assert.ok(s.steps.some((_,i)=>renderScene(s.slug,i,0,.5)!==renderScene(s.slug,i,1,.5)),s.slug+' must have a meaningful alternative');}});
test('sampling retains cumulative threshold and normalizes surviving candidates',()=>{for(const temp of [.5,1]){const a=samplingState(temp,3),b=samplingState(temp,4);assert.ok(a.values.reduce((x,y)=>x+y,0)>=.8-1e-8);assert.ok(Math.abs(b.values.reduce((x,y)=>x+y,0)-1)<1e-8);assert.ok(b.keep<=3);}});
test('PD delayed control and KV compression counterexample are explicitly visible',()=>{assert.match(renderScene('pd-mooncake',3,1,.5),/KV 已齐，仍需控制状态/);assert.match(renderScene('pd-mooncake',4,1,.5),/满足教学交接条件/);assert.match(renderScene('kv-compression',3,0,.5),/固定池物理 16 不变，设备仍 24/);assert.match(renderScene('kv-compression',3,1,.5),/设备 24→14/);});

import {fourOptimizationState,renderFourOptimization} from "../src/lib/harnessworld-four-reconstruction.mjs";
test("reference reconstruction retains all four source mechanisms and correct causal examples",()=>{const svg=renderFourOptimization(4,0,0.8);for(const label of ["Continuous batching","Speculative decoding","Prefix caching","Quantization","模型服务链路","槽位 1","接受","纠正","丢弃","16 → 4 位"])assert.ok(svg.includes(label),label);const z=fourOptimizationState(4,0,.9),b=fourOptimizationState(4,1,.9);assert.equal(z.weights+z.kvBudget+z.overhead,100);assert.equal(b.weights+b.kvBudget+b.overhead,100);assert.equal(z.bits,4);assert.equal(b.bits,16);assert.equal(z.reused,true);assert.equal(b.reused,false);assert.equal(z.schedule[0][3],"E");assert.equal(b.schedule[0][3],"");});

import {richRenderers,richSourceNotes} from '../src/lib/harnessworld-rich-registry.mjs';
test('all 13 rebuilt topics have distinct rich renderers, explicit sources and published silent-video asset',()=>{
 assert.equal(Object.keys(richRenderers).length,13);
 for(const s of scenes){
  const movie=new URL('../public/media/harnessworld/'+s.slug+'-reconstructed.mp4',import.meta.url);
  assert.ok(fs.statSync(movie).size>12000,s.slug);
  assert.ok(s.sources.every(a=>typeof a.label==='string'&&a.url.startsWith('https://')));
  if(s.slug!=='four-optimizations'){
   assert.ok(richSourceNotes[s.slug].note);
   assert.ok(s.steps.every((_,i)=>renderScene(s.slug,i,0,.1).includes('<text')));
   const a=new Set();for(const [i] of s.steps.entries())for(const m of [0,1]) for(const f of [0,.25,.5,.75,.99]){
    const svg=renderScene(s.slug,i,m,f);assert.ok(svg.includes('0 0 1280 1424'));assert.doesNotMatch(svg,/NaN|Infinity|undefined/);a.add(svg);
   }
   assert.ok(a.size>s.steps.length*2,s.slug+' must animate actual frames, not just change stage');
  }
 }
 assert.deepEqual(scenes.find(s=>s.slug==='prefill-parallel').steps.map(x=>x.split('：')[0]),['TP','DEP','PP','CP']);
 assert.equal(scenes.find(s=>s.slug==='gpu-mechanisms').steps.length,12);
});
