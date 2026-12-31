// Deliberate event-to-report bindings; no fuzzy model-name inference.
// These are reading suggestions, never deployment support evidence.
export const sotaReportLinks=[
 {event:'duo-v12-realization-variants-open-weights',report:'duo-v12-realization-overlay-clock-fp8-contract',note:'共享base、Realization制品、Intent时钟与FP8独立验收'},
 {event:'granite-switch-4-2-preview-open-weights',report:'granite-switch-sr-control-token-prefix-cache-counting-contract',note:'共享base KV、原始控制ID、probe row与BF16计数门'},
 {event:'amazon-ergo-open-weights',report:'amazon-ergo-hybrid-swa-two-pool-capacity-and-admission',note:'原厂历史权重、SWA双池、许可与SM100/PP明确边界'},
 {event:'nanbeige43-3b-open-weights',report:'nanbeige43-loop-kv-slot-physical-logical-capacity-contract',note:'22物理与44逻辑KV层、正式SGLang PP限制以及真实旧新源代码对照'},
 {event:'gwm-elysium-v1-lora-open-weights',report:'gwm-elysium-streaming-dit-segmented-kv-playback-contract',note:'流式DiT分段KV、clean commit及H200视频周期证据'},
 {event:'qwen-audio-4-series-first-party-api',report:'qwen-audio4-live-task-standby-terminal-contract',note:'同系列 Live 官方协议与待机/任务/播放三终态验收'},
 {event:'llada3-0-air-preview-open-weights',report:'llada3-air-self-spec-draft-verify-admission',note:'同模型的 Self-Spec、采样与验证准出'},
 {event:'llada3-0-live-open-weights',report:'llada3-live-gguf-component-placement-duplex-gate',note:'官方衍生GGUF、本地单caller、真实tensor目录与400ms准出；并非原始SelfSpec或新基座'},
 {event:'magi-2-open-weights',report:'magi2-diffusion-serving-multimodal-gates',note:'Day-0 权重、音视频合格产出与冷启动'},
 {event:'minicpm-o-5-5-open-weights',report:'minicpm-o55-duplex-tool-session-contract',note:'同模型全双工 Session 与工具可靠性'},
 {event:'minicpm-o-5-5-api',report:'minicpm-o55-duplex-tool-session-contract',note:'同模型服务语义，不据此证明原厂 API 实现'},
 {event:'seedworld-1-0-preview-official-launch',report:'seedworld-realtime-session-contract',note:'同模型会话生命周期与实时交付'},
 {event:'ling-3-3-flash-open-weights',report:'ling33-hybrid-state-linker-dspark',note:'同模型混合状态、Linker 与 DSpark'},
 {event:'ling-3-3-flash-api',report:'ling33-hybrid-state-linker-dspark',note:'同模型推理架构，不据此证明托管 API 后端'},
 {event:'hy4-1-flash-open-weights',report:'hy41-flash-engram-dfly-state-gates',note:'Engram、DFly2.1 与续算状态验收'},
 {event:'hy4-1-flash-api',report:'hy41-flash-engram-dfly-state-gates',note:'同模型状态管理，不据此证明托管 API 后端'},
 {event:'glm-5-4-open-weights',report:'glm-5-4-loop-kv-ascend-admission',note:'Day-0 层执行与双 KV Bank 容量'},
 {event:'glm-5-4-open-weights',report:'sglang-glm54-h20-nvshmem-team-exhaustion',note:'同模型 H20 启动失败案例，特定版本与拓扑'},
 {event:'glm-5-4-open-weights',report:'sglang-glm54-cp-ragged-mtp-seed-address-domain',note:'同模型并发 Prefill Crash 源码案例'},
 {event:'glm-5-4-api',report:'glm-5-4-loop-kv-ascend-admission',note:'同模型架构，不据此证明原厂 API 部署'},
 {event:'qwen4-35b-a3b-open-weights',report:'qwen4-h20-bf16-mtp-load-shape-tradeoff',note:'同模型 H20 作者配方及负载权衡'},
 {event:'qwen4-35b-a3b-open-weights',report:'qwen4-ascend-long-context-admission',note:'同模型 910B 长上下文准入证据'}
];
export function buildSotaReportLinks(events,reports,bindings=sotaReportLinks){
 const e=new Map(events.map(x=>[x.id,x])),r=new Map(reports.map(x=>[x.id,x])),byEvent=new Map(),byReport=new Map(),seen=new Set();
 for(const x of bindings){
  const event=e.get(x.event),report=r.get(x.report),key=x.event+'::'+x.report;
  if(!event||!report?.report||typeof x.note!=='string'||!x.note.trim()||seen.has(key))throw new Error('Invalid SOTA report binding: '+key);
  seen.add(key);
  const link={event,report,note:x.note};
  byEvent.set(x.event,[...(byEvent.get(x.event)||[]),link]);byReport.set(x.report,[...(byReport.get(x.report)||[]),link]);
 }
 return {byEvent,byReport,linkCount:seen.size}
}
