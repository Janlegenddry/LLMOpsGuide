// Local-only evidence worksheet. A checked box is not a real measurement or release approval.
export const scopeKeys=['pd','spec','distributed','context','media'] as const;
export const scopeLabels={pd:'P/D 分离',spec:'投机解码',distributed:'跨机分布式',context:'长上下文',media:'多模态'};
export const metadata=[{id:'artifact',label:'模型与引擎版本',hint:'脱敏版本 / 镜像 / 权重指纹'},{id:'candidate',label:'候选配置代际',hint:'脱敏变更单 / commit'},{id:'hardware',label:'设备与拓扑',hint:'卡型 / 同机跨机 / TP·PP·DP·EP'},{id:'workload',label:'匹配负载与基线',hint:'脱敏 replay ID / 负载摘要'},{id:'threshold',label:'冻结验收阈值',hint:'SLO 策略版本 / Checker ID'},{id:'rollback',label:'回退方案引用',hint:'脱敏回退版本 / 演练记录'}] as const;
export const stages=[{id:'identity',label:'01 版本与准入'},{id:'request',label:'02 用户请求'},{id:'service',label:'03 真实服务'},{id:'recovery',label:'04 保护与回退'}] as const;
export const checks=[
 {id:'artifact',stage:'identity',title:'制品与运行身份一致',evidence:'权重/Tokenizer/镜像、版本、配置与实际进程回读',scope:null,href:'/radar/sglang-v1-0-0-artifact-admission/'},
 {id:'ready',stage:'identity',title:'冷启、预热与业务准入',evidence:'真实 readiness、首次业务请求、相关 shape、资源峰值与超时',scope:null,href:'/labs/warmup-coverage/'},
 {id:'correct',stage:'request',title:'输出语义与协议完整',evidence:'首个有效内容、正常终态、工具/schema、拒绝与长度边界',scope:null,href:'/labs/stream-gate/'},
 {id:'cohort',stage:'request',title:'负载分母、到达流与失败保留',evidence:'同一 request cohort、错误/取消/超时及缺证、原始负载',scope:null,href:'/labs/goodput/'},
 {id:'slo',stage:'service',title:'端到端 SLO 与资源',evidence:'同口径基线/候选 P50/P95/P99 TTFT、TPOT、E2E、合格吞吐、峰值',scope:null,href:'/radar/evidence/'},
 {id:'pd',stage:'service',title:'P/D 数据与控制两阶段交接',evidence:'同请求 KV身份/可读确认、取消前后与释放、端到端成功',scope:'pd',href:'/handbooks/pd-handoff/'},
 {id:'spec',stage:'service',title:'投机验证与回退一致',evidence:'真实接受长度、verify成本、拒绝后状态、输出/形状边界',scope:'spec',href:'/labs/spec-verify-budget/'},
 {id:'distributed',stage:'service',title:'跨机 Rank 与数据面',evidence:'拓扑、rendezvous、实际传输/collective、Rank失败和恢复',scope:'distributed',href:'/labs/rdma-path/'},
 {id:'context',stage:'service',title:'长上下文 admission 与语义',evidence:'实际长输入、KV容量、有效结果与终态；非仅启动成功',scope:'context',href:'/radar/qwen4-ascend-long-context-admission/'},
 {id:'media',stage:'service',title:'媒体身份与完整结果',evidence:'授权合成输入、处理参数、缓存/Encoder归属、正确结果与租户边界',scope:'media',href:'/radar/vllm-epd-multimodal-handoff-cost/'},
 {id:'canary',stage:'recovery',title:'独立裁判、隔离与受控曝光',evidence:'批准与独立阈值、互斥/预算、停止条件及观测计划',scope:null,href:'/radar/meta-asea-independent-production-validation-rsi/'},
 {id:'rollback',stage:'recovery',title:'回退后真实用户服务恢复',evidence:'实际版本回读、在途/连接/资源释放、完整输出和SLO恢复证据',scope:null,href:'/field-guide/'}
] as const;
export type Status='unknown'|'verified'|'failed';
export type CheckResult={status:Status;ref:string};
export type Worksheet={meta:Record<string,string>;scopes:Record<string,boolean>;scopeConfirmed:boolean;results:Record<string,CheckResult>};
export function cleanLine(s:unknown){return typeof s==='string'?s.replace(/[\r\n\t]+/g,' ').trim().slice(0,180):'';}
export function newWorksheet():Worksheet{return {meta:Object.fromEntries(metadata.map(x=>[x.id,''])),scopes:Object.fromEntries(scopeKeys.map(x=>[x,false])),scopeConfirmed:false,results:Object.fromEntries(checks.map(x=>[x.id,{status:'unknown',ref:''}]))}}
export function evaluateWorksheet(w:Worksheet){
 const missingMeta=metadata.filter(x=>!cleanLine(w.meta[x.id])).map(x=>x.id);
 const rows=checks.map(c=>{
  const selected=c.scope===null||w.scopes[c.scope]===true;const r=w.results[c.id]??{status:'unknown',ref:''};
  const state=!selected?(r.status==='failed'?'excluded-failure':'out-of-scope'):r.status==='failed'?'failed':r.status==='verified'&&cleanLine(r.ref)?'verified':'pending';
  return{...c,selected,state,declared:r.status,ref:cleanLine(r.ref)};
 });
 const selected=rows.filter(x=>x.selected),passed=selected.filter(x=>x.state==='verified').length,failed=selected.filter(x=>x.state==='failed').length,pending=selected.length-passed-failed;
 const excludedFailures=rows.filter(r=>r.state==='excluded-failure').length;const verdict=failed||excludedFailures?'blocked':missingMeta.length||pending||!w.scopeConfirmed?'pending':'review-ready';
 return{rows,missingMeta,excludedFailures,scopeConfirmed:w.scopeConfirmed,required:selected.length,passed,failed,pending,verdict,groups:stages.map(s=>({id:s.id,rows:selected.filter(r=>r.stage===s.id),verified:selected.filter(r=>r.stage===s.id&&r.state==='verified').length,required:selected.filter(r=>r.stage===s.id).length}))};
}
export const verdictLabels={blocked:'拦截：存在失败证据',pending:'待补证据 / 未达到评审资格','review-ready':'证据账完整 · 可提交独立人工评审'};
export const stateLabels={verified:'已登记证据',failed:'失败',pending:'未完成 / 缺证','out-of-scope':'未选择该范围','excluded-failure':'范围外仍有失败记录'};
const esc=(x:unknown)=>cleanLine(x).replace(/([\\`*_{}\[\]()#+\-.!|<>])/g,'\\$1');
export function buildMarkdown(w:Worksheet){
 const x=evaluateWorksheet(w);
 return ['# 推理服务交付验收证据工作表','','本表由填表人自述，未连接生产系统、未验证证据真实性、不能替代独立评审或发布批准。仅保留脱敏引用。','','## 1. 范围与冻结条件',...metadata.map(m=>'- '+m.label+'：'+(esc(w.meta[m.id])||'未提供')),'- 已选专项：'+(scopeKeys.filter(k=>w.scopes[k]).map(k=>scopeLabels[k]).join('、')||'未选专项（需核实适用范围）'),'- 范围完整确认：'+(w.scopeConfirmed?'填表人已确认':'未确认'),'','## 2. 判定','- '+verdictLabels[x.verdict],'- 必需检查：'+x.required+'；已登记 '+x.passed+'；失败 '+x.failed+'；待补 '+x.pending+'；移出范围的既有失败 '+x.excludedFailures,'- 缺失元数据：'+(x.missingMeta.map(k=>metadata.find(m=>m.id===k)!.label).join('、')||'无（仅自填）'),'','## 3. 逐项证据',...stages.flatMap(s=>['','### '+s.label,...x.rows.filter(r=>r.stage===s.id).map(r=>'- '+r.title+'：'+stateLabels[r.state]+'；证据 '+(esc(r.ref)||'未提供')+(r.state==='out-of-scope'?'；需独立确认不适用':''))]),'','## 4. 下一步','- 独立评审者核对真实版本、证据、阈值与回退；不允许候选修改裁判。','- 未选择范围不能自动等于不适用；失败或缺证不得标为已准出。',''].join('\n');
}
export function exampleWorksheet(mode:'blank'|'missing'|'blocked'|'ready'):Worksheet{
 const w=newWorksheet();if(mode==='blank')return w;
 for(const m of metadata)w.meta[m.id]='DEMO-'+m.id+'-V1';w.scopes.pd=true;w.scopes.spec=true;w.scopeConfirmed=true;
 for(const c of checks){if(c.scope===null||w.scopes[c.scope])w.results[c.id]={status:'verified',ref:'DEMO-'+c.id+'-E1'}}
 if(mode==='missing'){w.results.correct.ref='';w.meta.threshold='';}
 if(mode==='blocked')w.results.rollback={status:'failed',ref:'DEMO-rollback-FAIL'};
 return w;
}
