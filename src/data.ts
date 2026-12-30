import siteTools from './content/site-tools.json';
export type NoteEntry = {
  title: string;
  description: string;
  href: string;
  section: string;
  status: "已发布" | "持续更新" | "计划中";
  updated?: string;
  domain?: string;
  topics?: string[];
  keywords?: string[];
};

export const sections = [
  {
    id: "roadmap",
    title: "学习路线",
    description: "先建立 LLMOps 全局地图，再逐层深入模型、推理、可观测性与平台工程。",
  },
  {
    id: "fundamentals",
    title: "基础体系",
    description: "理解模型生命周期、GPU 资源、分布式计算和生产环境中的关键约束。",
  },
  {
    id: "infrastructure",
    title: "基础设施",
    description: "从 GPU/NPU 板卡、HBM 与 PCIe 拓扑，到 RDMA 网络和模型权重加载。",
  },
  {
    id: "inference",
    title: "推理服务",
    description: "围绕 SGLang、调度、KV Cache、并行策略与性能调优积累实践。",
  },
  {
    id: "observability",
    title: "可观测性",
    description: "从指标、日志和 Trace 还原请求生命周期，建立可复用的诊断方法。",
  },
] as const;

export const learningPath = [
  {
    index: "1.0",
    title: "建立全局地图",
    description: "理解 LLMOps 解决什么问题，以及训练、评测、部署、推理和运维之间的关系。",
    href: "/roadmap/llmops-roadmap/",
  },
  {
    index: "2.0",
    title: "掌握基础约束",
    description: "补齐模型生命周期、GPU、分布式通信和服务化基础。",
    href: "/fundamentals/model-lifecycle/",
  },
  {
    index: "3.0",
    title: "深入推理系统",
    description: "理解 Prefill/Decode、Batching、KV Cache、投机解码和多卡并行。",
    href: "/inference/sglang-hang-diagnosis/",
  },
  {
    index: "4.0",
    title: "形成诊断闭环",
    description: "把指标、日志、Trace 和现场采样串成可复现、可证伪的排障流程。",
    href: "/observability/three-pillars/",
  },
] as const;

export const entries: NoteEntry[] = [
  ...siteTools.records.map(r=>({title:r.title,description:r.summary,href:r.href,section:r.section,status:"已发布" as const,updated:r.updatedAt,topics:r.topics,keywords:r.keywords})),
  { title: "推理交付验收证据工作表：独立评审、失败与缺证", description: "冻结版本、负载、指标与回退条件，分开制品身份、真实证据及独立放行决定。", href: "/labs/release-evidence/", section: "推理服务", status: "已发布", updated:"2026-12-30", topics:["推理服务","稳定性","推理 RSI"], keywords:["交付验收","release gate","独立评审","回退","证据工作表"] },
  { title: "Goodput 与完整请求账：SLO 与错误分母实验", description: "同一进入请求集合，区分成功者时延、完整成功与符合 SLO 的工作量，拒绝过滤慢请求造成虚假改善。", href:"/labs/goodput/", section:"推理服务", status:"已发布", updated:"2026-12-30", topics:["推理服务","服务调度","稳定性"], keywords:["goodput","SLO","完整请求","分母","合格输出","吞吐"] },
  { title:"实测与证据对照：技术结果证据总览", description:"按实测条件与对照口径，检查正向、负向和不可计算比率的结果；查回原始报告。", href:"/radar/evidence/", section:"推理服务", status:"持续更新", updated:"2026-12-30", topics:["推理服务","推理 RSI","稳定性"], keywords:["证据总览","作者实测","负例","配对对照","benchmark","证据地图"] },
  { title:"上游候选跟踪：技术议题与 PR 状态", description:"公开源码仓库的问题、候选PR、合并状态与后续待复验事项；不把 main 或 PR 当正式发布。", href:"/radar/upstream/", section:"推理服务", status:"持续更新", updated:"2026-12-30", topics:["推理服务","SGLang","vLLM","故障分析"], keywords:["上游候选","PR 跟踪","issue","upstream","正式 release","待复验"] },

  { title: "Chunked Prefill 停驻 KV：Decode 预算与 retract 边界实验", description: "同一固定池对照整请求projection、首chunk持有停驻、续段剩余预算、running_batch与早到Decode槽位不足。", href: "/labs/parked-prefill/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","KV Cache","稳定性","故障分析"], keywords: ["Chunked Prefill","parked","KV","Decode","retract","projection","OOM","admission"] },
  { title: "Mamba state 对齐：KV 行存在与递归状态错位实验", description: "同一7-token合成序列，对照完整重算、对齐checkpoint和错用live state；分开KV行、卷积历史、递归状态与安全门。", href: "/labs/mamba-state/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","KV Cache","基础体系"], keywords: ["Mamba","SSM","state","checkpoint","recurrent","Radix Cache","session-local","conv history"] },
  { title: "一个 token KV Cache 字节数：跨架构容量实验", description: "GQA/MHA 与 MLA、Full/SWA、Page 取整、TP 分片和副本、独立状态与每 rank 并发预算的精确字节账。", href: "/labs/kv-capacity/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","KV Cache","基础体系"], keywords: ["KV Cache","bytes/token","MLA","GQA","MHA","SWA","Mamba","TP","GiB","NVFP4","容量"] },
  { title: "RDMA / hostNetwork / PP：控制与数据路径实验", description: "切换同机/跨机、hostNetwork 与双网 Pod、TCP/RDMA、Host MR/GDR，观察控制握手、NIC 和内存条件。", href: "/labs/rdma-path/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","网络通信","基础体系"], keywords: ["RDMA","hostNetwork","PP","SR-IOV","Multus","GPUDirect","Mooncake","KV transfer","activation"] },
  { title: "Hidden Size、Vocab Size 与 Logits：逐元素采样实验", description: "从3×4隐藏状态与6×4输出权重逐元素复算 logits、温度、Top-k、Top-p、token ID与解码。", href: "/labs/logits-sampling/", section: "基础体系", status: "已发布", updated: "2026-12-30", topics: ["基础体系","推理服务","模型计算"], keywords: ["Hidden Size","Vocab Size","Logits","采样","softmax","lm_head","token ID"] },
  { title: "投机验证预算实验：DP Graph Tier 与有效提交", description: "同两DP rank切换接受前缀、验证候选、逻辑和padding行、共享最大Graph tier及合成轮次成本。", href: "/labs/spec-verify-budget/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","投机解码","推理编译"], keywords: ["DSpark","DSpine2","verify budget","Graph tier","DP","anchor","交互实验"] },
  { title: "Ready 与首慢：业务预热覆盖实验", description: "同业务序列比较健康探针、形状与 schema 预热；独立 prefix 状态账本与首个有效输出合成时间。", href: "/labs/warmup-coverage/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","稳定性","故障分析","KV Cache"], keywords: ["Ready","warmup","首慢","schema","prefix","shape","交互实验"] },
  { title: "推理术语速查", description: "查找推理技术缩写、中文别名、概念边界和可核查源码学习入口。", href: "/glossary/", section: "基础体系", status: "持续更新", updated: "2026-12-30", topics: ["推理服务","基础体系"], keywords: ["术语","概念","字典","缩写"] },
  { title: "KV 身份实验：等长错头与 Canary", description: "改变 attention TP4/TP8，追踪四个逻辑 head、L3 key 碰撞、安全 miss 与 Canary 自洽错误和 source 覆盖。", href: "/labs/kv-identity/", section: "推理服务", status: "已发布", updated: "2026-12-29", topics: ["推理服务","KV Cache","HiCache","稳定性"], keywords: ["TP","namespace","逻辑 head","错头","Canary","L3","交互实验"] },
  { title: "Agent 路由实验：96% 命中，为什么还会等？", description: "调整 P 余量、缓存命中与可信度、D 槽位，在同一合成时间轴对比缓存优先与准入感知的请求去向、等待与首 token。", href: "/labs/agent-routing/", section: "推理服务", status: "已发布", updated: "2026-12-29", topics: ["推理服务","Agent 调度","PD 分离","KV Cache"], keywords: ["TTFT","首 token","vLLM-Router","KV 索引","剩余工作","交互实验"] },
  { title: "推理排障路线：从现象到证据", description: "真实问题路线：TTFT、P/D 交接、KV 命中异常、推理 RSI、Ready 首慢、503 误摘、HTTP 200 空答案、变更后串版本、多卡冷启动故障域、运行中KV回收失败、关停后Host残留、Agent负载回放偏差与NPU算子变快服务变慢。按现象记录排障证据模板、案例、实验和自测。", href: "/field-guide/", section: "推理服务", status: "已发布", updated: "2026-12-29", topics: ["推理服务","可观测性","PD 分离","KV Cache","推理 RSI"], keywords: ["TTFT","首字慢","故障排查","KV 身份","SLO","推理稳定性","研读路线","Ready","warmup","503","流式完整性"] },
  { title: "KV 已经传完，为什么 Decode 还没接管？", description: "回放 P/D 交接，同一请求的四组 KV、控制信息、等待区间和模拟 Trace；可编辑反例。", href: "/handbooks/pd-handoff/", section: "推理服务", status: "已发布", updated: "2026-12-25", topics: ["推理服务", "PD 分离", "KV Cache", "可观测性"], keywords: ["交互手册", "Trace", "接管", "TTFT"] },
  {
    title: "加速卡与 R-Fork：硬件 3D 实验室",
    description: "旋转、拆解 8 个卡型 / 概念视图，跟随 GPU、HBM、HCA 与 PCIe 上的跨机权重传输。",
    href: "/infrastructure/hardware-3d/",
    section: "基础设施",
    status: "已发布",
    updated: "2026-09-06",
  },
  {
    title: "一次大模型推理的旅程",
    description: "交互动画：从 prompt 到 token，深入 Transformer、投机解码、前缀复用与 Prefill/Decode 分离。",
    href: "/observability/inference-animation/",
    section: "可观测性",
    status: "已发布",
    updated: "2026-09-06",
  },
  {
    title: "LLMOps 系统化学习路线",
    description: "从模型生命周期到生产运维的知识地图与推荐学习顺序。",
    href: "/roadmap/llmops-roadmap/",
    section: "学习路线",
    status: "持续更新",
    updated: "2026-08-09",
  },
  {
    title: "模型生命周期与 LLMOps 边界",
    description: "训练、评测、部署、推理和反馈闭环分别解决什么问题。",
    href: "/fundamentals/model-lifecycle/",
    section: "基础体系",
    status: "已发布",
    updated: "2026-08-09",
  },
  {
    title: "SGLang Hang 现场诊断方法",
    description: "从进程、GPU、Python/Native 栈和日志建立证据链。",
    href: "/inference/sglang-hang-diagnosis/",
    section: "推理服务",
    status: "持续更新",
    updated: "2026-08-09",
  },
  {
    title: "Metrics、Logs 与 Traces",
    description: "理解三类信号的职责，并用请求生命周期组织排障证据。",
    href: "/observability/three-pillars/",
    section: "可观测性",
    status: "已发布",
    updated: "2026-08-09",
  },
  { title: "流式输出完整性实验：SSE、终态与断流", description: "逐帧回放 reasoning、content、tool_calls 及 error、finish_reason、DONE、EOF，对照协议终态、用户文本、工具参数与有意限长。", href: "/labs/stream-gate/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","稳定性","流式输出","可观测性"], keywords: ["SSE","断流","finish_reason","length","[DONE]","EOF","reasoning_content","tool_calls","交互实验"] },
  { title: "错误归因实验：503 与健康实例误摘流", description: "同请求流对照错误码与来源归因，逐次503、可信代理头、失败计数、摘流时钟与 normal FIFO 容量。", href: "/labs/endpoint-ejection/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","稳定性","故障分析","服务调度"], keywords: ["503","502","llm-d","EPP","Envoy","endpoint health","误摘流","交互实验"] },
  { title: "TP / PP 选型实验：8 卡与 16 卡", description: "四种同卡数拓扑对照，逐层显示 rank、逻辑 KV head、AllReduce、PP 激活与 microbatch 流水线气泡。", href: "/labs/parallel/", section: "推理服务", status: "已发布", updated: "2026-12-30", topics: ["推理服务","GPU 通信","推理并行","KV Cache"], keywords: ["TP8","TP16","TP4PP2","TP8PP2","AllReduce","pipeline bubble","交互实验"] },
];
