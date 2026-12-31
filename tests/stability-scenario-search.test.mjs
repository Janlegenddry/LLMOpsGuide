import test from 'node:test';import assert from 'node:assert/strict';
import {scenarios}from '../src/lib/stability-evidence-map.mjs';
import {findStabilityScenarios,compactStabilityScenarios,scenarioCategories}from '../src/lib/stability-scenario-search.ts';
const ids=a=>a.map(x=>x.id);
test('all 77 evidence cases are discoverable by precise title and partition into explicit categories',()=>{
 const all=findStabilityScenarios('');assert.equal(all.length,77);const byCategory=scenarioCategories.slice(1).flatMap(c=>findStabilityScenarios('',c.id));assert.equal(byCategory.length,77);assert.equal(new Set(ids(byCategory)).size,77);for(const s of all)assert.ok(findStabilityScenarios(s.label).some(x=>x.id===s.id),s.label);
 assert.deepEqual(ids(findStabilityScenarios('ＳｉｎｇＧｕａｒｄ','request')),['agent-guard-decision-contract']);
 assert.deepEqual(ids(findStabilityScenarios('_rope_buffers','release')),['ascend-rc2-ready-contract']);
 assert.deepEqual(ids(findStabilityScenarios('guardrail logprobs','cache')),[]);
 assert.ok(ids(findStabilityScenarios('RDMA')).includes('rdma-credit'));
 assert.deepEqual(findStabilityScenarios('unmatched-000xyz'),[]);
});
test('compaction includes newest relevant scenarios and keeps selected match visible, with full expansion',()=>{
 const all=findStabilityScenarios(''),defaults=compactStabilityScenarios(all,{defaultBrowse:true});
 assert.equal(defaults.length,6);assert.ok(ids(defaults).includes('ready'));assert.ok(ids(defaults).includes('lora-overlap-distributed-admission'));assert.ok(ids(defaults).includes('mamba-draft-checkpoint-rollback'));
 for(const s of all){const compact=compactStabilityScenarios(all,{defaultBrowse:true,selected:s.id});assert.ok(compact.length<=6);assert.ok(ids(compact).includes(s.id));}
 assert.deepEqual(compactStabilityScenarios(all,{expanded:true}),all);
 const empty=findStabilityScenarios('unmatched-000xyz');assert.deepEqual(compactStabilityScenarios(empty,{selected:'ready'}),[]);
 const match=findStabilityScenarios('guardrail logprobs','request');assert.deepEqual(ids(compactStabilityScenarios(match,{selected:'ready'})),['agent-guard-decision-contract']);
});

test("older rc2/guard remain discoverable after newest shortcuts change",()=>{assert.deepEqual(ids(findStabilityScenarios("_rope_buffers","release")),["ascend-rc2-ready-contract"]);assert.deepEqual(ids(findStabilityScenarios("guardrail logprobs","request")),["agent-guard-decision-contract"]);assert.deepEqual(ids(findStabilityScenarios("nixl_prepare_time_seconds","cache")),["nixl-prepare-sampling-population"]);assert.deepEqual(ids(findStabilityScenarios("MAX_LEASES","cache")),["cpu-kv-slot-lease-accounting"])});

test('new source-level scenarios search exactly and wrong category excludes',()=>{assert.deepEqual(ids(findStabilityScenarios('handle_float_kv_cache_compatibility','release')),['kv-bf16-silent-quality']);assert.deepEqual(ids(findStabilityScenarios('freeze_gc','release')),['post-warmup-freeze-gc']);assert.deepEqual(ids(findStabilityScenarios('Triton graph OOM','performance')),['spec-triton-graph-headroom']);assert.deepEqual(ids(findStabilityScenarios('Triton graph OOM','cache')),[])});

test('new MoRIIO and DBO exact source signals',()=>{assert.deepEqual(ids(findStabilityScenarios('FatalTransferError','cache')),['moriio-write-terminal-peer']);assert.deepEqual(ids(findStabilityScenarios('UBatchAbortedError','performance')),['dbo-first-error-handoff']);assert.deepEqual(ids(findStabilityScenarios('UBatchAbortedError','cache')),[])});

test('new spill and numerical source queries',()=>{assert.deepEqual(ids(findStabilityScenarios('select_chunks','cache')),['kv-preemption-spill-reuse']);assert.deepEqual(ids(findStabilityScenarios('GDN KKT','release')),['gdn-kkt-numerical-gates']);assert.deepEqual(ids(findStabilityScenarios('GDN KKT','cache')),[])});

test('new cache/artefact/first-token signals',()=>{assert.deepEqual(ids(findStabilityScenarios('StoreCircuitBreaker','cache')),['mooncake-two-plane-recovery']);assert.deepEqual(ids(findStabilityScenarios('resolved_kv_cache_dtype_signatures','cache')),['kvpool-resolved-dtype-signature']);assert.deepEqual(ids(findStabilityScenarios('tokenizer.chat_template','release')),['tool-history-template-revision']);assert.deepEqual(ids(findStabilityScenarios('_num_sampled_staging_pool','request')),['ascend-310p-async-sampling-staging']);assert.deepEqual(ids(findStabilityScenarios('_num_sampled_staging_pool','cache')),[])});

test('NIXL restore/parser error/CoW ownership exact search',()=>{assert.deepEqual(ids(findStabilityScenarios('read_page_width','cache')),['nixl-file-span-restore']);assert.deepEqual(ids(findStabilityScenarios('tool_call_parser_invocations_total','request')),['parser-invocation-error-coverage']);assert.deepEqual(ids(findStabilityScenarios('capture_prefill_tails','cache')),['hybrid-cow-source-ownership']);assert.deepEqual(ids(findStabilityScenarios('capture_prefill_tails','request')),[])});

test('new Mamba/spec/worker/DCP/Push precise categories',()=>{for(const [q,cat,id]of [['page_aligned_continuations','cache','mamba-continuation-page-cut'],['long_prefill_token_threshold','request','spec-prefill-threshold-width'],['sync_prefix_caching_from_workers','cache','worker-scheduler-prefix-sync'],['VLLM_DIRECT_DCP_TIMEOUT_SECONDS','release','direct-dcp-timeout-epoch'],['_build_attention_transfer_arrays','cache','mooncake-push-zero-component']])assert.deepEqual(ids(findStabilityScenarios(q,cat)),[id]);assert.deepEqual(ids(findStabilityScenarios('VLLM_DIRECT_DCP_TIMEOUT_SECONDS','cache')),[])});

test('KVPP layout and LoRA metadata exact categories',()=>{for(const [q,cat,id]of [['validate_kvpp_layout','cache','kvpp-layout-contiguous-broadcast'],['_get_lora_b_ptr','release','lora-pointer-metadata-lifetime']])assert.deepEqual(ids(findStabilityScenarios(q,cat)),[id]);assert.deepEqual(ids(findStabilityScenarios('_get_lora_b_ptr','cache')),[])});

test('three newest exact source routes and category exclusions',()=>{for(const [q,cat,id]of [['_resolve_offload_cache_dtype','cache','offload-layer-dtype-namespace'],['load_admitted_loras','release','lora-overlap-distributed-admission'],['_prepare_mamba_prefill_inputs','request','mamba-draft-checkpoint-rollback']])assert.deepEqual(ids(findStabilityScenarios(q,cat)),[id]);assert.deepEqual(ids(findStabilityScenarios('load_admitted_loras','cache')),[])});
