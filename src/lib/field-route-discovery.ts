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
  request:['ttft','503-endpoint-ejection','stream-final-contract','agent-replay-fidelity','certified-admission','literal-think-tool-boundary','input-semantic-integrity'],
  cache:['pd-handoff','kv-identity','running-kv-reclaim','pd-topology-coverage','cache-failure-domain','ascend-decode-writeback','tiered-kv-shard-read','pd-host-receive-drain','multi-prompt-pd-child-identity','pd-role-switch-drain','kv-pending-pin-pressure','pd-cancellation-health-stall'],
  release:['ready-first-request','version-fence','startup-fault-domain','shutdown-host-reclaim','capacity-isolation-gate','multimodal-release-gate','request-migration-contract','weight-token-attribution','pd-revision-rollout','weight-update-integrity'],
  performance:['rsi-gate','step-wall-regression','rsi-trial-cost','simulator-calibration','post-verify-graph-fallback','wide-ep-hot-rank','draft-parent-history'],
};
// Explicit local labels: do not expand a term to unrelated routes.
const aliases: Record<string,string[]> = {
  ttft:['首token','首字时延','首包慢','DEP rank 等待','Equal-Time Prefill','collective 等待'],
  'pd-cancellation-health-stall':['取消风暴','A3 /health','not-dispatched','liveness 误重启','410 marker'],
  'wide-ep-hot-rank':['Wide-EP','专家热rank','EPLB','LPLB','DBO','EP 扩宽'],
  'draft-parent-history':['draft parent','投机接受率','top-k多分支','草稿KV索引'],
  'post-verify-graph-fallback':['post-verify CUDA graph','reserve overflow','graph key bound','eager fallback','投机图降级'],
  'input-semantic-integrity':['Responses 截断','最新用户消息','truncation','输入语义','disabled','head slice'],
  'kv-pending-pin-pressure':['invalidated pending','mixed plan','CPU KV pin','不可驱逐','promotion inflight'],
  '503-endpoint-ejection':['网关503','健康实例摘流','错误归因'],
  'literal-think-tool-boundary':['字面think','tool 参数丢失','reasoning归属','跨chunk解析'],
  'stream-final-contract':['SSE','流式终态','断流','DONE'],
  'agent-replay-fidelity':['多轮回放','Agent热点'],
  'certified-admission':['过载准入','承诺保护','Nimbus','Decode节拍'],
  'pd-handoff':['PD分离','交接卡住','Decode接管'],
  'kv-identity':['跨会话KV','缓存身份','SWA 窗口归属','late layer KV','循环状态缓存','Quicksave','recurrent checkpoint','UUID 内容绑定'],
  'running-kv-reclaim':['显存OOM','Decode OOM','运行中回收'],
  'pd-topology-coverage':['PD拓扑','PP层覆盖','NIXL','Index-K 布局','远端 TP','tp_size','REGISTER'],
  'cache-failure-domain':['L3缓存故障','单段丢失','连续前缀'],
  'multi-prompt-pd-child-identity':['多prompt 串请求','多prompt P/D','batch_kv_transfer_params','子请求身份','Mooncake V2多prompt'],
  'pd-role-switch-drain':['P/D角色切换','Prefill Decode切换','teardown','executor drain','MR注销','切换失败'],
  'pd-host-receive-drain':['Host Receive','Mooncake host','drain ACK','接收池结算'],
  'tiered-kv-shard-read':['TPU三层KV','多层缓存读回','POSIX分片','连续读回'],
  'ascend-decode-writeback':['910B','昇腾共享KV','D写回','PUT GET','hybrid group'],
  'ready-first-request':['warmup','冷启动首请求','Ready探针','Triton shape','首形态编译','磁盘编译缓存'],
  'version-fence':['LoRA热更新','串版本'],
  'startup-fault-domain':['启动OOM','RDMA','多机启动'],
  'shutdown-host-reclaim':['pinned memory','宿主机内存','退出残留'],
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
