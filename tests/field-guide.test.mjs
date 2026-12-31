import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldPaths,judgeFieldQuiz} from '../src/lib/field-guide.ts';
import {readFileSync} from 'node:fs';
test('problem-driven pathways reference distinct existing evidence and specific reading tasks',()=>{
  assert.deepEqual(fieldPaths.map(p=>p.id),['ttft','pd-handoff','kv-identity','rsi-gate','ready-first-request','503-endpoint-ejection','stream-final-contract','version-fence','startup-fault-domain','running-kv-reclaim','shutdown-host-reclaim','agent-replay-fidelity','step-wall-regression','capacity-isolation-gate','multimodal-release-gate','request-migration-contract','pd-topology-coverage','rsi-trial-cost','simulator-calibration','cache-failure-domain','weight-token-attribution','ascend-decode-writeback','pd-revision-rollout','certified-admission','tiered-kv-shard-read','pd-host-receive-drain','literal-think-tool-boundary','multi-prompt-pd-child-identity','pd-role-switch-drain','weight-update-integrity','input-semantic-integrity','kv-pending-pin-pressure','pd-cancellation-health-stall','post-verify-graph-fallback','wide-ep-hot-rank','draft-parent-history','graph-buffer-lifetime','ragged-cp-address','pp-shutdown-vote','remote-weight-abort','embedding-tier-decision','npu-mirrorless-replay','agent-tool-wait-prefetch','thinking-empty-answer','pd-replicated-checksum','pd-pp-poll-flush','ascend-moe-sdma-prefill','sglang-adp-cli-migration','tool-parser-name-grammar','padded-shared-expert-parity','catlass-jit-cache-race','mamba-backup-metric-mismatch','nightly-regression-signal','latency-slo-population','wide-ep-repair-proof','kv-recurrent-hit-boundary','kv-late-instruction-prefix','benchmark-warm-cache-completion','pd-draft-head-mapping','rdma-wr-credit-drain','pd-affinity-capacity','mtp-draft-weight-ready','pp-activation-wire-contract','loop-kv-topology-capacity','tepd-stale-embedding-409','kv-residency-event-privacy','mrv2-mixed-seq-lens','pid1-runtime-exit','pd-commit-swa-step-wall','pd-ipv6-bootstrap-control','tp-shutdown-rpc-drain','long-schema-cpu-tpot','lpm-fresh-head-load','pd-ready-result-post-gap','engram-prefill-scratch-oom','hyv4-projected-mla-init','a5-core-wheel-topology','abort-sibling-rid-identity','glm54-fp8-scale-quality-gate','cpu-offload-prefix-self-eviction','spec-draft-target-pairing-modality','pd-state-component-registration','pd-decode-local-poll-admission','pd-rebootstrap-cache-accounting','pd-proxy-bootstrap-readiness','hicache-writeback-registration-boundary','ascend-rc2-ready-contract','agent-guard-decision-contract','cpu-kv-slot-lease-accounting','nixl-prepare-sampling-population','post-warmup-freeze-gc','kv-bf16-silent-quality','spec-triton-graph-headroom','moriio-write-terminal-peer','dbo-first-error-handoff','kv-preemption-spill-reuse','gdn-kkt-numerical-gates','mooncake-two-plane-recovery','kvpool-resolved-dtype-signature','tool-history-template-revision','ascend-310p-async-sampling-staging','nixl-file-span-restore','parser-invocation-error-coverage','hybrid-cow-source-ownership','mamba-continuation-page-cut','spec-prefill-threshold-width','worker-scheduler-prefix-sync','direct-dcp-timeout-epoch','mooncake-push-zero-component','kvpp-layout-contiguous-broadcast','lora-pointer-metadata-lifetime','offload-layer-dtype-namespace','lora-overlap-distributed-admission','mamba-draft-checkpoint-rollback']);
  const radar=JSON.parse(readFileSync(new URL('../src/content/radar.json',import.meta.url),'utf8'));
  const ids=new Map(radar.map(r=>[r.id,r]));
  for(const p of fieldPaths){
    assert.ok(p.first&&p.boundary&&p.evidence.length===3&&p.branches.length===2);
    const extras={'stream-final-contract':['/radar/vllm-kimi-k3-empty-response-xtml-eof-gates/#report-acceptance'],'thinking-empty-answer':['/radar/vllm-kimi-k3-empty-response-xtml-eof-gates/#report-experiments'],'long-schema-cpu-tpot':['/radar/sglang-deepseek-streaming-invoke-tail-cursor/#report-mechanism'],'shutdown-host-reclaim':['/radar/sglang-dwdp-expert-vmm-release-device-fence/#report-mechanism'],'pd-host-receive-drain':['/radar/vllm-p2p-disconnect-same-poll-write-fence/#report-mechanism'],'pd-role-switch-drain':['/radar/sglang-nixl-pd-role-switch-resource-teardown-fence/#report-mechanism'],'kv-identity':['/radar/sglang-dsv41-swa-bounded-replay-window-ownership/#report-experiments','/radar/autoregressive-kv-cache-request-ownership-vllm-sglang/#report-mechanism','/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-mechanism'],'pd-topology-coverage':['/radar/vllm-nixl-requested-remote-tp-handshake-contract/#report-mechanism','/radar/sglang-pd-dsa-index-k-layout-registration-contract/#report-mechanism'],'ready-first-request':['/radar/ascend-triton-request-shape-specialization-first-use-stall/#report-mechanism']};
    const expectedStages=['原理','公开案例','动手验证','补充反例',...(p.id==='rsi-gate'?['独立裁判']:[]),...(extras[p.id]||[]).map(()=> '源码复验'),...(p.id==='kv-identity'?['机制复验']:[]),...(p.id==='ttft'?['同步反例']:[]),...(p.id==='multimodal-release-gate'?['语义反例']:[]),...(p.id==='rsi-trial-cost'?['存储复用']:[]),...(p.id==='weight-update-integrity'?['故障反例']:[]),...(p.id==='running-kv-reclaim'?['回退反例']:[]),...(p.id==='startup-fault-domain'?['配置反例']:[])];
    if(extras[p.id])assert.deepEqual(p.links.slice(4,4+extras[p.id].length).map(x=>x.href),extras[p.id]);
    if(p.id==='kv-identity')assert.equal(p.links.at(-1).href,'/radar/impala-quicksave-hybrid-checkpoint-branch-cache/#report-mechanism');
    if(p.id==='ttft')assert.equal(p.links.at(-1).href,'/radar/impala-equal-time-prefill-dep-wave-gate/#report-mechanism');
    if(p.id==='multimodal-release-gate')assert.equal(p.links.at(-1).href,'/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-acceptance');
    assert.deepEqual(p.links.map(l=>l.stage),expectedStages);
    assert.equal(new Set(p.links.map(l=>l.href)).size,expectedStages.length);
    if(p.id==='rsi-gate')assert.equal(p.links.at(-1).href,'/rsi/#mindie-matched-audit');
    if(p.id==='rsi-trial-cost')assert.equal(p.links.at(-1).href,'/radar/ascend-l5-weightvault-engram-restart-ownership-contract/#report-mechanism');
    if(p.id==='weight-update-integrity')assert.equal(p.links.at(-1).href,'/radar/vllm-weight-transfer-rendezvous-error-cleanup-boundary/#report-mechanism');
    if(p.id==='running-kv-reclaim')assert.equal(p.links.at(-1).href,'/radar/sglang-minimax-sparse-kv-retraction-cpu-copy-contract/#report-mechanism');
    if(p.id==='startup-fault-domain')assert.equal(p.links.at(-1).href,'/radar/ascend-deepseek-v41-kv-dtype-static-admission-contract/#report-mechanism');
    for(const link of p.links){
      assert.match(link.href,/^\/(?:[a-z0-9-]+\/)+(?:#[a-z0-9-]+)?$/);
      assert.ok(link.task.length>8);
      const report=link.href.match(/^\/radar\/([^/]+)\/#report-([a-z-]+)$/);
      if(report) assert.ok(ids.get(report[1])?.report?.sections.some(s=>s.id===report[2]),link.href);
    }
  }
});
test('all answer choices have explicit reasoning, valid answers and a distinct no-evidence state',()=>{
  for(const p of fieldPaths){
    assert.equal(p.quiz.choices.length,3);
    assert.equal(judgeFieldQuiz(p.quiz,null).state,'unanswered');
    assert.equal(judgeFieldQuiz(p.quiz,Infinity).state,'unanswered');
    for (let i=0;i<3;i++){const verdict=judgeFieldQuiz(p.quiz,i);assert.equal(verdict.state,i===p.quiz.correct?'correct':'incorrect');assert.equal(verdict.feedback,p.quiz.choices[i].feedback);}
    assert.equal(judgeFieldQuiz(p.quiz,-1).state,'unanswered');
    assert.equal(judgeFieldQuiz(p.quiz,3).state,'unanswered');
  }
});
