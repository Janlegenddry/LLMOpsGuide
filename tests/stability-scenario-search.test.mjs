import test from 'node:test';import assert from 'node:assert/strict';
import {scenarios}from '../src/lib/stability-evidence-map.mjs';
import {findStabilityScenarios,compactStabilityScenarios,scenarioCategories}from '../src/lib/stability-scenario-search.ts';
const ids=a=>a.map(x=>x.id);
test('all 51 evidence cases are discoverable by precise title and partition into explicit categories',()=>{
 const all=findStabilityScenarios('');assert.equal(all.length,51);const byCategory=scenarioCategories.slice(1).flatMap(c=>findStabilityScenarios('',c.id));assert.equal(byCategory.length,51);assert.equal(new Set(ids(byCategory)).size,51);for(const s of all)assert.ok(findStabilityScenarios(s.label).some(x=>x.id===s.id),s.label);
 assert.deepEqual(ids(findStabilityScenarios('ＳｉｎｇＧｕａｒｄ','request')),['agent-guard-decision-contract']);
 assert.deepEqual(ids(findStabilityScenarios('_rope_buffers','release')),['ascend-rc2-ready-contract']);
 assert.deepEqual(ids(findStabilityScenarios('guardrail logprobs','cache')),[]);
 assert.ok(ids(findStabilityScenarios('RDMA')).includes('rdma-credit'));
 assert.deepEqual(findStabilityScenarios('unmatched-000xyz'),[]);
});
test('compaction includes newest relevant scenarios and keeps selected match visible, with full expansion',()=>{
 const all=findStabilityScenarios(''),defaults=compactStabilityScenarios(all,{defaultBrowse:true});
 assert.equal(defaults.length,6);assert.ok(ids(defaults).includes('ready'));assert.ok(ids(defaults).includes('ascend-rc2-ready-contract'));assert.ok(ids(defaults).includes('agent-guard-decision-contract'));
 for(const s of all){const compact=compactStabilityScenarios(all,{defaultBrowse:true,selected:s.id});assert.ok(compact.length<=6);assert.ok(ids(compact).includes(s.id));}
 assert.deepEqual(compactStabilityScenarios(all,{expanded:true}),all);
 const empty=findStabilityScenarios('unmatched-000xyz');assert.deepEqual(compactStabilityScenarios(empty,{selected:'ready'}),[]);
 const match=findStabilityScenarios('guardrail logprobs','request');assert.deepEqual(ids(compactStabilityScenarios(match,{selected:'ready'})),['agent-guard-decision-contract']);
});
