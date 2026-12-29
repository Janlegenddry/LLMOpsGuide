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

import {causalKVState} from '../src/lib/harnessworld-rich-kv.mjs';
test('Q5 always attends to four cached pairs and the current pair; never future K/V',()=>{
 const values=[0,0,0,0,5,100];
 const output=positions=>positions.reduce((sum,pos)=>sum+values[pos-1],0)/positions.length;
 assert.equal(output([1,2,3,4]),0); // omitted self: wrong
 assert.equal(output([1,2,3,4,5,6]),17.5); // future leak: wrong
 for(const mode of [0,1])for(const progress of [0,.25,.5,.74,.75,.99,1]){
  const kv=causalKVState(progress);assert.deepEqual(kv.attended,[1,2,3,4,5]);
  assert.equal(output(kv.attended),1); // equal scores: current token changes the result
  assert.equal(kv.retained,progress>=.75);
  const svg=renderScene('kv-twelve',0,mode,progress);
  for(const kind of ['K','V']){
   const positions=[...svg.matchAll(new RegExp('data-kv-attended="(\\d+)" data-kv-kind="'+kind+'"','g'))].map(m=>Number(m[1]));
   assert.deepEqual(positions,kv.attended);
  }
  assert.match(svg,/5 对均参与/);
  assert.match(svg,kv.retained?/已留存/:/当前投影/);
 }
});

test('The fixed 14-lesson player has a separate non-overlay control bar and keyboard-focusable diagram',()=>{
 const html=fs.readFileSync(new URL('../src/pages/labs/harnessworld/[slug].astro',import.meta.url),'utf8');
 assert.match(html,/class="hw-screen" tabindex="0" role="region"/);
 assert.match(html,/class="hw-overlay" role="group" aria-label="动画播放器控制"/);
 assert.match(html,/\.hw-overlay\{position:relative;/);
 assert.doesNotMatch(html,/\.hw-overlay\{[^}]*position:absolute/);
 assert.match(html,/\.hw-frame:fullscreen\{[^}]*grid-template-rows:minmax\(0,1fr\) auto/);
 assert.match(html,/data-exit-fullscreen aria-label="退出全屏"/);
 assert.match(html,/<video controls muted playsinline loading="lazy" preload="none" width="1080" height="1202"[^>]+poster=\{[^\n]+src=\{/);
 const index=fs.readFileSync(new URL('../src/components/ExternalAnimationReferences.astro',import.meta.url),'utf8');
 assert.match(index,/<video controls playsinline muted loading="lazy" preload="none"[^>]+poster=\{[^\n]+src=\{/);
 // Native controls/src/poster remain available without custom JS while neither
 // route requests MP4 metadata before playback. Intrinsic video ratio is reserved.
 assert.match(html,/\.hw-movie video\{[^}]*aspect-ratio:1080 \/ 1202/);
});
