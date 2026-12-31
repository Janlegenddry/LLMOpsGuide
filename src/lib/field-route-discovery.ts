import type { FieldPath } from './field-guide';

export const fieldCategories = [
  {id:'all',label:'全部'},
  {id:'request',label:'请求与协议'},
  {id:'cache',label:'缓存与 P/D'},
  {id:'release',label:'交付与变更'},
  {id:'performance',label:'性能与 RSI'},
] as const;
export type FieldCategory = typeof fieldCategories[number]['id'];
const groups: Record<Exclude<FieldCategory,'all'>,string[]> = {
  request:['ttft','503-endpoint-ejection','stream-final-contract','agent-replay-fidelity','certified-admission','literal-think-tool-boundary','input-semantic-integrity','thinking-empty-answer','tool-parser-name-grammar','latency-slo-population','abort-sibling-rid-identity'],
  cache:['pd-handoff','kv-identity','running-kv-reclaim','pd-topology-coverage','cache-failure-domain','ascend-decode-writeback','tiered-kv-shard-read','pd-host-receive-drain','multi-prompt-pd-child-identity','pd-role-switch-drain','kv-pending-pin-pressure','pd-cancellation-health-stall','embedding-tier-decision','agent-tool-wait-prefetch','pd-replicated-checksum','pd-pp-poll-flush','mamba-backup-metric-mismatch','kv-recurrent-hit-boundary','kv-late-instruction-prefix','pd-draft-head-mapping','rdma-wr-credit-drain','pd-affinity-capacity','tepd-stale-embedding-409','kv-residency-event-privacy','mrv2-mixed-seq-lens','pd-ipv6-bootstrap-control','lpm-fresh-head-load','pd-ready-result-post-gap','cpu-offload-prefix-self-eviction','pd-state-component-registration','pd-decode-local-poll-admission'],
  release:['ready-first-request','version-fence','startup-fault-domain','shutdown-host-reclaim','capacity-isolation-gate','multimodal-release-gate','request-migration-contract','weight-token-attribution','pd-revision-rollout','weight-update-integrity','pp-shutdown-vote','remote-weight-abort','sglang-adp-cli-migration','catlass-jit-cache-race','nightly-regression-signal','wide-ep-repair-proof','mtp-draft-weight-ready','pp-activation-wire-contract','loop-kv-topology-capacity','pid1-runtime-exit','tp-shutdown-rpc-drain','hyv4-projected-mla-init','a5-core-wheel-topology','glm54-fp8-scale-quality-gate','spec-draft-target-pairing-modality'],
  performance:['rsi-gate','step-wall-regression','rsi-trial-cost','simulator-calibration','post-verify-graph-fallback','wide-ep-hot-rank','draft-parent-history','graph-buffer-lifetime','ragged-cp-address','npu-mirrorless-replay','ascend-moe-sdma-prefill','padded-shared-expert-parity','benchmark-warm-cache-completion','pd-commit-swa-step-wall','long-schema-cpu-tpot','engram-prefill-scratch-oom'],
};
// Explicit local labels: do not expand a term to unrelated routes.
const aliases: Record<string,string[]> = {
  ttft:['首token','首字时延','首包慢','GPU低利用率','DEP rank 等待','Equal-Time Prefill','collective 等待'],
  'abort-sibling-rid-identity':['job_1 job_10','group abort','取消误伤','matches_abort_group','rid前缀','AbortConsumedReq','exact_match取消'],
  'pd-decode-local-poll-admission':['ACK admission','Decode poll gap','SGLANG_OPT_SCHEDULER_SHM_SYNC','metadata gate MIN','513 Gloo fallback','kind pd SHM'],
  'pd-state-component-registration':['NIXL missing mamba','state layout mismatch','outer state component','registration.keys.state','最后state chunk','SWA Mamba缺组件','state count guard'],
  'cpu-offload-prefix-self-eviction':['CPU KV 满载','self eviction','evict_before','stores_ended','CPU offload prefix','连续可达前缀','首miss尾块'],
  'spec-draft-target-pairing-modality':['VL-only DSpark','GGUF tokenizer','draft target pairing','Duplex draft','Markov conf配对','投机草稿模态'],
  'glm54-fp8-scale-quality-gate':['GLM5.4 FP8','weight_block_size','MegaMoE精度','UE8M0 mantissa','量化精度回归','FP8效果下降'],
  'a5-core-wheel-topology':['950DT 28核','9572 EP','MegaMoE core','L0 mesh flag','DeepGEMM capability','28-core EP','950DT wheel','A4W4 dry-run'],
  'hyv4-projected-mla-init':['q_b_proj','HYV4启动','projected MLA','HYV4Backend','backend cache scope','Sparse MLA初始化','fp8_ds_mla 656B'],
  'engram-prefill-scratch-oom':['Engram OOM','scratch OOM','global_dp_buffer_len','owned_rows','gate FP32','65536 lookup','16384 gate','950DT长prefill'],
  'pd-ready-result-post-gap':['KV post晚','ready-first','prefill result ready','copy_done MIN','采样到KV post','上一批结果退休','P侧未post'],
  'lpm-fresh-head-load':['LPM负载','129 requests','num_waiting_uncached_tokens','fresh head','phantom prefill','LPM快路径'],
  'long-schema-cpu-tpot':['schema TPOT','detokenize','TokenIdsView','Muse reasoning','EngineCore CPU','GPU低利用率','长上下文结构化输出','fragmented assistant','DSML tail scan','pending_scan_pos','regex重扫','工具参数CPU'],
  'tp-shutdown-rpc-drain':['committed RPC','RPC drain','rank0返回','death pipe','shutdown readable','已提交RPC','TP关停前缀'],
  'pd-ipv6-bootstrap-control':['IPv6 bootstrap','register_dp_rank','query_dp_ranks','DP rank查不到','裸IPv6','FORCE_QUERY_PREFILL_DP_RANK'],
  'pd-commit-swa-step-wall':['metadata clone','SWA deferred clear','PD commit step wall','交接后抖动','defer_swa_mapping','scalar metadata'],
  'pid1-runtime-exit':['PID1 Completed','scheduler crash Completed','runtime退出码','OnFailure','sys.exit(0)','PID 1故障退出'],
  'mrv2-mixed-seq-lens':['507035','MRV2 seq_lens','FlashMLA mixed','投机拒绝长度','混合批越界','decoder_append_prefill'],
  'kv-residency-event-privacy':['residency-only','KV事件脱敏','KV snapshot privacy','canonical caller hash','KV事件ZDR'],
  'tepd-stale-embedding-409':['TEPD 409','MM_EMBEDDING_MISSING_CACHE_MISS','selective encoder','metadata-only 409','SWA窗口图片缺失'],
  'loop-kv-topology-capacity':['Nanbeige KV','22物理层 44逻辑层','loop KV','PP1 guard','循环层KV容量'],
  'pp-activation-wire-contract':['PP激活错位','PP activation','SP key order','PCP local tokens','FP32 residual','PP dtype'],
  'pd-affinity-capacity':['EvoDP','rank capacity gate','prefix热点rank','aged spill','队首保护'],
  'mtp-draft-weight-ready':['MTP接受率0','mtp.fc.weight','draft权重漏加载','qkv incomplete','MTP full load'],
  'pd-draft-head-mapping':['draft head错配','dcp_sharded','pair_shards','NIXL零失败'],
  'rdma-wr-credit-drain':['bad_wr','QP credit','CQ outstanding','RDMA失败尾部'],
  'kv-recurrent-hit-boundary':['state96','recurrent checkpoint','Mamba命中错答','Mamba state超界'],
  'kv-late-instruction-prefix':['晚到developer','inline system','late instruction','Jinja sentinel','Dev指令前移'],
  'benchmark-warm-cache-completion':['空percentile','Warm-cache all-failed','DONE-only','0ms TPOT','无样本延迟'],
  'nightly-regression-signal':['Nightly红灯','check-all-jobs','SIGKILL -9','NPU新回归'],
  'latency-slo-population':['evaluated_total','烧预算','SLO分母','burn rate','缺失分子'],
  'wide-ep-repair-proof':['IRO','双闭门','原位修复','Wide-EP恢复','修复期503'],
  'tool-parser-name-grammar':['未声明工具','phantom index','param_key','Xing parser','forward unknown'],
  'padded-shared-expert-parity':['BailingMLP','静默通道丢失','padded TP','Ling3.3 shared expert'],
  'catlass-jit-cache-race':['CATLASS cold cache','目录flock','QSFA编译失败','编译竞态'],
  'mamba-backup-metric-mismatch':['Mamba backup bytes','host-only checkpoint','备份指标零','pending ack'],
  'pd-cancellation-health-stall':['取消风暴','A3 /health','not-dispatched','liveness 误重启','410 marker'],
  'wide-ep-hot-rank':['Wide-EP','专家热rank','EPLB','LPLB','DBO','EP 扩宽'],
  'graph-buffer-lifetime':['CUDA700','FP8 gather','graph buffer lifetime','回放非法地址','缓冲区所有权'],
  'ragged-cp-address':['ragged CP','CP尾部错址','MTP seed address','source rank offset'],
  'draft-parent-history':['draft parent','投机接受率','top-k多分支','草稿KV索引'],
  'pp-shutdown-vote':['shutdown vote','PP暂停退场','peer vote','world fence'],
  'remote-weight-abort':['remote instance abort','seed中途失败','参数ordinal','权重状态头','status-header-v1','seed HTTP detail'],
  'embedding-tier-decision':['Embedding L3','encoder cache','多模态缓存选择','buffer-only'],
  'npu-mirrorless-replay':['CANN FlashAttention','mirrorless replay','ascend padding','FP16 idle'],
  'agent-tool-wait-prefetch':['MIA tool wait','Agent工具等待','语义prefetch','剩余返回概率'],
  'thinking-empty-answer':['answer_tokens=0','空答复','thinking budget','思考复读','ThinkGuard'],
  'pd-replicated-checksum':['KV checksum mismatch','PLE short conv','Mamba2 B/C','复制state'],
  'pd-pp-poll-flush':['PD PP flush','poll slot','控制回执','TypeError None'],
  'ascend-moe-sdma-prefill':['910B SDMA','MoE AllGather microbatch','prev_rs','reserved HBM'],
  'sglang-adp-cli-migration':['enable-dp-attention','attn-dp-size','ADP CLI迁移','卡数漂移'],
  'post-verify-graph-fallback':['post-verify CUDA graph','reserve overflow','graph key bound','eager fallback','投机图降级'],
  'input-semantic-integrity':['Responses 截断','最新用户消息','truncation','输入语义','disabled','head slice'],
  'kv-pending-pin-pressure':['invalidated pending','mixed plan','CPU KV pin','不可驱逐','promotion inflight'],
  '503-endpoint-ejection':['网关503','健康实例摘流','错误归因'],
  'literal-think-tool-boundary':['字面think','tool 参数丢失','reasoning归属','跨chunk解析'],
  'stream-final-contract':['SSE','流式终态','断流','DONE'],
  'agent-replay-fidelity':['多轮回放','Agent热点'],
  'certified-admission':['过载准入','承诺保护','Nimbus','Decode节拍'],
  'pd-handoff':['PD分离','交接卡住','Decode接管'],
  'kv-identity':['unified L3','page_unified','跨TP PP统一键','跨会话KV','缓存身份','SWA 窗口归属','late layer KV','循环状态缓存','Quicksave','recurrent checkpoint','UUID 内容绑定','duplicated blocks','vLLM KV独占','同key重复满块'],
  'running-kv-reclaim':['显存OOM','Decode OOM','运行中回收'],
  'pd-topology-coverage':['PD拓扑','PP层覆盖','NIXL','Index-K 布局','远端 TP','tp_size','REGISTER'],
  'cache-failure-domain':['L3缓存故障','单段丢失','连续前缀'],
  'multi-prompt-pd-child-identity':['多prompt 串请求','多prompt P/D','batch_kv_transfer_params','子请求身份','Mooncake V2多prompt'],
  'pd-role-switch-drain':['P/D角色切换','Prefill Decode切换','teardown','executor drain','MR注销','切换失败','NIXL role switch','DList release','poisoned room'],
  'pd-host-receive-drain':['Host Receive','Mooncake host','drain ACK','接收池结算','same poll Disconnect','P2P late WRITE'],
  'tiered-kv-shard-read':['TPU三层KV','多层缓存读回','POSIX分片','连续读回'],
  'ascend-decode-writeback':['910B','昇腾共享KV','D写回','PUT GET','hybrid group'],
  'ready-first-request':['warmup','冷启动首请求','Ready探针','Triton shape','首形态编译','磁盘编译缓存'],
  'version-fence':['LoRA热更新','串版本'],
  'startup-fault-domain':['启动OOM','RDMA','多机启动'],
  'shutdown-host-reclaim':['pinned memory','宿主机内存','退出残留','DWDP VMM','expert teardown'],
  'capacity-isolation-gate':['长上下文','容量准出','租户隔离'],
  'multimodal-release-gate':['多模态','图像视频','首请求','多模态 UUID 负控'],
  'request-migration-contract':['请求迁移','无损升级','checkpoint'],
  'weight-update-integrity':['权重同步完整性','Weight Checker','全零张量','稀疏增量','固定trace','权重更新校验'],
  'weight-token-attribution':['权重热更新','token归属','weight_versions','overlap'],
  'pd-revision-rollout':['P/D滚动升级','revision配对','多版本发布','CurveBender'],
  'rsi-gate':['独立准出','推理RSI'],
  'step-wall-regression':['NPU算子','step wall','服务吞吐'],
  'rsi-trial-cost':['实验卡时','FastRSI','试验成本'],
  'simulator-calibration':['CPU simulator','DP偏斜','模拟器标定'],
};
const normal=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
export function fieldCategoryFor(id:string):Exclude<FieldCategory,'all'>|undefined{
  return Object.entries(groups).find(([,ids])=>ids.includes(id))?.[0] as Exclude<FieldCategory,'all'>|undefined;
}
export function findFieldPaths(paths:readonly FieldPath[],query:string,category:FieldCategory='all'){
  const words=query.normalize('NFKC').trim().split(/\s+/u).map(normal).filter(Boolean);
  return paths.filter(path=>{
    if(category!=='all'&&fieldCategoryFor(path.id)!==category)return false;
    const fields=[path.short,path.symptom,path.question,path.id,...(aliases[path.id]??[])].map(normal);
    return words.every(word=>fields.some(field=>field.includes(word)));
  });
}
