import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import {groupSotaRecords,sotaGroupKey,matchesSota,readSotaFilter,writeSotaFilter} from '../src/lib/sota-filter.ts';
const records=JSON.parse(readFileSync(new URL('../src/content/sota.json',import.meta.url),'utf8'));
const get=id=>records.find(r=>r.id===id);
test('exact same-model and publisher grouping, verified Kimi alias only, no mixing near names',()=>{
 const g=groupSotaRecords(records);
 const k=g.get(sotaGroupKey(get('kimi-k3-2-flash-api')));
 assert.deepEqual(k.map(r=>r.kind),['release','api','api']);assert.equal(k.length,3);
 assert.equal(k.filter(r=>r.kind==='open-weights').length,0);
 for(const id of ['glm-5-4-api','minicpm-o-5-5-api'])assert.deepEqual(g.get(sotaGroupKey(get(id))).map(r=>r.kind),['api','open-weights']);
 assert.notEqual(sotaGroupKey(get('mistral-5-flash-preview-open-weights')),sotaGroupKey(get('mistral-5-nano-preview-open-weights')));
 const altered={...get('kimi-k3-2-flash-api'),sources:[]};assert.notEqual(sotaGroupKey(altered),sotaGroupKey(get('kimi-k3-2-flash-product-release')));
 assert.notEqual(sotaGroupKey({...get('kimi-k3-2-flash-api'),publisher:'Moonshot AI · Other Host'}),sotaGroupKey(get('kimi-k3-2-flash-product-release')));
});
test('event kind and full model or publisher query compose independently',()=>{
 assert.equal(records.filter(r=>matchesSota(r,{query:'kimi k3.2 flash',kind:'api'})).length,2);
 assert.equal(records.filter(r=>matchesSota(r,{query:'kimi',kind:'open-weights'})).length,0);
 assert.equal(records.filter(r=>matchesSota(r,{query:'Ｍｏｏｎｓｈｏｔ AI',kind:'all'})).length,3);
 assert.equal(records.filter(r=>matchesSota(r,{query:'Mistral 5 Nano Preview',kind:'all'})).length,1);
 assert.equal(records.filter(r=>matchesSota(r,{query:'not-found-77414',kind:'all'})).length,0);
});
test('query state preserves original fragments unless explicit filter clears a pinned record',()=>{
 const old=new URL('https://site.example/sota/?keep=1#agent-venus-open-weights');
 const next=writeSotaFilter(old,{query:'Kimi',kind:'api'});
 assert.equal(next.hash,old.hash);assert.equal(next.searchParams.get('keep'),'1');assert.deepEqual(readSotaFilter(next.searchParams),{query:'Kimi',kind:'api'});
 assert.equal(writeSotaFilter(next,{query:'',kind:'all'},true).hash,'');assert.deepEqual(readSotaFilter(new URLSearchParams('kind=invalid')),{query:'',kind:'all'});
});
test('SeedWorld invited preview is one release event, not a verified weights or public API event',()=>{
 const s=get('seedworld-1-0-preview-official-launch');assert.ok(s);assert.equal(s.kind,'release');assert.match(s.access,/邀测/);assert.match(s.access,/未发现官方可下载权重/);assert.deepEqual(groupSotaRecords(records).get(sotaGroupKey(s)).map(r=>r.kind),['release']);assert.equal(records.filter(r=>matchesSota(r,{query:'SeedWorld',kind:'open-weights'})).length,0);
});
