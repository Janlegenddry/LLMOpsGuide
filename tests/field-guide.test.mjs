import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldPaths,judgeFieldQuiz} from '../src/lib/field-guide.ts';
import {readFileSync} from 'node:fs';
test('problem-driven pathways reference distinct existing evidence and specific reading tasks',()=>{
  assert.deepEqual(fieldPaths.map(p=>p.id),['ttft','pd-handoff','kv-identity','rsi-gate','ready-first-request','503-endpoint-ejection','stream-final-contract','version-fence','startup-fault-domain','running-kv-reclaim','shutdown-host-reclaim','agent-replay-fidelity','step-wall-regression','capacity-isolation-gate','multimodal-release-gate','request-migration-contract','pd-topology-coverage','rsi-trial-cost','simulator-calibration','cache-failure-domain','weight-token-attribution','ascend-decode-writeback','pd-revision-rollout','certified-admission','tiered-kv-shard-read','pd-host-receive-drain','literal-think-tool-boundary','multi-prompt-pd-child-identity','pd-role-switch-drain','weight-update-integrity','input-semantic-integrity','kv-pending-pin-pressure','pd-cancellation-health-stall','post-verify-graph-fallback']);
  const radar=JSON.parse(readFileSync(new URL('../src/content/radar.json',import.meta.url),'utf8'));
  const ids=new Map(radar.map(r=>[r.id,r]));
  for(const p of fieldPaths){
    assert.ok(p.first&&p.boundary&&p.evidence.length===3&&p.branches.length===2);
    const extras={'kv-identity':['/radar/sglang-dsv41-swa-bounded-replay-window-ownership/#report-experiments'],'pd-topology-coverage':['/radar/vllm-nixl-requested-remote-tp-handshake-contract/#report-mechanism','/radar/sglang-pd-dsa-index-k-layout-registration-contract/#report-mechanism'],'ready-first-request':['/radar/ascend-triton-request-shape-specialization-first-use-stall/#report-mechanism']};
    const expectedStages=['原理','公开案例','动手验证','补充反例',...(p.id==='rsi-gate'?['独立裁判']:[]),...(extras[p.id]||[]).map(()=> '源码复验'),...(p.id==='rsi-trial-cost'?['存储复用']:[]),...(p.id==='weight-update-integrity'?['故障反例']:[]),...(p.id==='running-kv-reclaim'?['回退反例']:[]),...(p.id==='startup-fault-domain'?['配置反例']:[])];
    if(extras[p.id])assert.deepEqual(p.links.slice(4).map(x=>x.href),extras[p.id]);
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
