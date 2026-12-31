import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const f=JSON.parse(readFileSync(new URL('../src/lib/llada-live-gguf-fixture.json',import.meta.url)));
test('80 actual manifest combinations and true Q4_K_M header preserve bytes and slot sizes',()=>{
 assert.equal(f.combos.length,80);assert.equal(f.header_metadata.tensor_count,526);assert.equal(Object.values(f.header_metadata.types).reduce((a,b)=>a+b,0),526);
 assert.equal(Math.ceil(f.header_metadata.header_end/32)*32+f.header_metadata.tensor_bytes,5220995296);
 assert.equal(f.slot_mib.length,25);assert.equal(f.slot_mib.reduce((a,b)=>a+b,0),4744);
 for(const r of f.combos)assert.equal(r.total,r.bytes.reduce((a,b)=>a+b,0));
 assert.equal(f.combos.find(x=>x.thinker==='Q4_K_M'&&x.encoder==='original'&&x.talker==='Q5_0').total,9348854080);
 assert.equal(f.combos.find(x=>x.thinker==='Q4_K_M'&&x.encoder==='Q8_0'&&x.talker==='Q4_0_MTP').total,8066118016);
});
test('192 actual source placement controls and six negative controls preserve reserve and source semantics',()=>{
 assert.equal(f.placements.length,192);assert.equal(f.controls.length,6);
 for(const r of f.placements){const p=r.plan;assert.equal(p.reserve_mib,1280+Math.ceil(r.context/128)+(r.device==='metal'?512:0));assert.equal(p.budget_mib,r.budget);assert(p.gpu_layers>=0&&p.gpu_layers<=25);assert.equal(p.talker===null,!r.voice);}
 for(const [e,n]of [['original',17],['Q8_0',20]]){assert.equal(f.placements.find(x=>x.device==='cuda'&&x.budget===8192&&x.context===8192&&x.voice&&x.encoder_profile===e&&x.talker_profile==='Q4_0_MTP').plan.gpu_layers,n)}
 const controls=Object.fromEntries(f.controls.map(x=>[x.name,x.plan]));assert.equal(controls['unknown-auto'].gpu_layers,0);assert.equal(controls['unknown-auto'].encoder,'cpu');assert.equal(controls['manual-layers'].gpu_layers,25);assert.equal(controls['cpu-only'].gpu_layers,0);assert.equal(controls.cap.budget_mib,8192);
});
test('real preflight report on 27 synthetic schedules uses worst cycle, not median',()=>{
 assert.equal(f.timing.length,27);for(const x of f.timing){const r=x.result;assert.equal(r.combined_ms_p50,x.thinker+x.packets);assert.equal(r.combined_ms_max,x.thinker+x.packets+x.spike);assert.equal(r.status,r.combined_ms_max>400?'over_budget':'within_budget');assert.equal(r.cycles_over_budget,(x.thinker+x.packets>400?4:0)+(r.combined_ms_max>400?1:0));}
});
