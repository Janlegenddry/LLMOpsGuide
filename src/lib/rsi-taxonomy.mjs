// Explicit editorial taxonomy: a broad topic tag is not evidence of a closed loop.
export const rsiGroups=[
 {id:'core',title:'方法与闭环研究',description:'研究、优化框架或验证方法：提案、实验、独立验收和知识复用。部分只覆盖闭环中的一环。'},
 {id:'project',title:'InferRSI 开源项目',description:'专指同名项目的版本、PR 与评估协议，不代表整个推理 RSI 领域。'},
 {id:'related',title:'相邻的推理基础设施',description:'模拟、状态一致性、服务契约与调度等能力，可为闭环提供工具或验收约束，本身不证明递归自进化。'}
];
export const rsiStages=[
 {id:'diagnose',title:'诊断',detail:'从同一负载的真实瓶颈与 Trace 开始',artifact:'基线、瓶颈证据、约束'},
 {id:'propose',title:'提案',detail:'Agent 产生可逆候选与明确假设',artifact:'候选差异、预期、预算'},
 {id:'experiment',title:'匹配实验',detail:'同模型、硬件、负载与测量窗口',artifact:'对照组、原始结果、资源账'},
 {id:'verify',title:'独立验收',detail:'固定裁判，覆盖失败、冷启和输出正确性',artifact:'独立证据、反例、晋级判定'},
 {id:'promote',title:'灰度 / 批准',detail:'隔离、审查、真实服务 SLO 与可回退性',artifact:'准入记录、灰度、回退'},
 {id:'retain',title:'经验复用',detail:'保存适用条件、失败路线与可复验材料',artifact:'经验条目、版本、复验触发'}
];
const entries={
 'vllm-weight-transfer-rendezvous-error-cleanup-boundary':['related','verify','初始化异常、RPC退场与服务恢复独立验收'],
 'ascend-l5-weightvault-engram-restart-ownership-contract':['related','experiment','重启资源复用、严格命中与独立验收'],
 'fastrsi-generation-rebuild-fresh-certification':['core','experiment','候选切换、代际重建与独立冷态认证'],
 'assay-inference-rsi-independent-acceptance':['core','verify','局部加速不能替代全栈独立测量'],
 'evoserve-h20-restart-slo-rsi':['core','promote','同负载 SLO、完整输出与重启后的证据'],
 'aiperf-adaptive-search-rsi-evidence-boundary':['core','experiment','搜索结果是候选，不等于上线许可'],
 'armil-independent-verification-serving-rsi':['core','verify','把提案方与判卷方分离'],
 'meta-asea-independent-production-validation-rsi':['core','verify','独立生产判卷、曝光互斥与回退（广告推理证据，LLM迁移待验）'],
 'rsinfer-cold-rebuild-release-gate':['core','verify','热态通过仍需独立冷态重建'],
 'adaption-autoscientist-inference-rsi-gates':['core','retain','跨任务历史价值与盲测预算'],
 'herschel-production-inference-rsi-evidence-loop':['core','diagnose','真实瓶颈、有限采集、受控实验与专家灰度'],
 'anydev-auto-verifier-paired-replay-rsi':['core','verify','固定 checker、同快照独立 Replay，VLA 证据非 LLM'],
 'inferrsi-pr534-catalog-rope-evidence-gates':['project','promote','开放 PR 与热态加速都不是上线证据'],
 'inferrsi-v034-measurement-check-status-gate':['project','verify','测量状态缺失时不应给性能通过分'],
 'inferrsi-v031-frozen-p1-evidence-validity':['project','verify','冻结 P1 资格不等于候选加速'],
 'inferrsi-v030-evidence-gated-optimization':['project','propose','先诊断瓶颈，再对照验证知识开关'],
 'sglang-overlap-weight-version-token-attribution':['related','verify','在线权重切换的 Token 归属和版本证据'],
  'sglang-responses-truncation-request-input-output-contract':['related','verify','输入语义完整性与输出预算独立验收'],
 'sglang-simulator-native-intent-dp-calibration':['related','experiment','CPU 筛候选与真实 H20 标定的边界'],
 'drex-decision-model-serving-contract':['related','diagnose','决策模型的服务质量与计量标准'],
 'vllm-sleep-drain-wake-control-race':['related','promote','排空、唤醒与完整服务准入的状态一致性'],
 'vllm-resumable-streaming-output-ledger-contract':['related','verify','生成、连接、交付与确认分别记账'],
 'vime-v040-weight-sync-checker-trace-replay-contract':['related','verify','训练—推理权重一致性、代际恢复与固定序列验证'],
 'async-resource-retirement-cuda-vmm-nixl-contract':['related','promote','异步资源排空、隔离和代际恢复契约'],
 'evolving-infra-agent-branch-kv-refcount-phase-contract':['related','experiment','分支引用、KV 生命周期与 P/D 角色切换']
};
export function classifyRsi(record){
 if(!record?.topics?.includes('推理 RSI'))return null;
 const entry=Object.hasOwn(entries,record.id)?entries[record.id]:null;
 return entry?{group:entry[0],stage:entry[1],focus:entry[2],curated:true}:{group:'related',stage:null,focus:'相关方向 · 待进一步归类',curated:false};
}
export function rsiAtlas(records){
 return records.flatMap(record=>{const classification=classifyRsi(record);return classification?[{record,...classification}]:[];})
  .sort((a,b)=>String(b.record.reviewedAt||'').localeCompare(String(a.record.reviewedAt||''))||a.record.id.localeCompare(b.record.id));
}
