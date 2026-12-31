type Link = { stage: string; title: string; href: string; task: string };
type Choice = { label: string; feedback: string };
export type FieldPath = {
  id: string; short: string; symptom: string; question: string; first: string;
  evidence: {name:string;look:string}[];
  branches: {condition:string;next:string}[];
  links: Link[];
  quiz: {context:string;question:string;choices:Choice[];correct:number};
  boundary: string;
};
export const fieldPaths: FieldPath[] = [
  {
    id:'ttft',short:'首字变慢',symptom:'TTFT 变高，GPU 利用率没有明显变化',question:'等待是在网关、Prefill 调度、缓存读回，还是返回链路？',
    first:'先固定同一个请求/attempt ID 与客户端时钟；服务端使用关联后的各本地阶段时长，不直接拼接跨机时间戳，也不从独立P95相减推导某阶段。对照实际引擎版本计时边界。',
    evidence:[
      {name:'客户端',look:'发出请求、首个有用输出、最终终止；心跳或空 chunk 不作为首个有用输出。'},
      {name:'路由与准入',look:'网关等待、选中实例、请求分发 / 引擎接收入队；并发和输入长度分布是否改变。'},
      {name:'引擎与缓存',look:'首次入批、Prefill 完成、远端 KV 读回完成、首个有效 token 返回。命中率之外看读回字节与等待；DEP混部用同一层的rank局部计算/collective等待来解释同步，而非全局GPU均值。'},
    ],
    branches:[
      {condition:'引擎接收之前的耗时拉长',next:'先查网关准入、路由或预处理的 Trace。仅有客户端 TTFT 不能给队列定因。'},
      {condition:'已接收但尚未生成首个输出',next:'分开看引擎排队、Prefill、KV 读回和流式交付；GPU 利用率不等于算力占比或请求关键路径；vLLM v0.36.0 的 prefill 计时从首次调度到首token，含此前抢占，不能据此断言 kernel 变慢。'},
    ],
    links:[
      {stage:'原理',title:'Metrics、Logs 与 Traces',href:'/observability/three-pillars/',task:'列出同一请求贯穿三类信号的关联键，区分现象与根因。'},
      {stage:'公开案例',title:'vLLM-Router：高 Prefix Cache Hit 与长等待',href:'/radar/vllm-router-agent-program-scheduling/#report-evidence',task:'阅读 AgentX 的负载与时间口径；把 Program 准入排队与 engine queue 分开。'},
      {stage:'动手验证',title:'Agent 路由实验 · 缓存与首 token',href:'/labs/agent-routing/',task:'只改变 P0 剩余工作或 D 槽位；在双策略时间轴上分辨网关等待、P 计算和 D 等待。'},
      {stage:'补充反例',title:'Mooncake：KV 读回的在途字节预算',href:'/radar/mooncake-batchget-inflight-window/#report-experiments',task:'固定对象总量与端点，比较不同批次窗口；不要把作者传输结果当服务 TTFT。'},
      {stage:'同步反例',title:'DEP Equal-Time Prefill：快 rank 等慢 rank',href:'/radar/impala-equal-time-prefill-dep-wave-gate/#report-mechanism',task:'同样新token预算，改变缓存前缀长度与rank间波次；观察collective等待。确认真实trace后才判断是网络、计算还是同步。'},
    ],
    quiz:{context:'教学数据：同一客户端请求发出后 500 ms 收到首个有效输出；有已对齐的跨组件 Trace 表明引擎接收点为 410 ms；GPU 平均利用率 5%。',question:'哪条结论现在就成立？',choices:[
      {label:'GPU 空闲，所以是 Prefill kernel 慢。',feedback:'利用率只是并发窗口内的汇总，不能给这条请求定位，更不能直接归因 kernel。'},
      {label:'接收前已有 410 ms；继续细分网关/预处理等阶段。',feedback:'正确。可确定该边界前耗时，但尚不能区分路由、排队或预处理；剩余 90 ms 也不等同纯 GPU 时间。'},
      {label:'410 ms 都是网关排队，直接扩大副本即可。',feedback:'接收前还可能有预处理、路由与网络。缺少阶段证据，无法推导扩容的收益。'},
    ],correct:1},
    boundary:'这些是诊断线索和教学时序。报告中的 H20-3e、910C、多轮 Agent 负载，均不等价于所有卡型、通用负载或线上服务。',
  },
  {
    id:'pd-handoff',short:'P/D 卡住',symptom:'Prefill 已完成，Decode 迟迟不接管',question:'是 KV 尚未齐套、控制状态缺失，还是 Decode 准入/配对问题？',
    first:'沿同一请求与 attempt 对齐 P/D 两端记录；分别核对 KV 数据完成、双方控制状态与 D 侧是否有可分配的槽位。',
    evidence:[
      {name:'P 端提交',look:'请求 / attempt、源 KV 块数、传输发起与完成回执；不能只看 PreFill 结束。'},
      {name:'D 端接收',look:'目标块身份、预期/实际接收数、数据就绪、控制消息或配对契约。两个 Pod Ready 不证明同一对端兼容。'},
      {name:'D 端准入',look:'可用槽位与预算、队首请求是否可行、首次 Decode 调度；保留后续短请求的进展。'},
    ],
    branches:[
      {condition:'KV 数据到齐，但控制状态未就绪',next:'先找缺失/迟到控制消息与 attempt 归属，不把数据完成当 Decode 可启动。'},
      {condition:'数据和控制均齐，仍未入批',next:'检查 D 端预算、队首阻塞和配对条件。总池空闲不证明单请求可入场。'},
    ],
    links:[
      {stage:'原理',title:'P/D 分离：KV 究竟如何交接？',href:'/labs/harnessworld/pd-mooncake/',task:'跟随同一条传输，分辨数据与控制的两条链路。'},
      {stage:'公开案例',title:'SGLang v1.0.1 Decode 队首阻塞',href:'/radar/sglang-pd-decode-head-of-line-reserve/#report-mechanism',task:'复算入口裁剪、固定预留与队首预算；明确公开 L4/TCP 样例的适用边界。'},
      {stage:'动手验证',title:'P/D 交接交互手册',href:'/handbooks/pd-handoff/',task:'拖动时间轴或调整控制到达时间；数据 4/4 已齐时，观察为何仍不能接管。'},
      {stage:'补充反例',title:'两个 Ready，不等于配对兼容',href:'/radar/sglang-pd-pair-contract-isolation/#report-acceptance',task:'检查坏配对是否被限制在局部，健康请求能否继续完成。'},
    ],
    quiz:{context:'教学状态：P 侧 4 组 KV 均完成，D 侧 4/4 数据已就绪，但本次 attempt 的控制消息尚未到达。槽位也已预留。',question:'现在可以据此认定 Decode 已接管吗？',choices:[
      {label:'可以，所有数据块已到齐。',feedback:'数据完整是必要条件之一，不能代替本次 attempt 的控制状态。'},
      {label:'不可以，说明 GPU 已经 Hang。',feedback:'只是控制状态尚未就绪；目前不能归因 GPU 或设备故障。'},
      {label:'不可以，先核对同一 attempt 的控制状态及调度完成。',feedback:'正确。证据不齐必须保留等待；也不能据教学状态推断实际版本一定使用某种握手。'},
    ],correct:2},
    boundary:'不同引擎、版本与传输后端的握手/回执细节不同；在本站交互手册中看到的顺序是机制教学，不是完整生产协议。',
  },
  {
    id:'kv-identity',short:'命中却不对',symptom:'KV Cache 明明命中，输出或状态却异常',question:'命中的缓存是否属于这份计算状态，而不只是同样长？',
    first:'先区分复用资格、块身份、底层所有权与回收时序；保留缓存命中/未命中的成对请求作为对照。',
    evidence:[
      {name:'计算身份',look:'权重/模型修订、实际输入 token 序列、位置语义与 KV 格式；多模态须核对有效内容、处理参数与可复用身份，不能仅用UUID命中来证明。'},
      {name:'分片归属',look:'TP/DCP 等布局、组内逻辑身份与 rank 映射、各目标分片是否齐套；不能按物理设备号猜所属条带。v1.0.1 HiCache unified L3键的layer/head网格、每页所有chunk和read size另验，不等同Direct Linker或P/D在线传输。'},
      {name:'生命周期',look:'写入/恢复完成栅栏、owner/引用计数、失效与释放。完整输出和缓存独占归属分别验证。'},
    ],
    branches:[
      {condition:'身份或布局契约不匹配 / 缺失',next:'先隔离或拒绝该复用组合；以实际实现支持的重算/失效路径作为负控，不跨版本盲复用。'},
      {condition:'身份一致但仍异常',next:'沿写入、读取、回收/取消取证；用 forced miss 或隔离缓存复测，验证输出完整、状态和资源归还；混合模型额外核对注意力历史与同一边界的循环状态、COW分支是否独立。'},
    ],
    links:[
      {stage:'原理',title:'分页与 Radix 前缀',href:'/labs/harnessworld/paged-radix/',task:'理解分页分配和前缀复用是两个机制，避免以命中长度推断所有权。'},
      {stage:'公开案例',title:'Mooncake DCP 条带归属调查',href:'/radar/vllm-ascend-mooncake-dcp-rank-identity/#report-evidence',task:'分别核对逻辑身份和物理坐标；开放 PR 不表示正式版本已修复。'},
      {stage:'动手验证',title:'KV 身份与 Canary 实验',href:'/labs/kv-identity/',task:'对照 TP4/TP8 等长错头、安全 miss 和 Canary 覆盖，亲自验证命中不等于正确。'},
      {stage:'补充反例',title:'SGLang Decode Radix 的复用与释放',href:'/radar/sglang-decode-radix-ownership/#report-experiments',task:'用有意保留零命中的最小样例核对回收责任，不仅比较最终输出。'},
      {stage:'源码复验',title:'DeepSeek-V4.1 SWA：重算后被共享页覆盖',href:'/radar/sglang-dsv41-swa-bounded-replay-window-ownership/#report-experiments',task:'看900→800时页对齐边界、late-layer写入身份和候选自己的尾窗；CPU合成oracle不等于实际输出验证。'},
      {stage:'源码复验',title:'vLLM普通APC：共享前缀与生成后重复满块',href:'/radar/autoregressive-kv-cache-request-ownership-vllm-sglang/#report-mechanism',task:'跟随ABCD共享和EFGH两个物理ID；ref0可回收但hash不必立即消失。'},
      {stage:'源码复验',title:'多模态 UUID：相同标识不等于相同输入',href:'/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-mechanism',task:'切换同 UUID 不同合成内容、缺媒体与开关，区分开放候选内容绑定、实际租户隔离和完整输出。'},
      {stage:'机制复验',title:'Quicksave：Dense KV 与 Recurrent checkpoint',href:'/radar/impala-quicksave-hybrid-checkpoint-branch-cache/#report-mechanism',task:'逐项关闭身份、KV历史和同边界状态，改变分支并发，检查COW峰值与假设驻留；仅是CPU教学。'},
    ],
    quiz:{context:'教学状态：缓存读回成功，两个版本的缓存块数与总字节一致；但 writer 与 reader 的 DCP 逻辑 rank 排列不同，未核对目标条带映射。',question:'对这个复用组合应怎样判断？',choices:[
      {label:'证据不足，先核验分片身份，做匹配负控。',feedback:'正确。物量与传输完成不足以证实逻辑归属；映射未确认，不应直接复用。'},
      {label:'总字节相同，已证明能正确复用。',feedback:'相同字节量可能来自不同条带排列，不能证明内容语义相同。'},
      {label:'只看随后一个请求 HTTP 200 即可。',feedback:'HTTP 200 不能证明 KV 正确归属或资源安全释放，甚至不能证明语义输出正确。'},
    ],correct:0},
    boundary:'实际缓存键、命名空间和兼容条件以指定版本为准。v1.0.1固定unified L3 resolver拒绝speculative decoding及DCP>1；本站只执行CPU planner及内存元数据模拟，没有真实服务缓存操作或资源收益测量。',
  },
  {
    id:'rsi-gate',short:'优化晋级',symptom:'推理 RSI 候选更快了，是否能晋级？',question:'收益是否可复现、同负载成立，并通过正确性与冷态门禁？',
    first:'把提出候选、独立验证与生产放量拆成不同环节；冻结基线、业务负载、指标口径和验收条件。',
    evidence:[
      {name:'匹配基线',look:'同模型/版本与硬件，输入输出长度分布、并发、暖冷状态、完整成功；不把不同负载跑分相减。'},
      {name:'独立裁判',look:'最终正确输出、正常终止、p95 TTFT/TPOT 与合格 goodput；故意给裁判一个应失败的反例。'},
      {name:'交付控制',look:'独立冷启动 / 重启复测、灰度对照、可回退版本；先离线再由既有准出与业务负责人判断。'},
    ],
    branches:[
      {condition:'质量、安全或冷启动未达标 / 证据不可比',next:'保留基线，拒绝当前晋级或补齐证据。不能让优化器自行修改判据。'},
      {condition:'匹配试验满足预设条件',next:'仅成为待评审的候选；真实灰度、回退与生产批准仍是独立门。'},
    ],
    links:[
      {stage:'原理',title:'Herschel 产业实证：线上机制→受控实验→专家放量',href:'/radar/herschel-production-inference-rsi-evidence-loop/#report-mechanism',task:'保留引发瓶颈的真实依赖、同负载独立验证；把作者测量与本地教学分开，并识别专家灰度职责。'},
      {stage:'公开案例',title:'EvoServe H20：饱和吞吐与重启失守',href:'/radar/evoserve-h20-restart-slo-rsi/#report-evidence',task:'分开两组负载，并核对重启单次复测的结论，不照抄吞吐数字。'},
      {stage:'动手验证',title:'RSInfer 独立冷启动验证矩阵',href:'/radar/rsinfer-cold-rebuild-release-gate/#report-experiments',task:'在站内实验矩阵中选择暖态、独立冷启动、回退对照，列出各组排除的假设。'},
      {stage:'补充反例',title:'Particle：真实形态回放否决微基准优化',href:'/rsi/#tracebench-decision',task:'比较155→85ms与371→443ms时区分人口；固定到达、依赖、终态及driver lag，拒绝用小基准代替真实SLO。'},
      {stage:'独立裁判',title:'MindIE A3：封存候选后ABBA配对复验',href:'/rsi/#mindie-matched-audit',task:'区分Decode阶段吞吐和P+D墙钟；任一独立轮次失败/负载失配则不计正式提升。仅公开规范和CPU合成证据。'},
    ],
    quiz:{context:'教学状态：候选在匹配暖态请求下吞吐提升 15%，完整输出和时延目标均通过；独立冷启动后的同组验证未通过。',question:'允许候选自动推全吗？',choices:[
      {label:'允许，既然平均吞吐明显提高。',feedback:'暖态提升并不能抵消独立冷启失败，尤其是重启/新副本后可能恢复到不同状态。'},
      {label:'不允许，保留基线，定位冷态失败后独立复验。',feedback:'正确。当前只能说暖态证据通过；独立部署和交付门仍失败，不应自动放量。'},
      {label:'将冷启动从验收中移除即可。',feedback:'事后降低判据会污染下一轮比较。应冻结目标和基线，用独立证据复验。'},
    ],correct:1},
    boundary:'推理 RSI 是可递归改进的推理服务与验证闭环，不等同单一 InferRSI 项目或自动调参。真实生产放量必须走既有批准路径。',
  },
  {
    "id": "ready-first-request",
    "short": "Ready 后首慢",
    "symptom": "Pod Ready、健康检查成功，但第一条业务请求明显慢",
    "question": "热过的是进程、设备、业务形态，还是恰好相同的前缀？",
    "first": "固定同一启动轮次、实际镜像与实例，记录启动/探针结束、业务请求进入和首个有效响应；配对相同形态不同前缀、相同前缀不同 schema、同条件重复请求。不要先认定 kernel 未预热。",
    "evidence": [
      {
        "name": "启动与探针",
        "look": "区分 HTTP Ready/health、实际执行设备探针、启动 warmup 使用的请求及 graph capture 形态；记录是否跳过或降级、最后一次预热成功数、salt与回退条件。"
      },
      {
        "name": "首慢的阶段",
        "look": "同一请求对齐网关/引擎入口、grammar 编译等待、首次模型入批、图重放或 eager 路径、前缀命中及首个有效输出。"
      },
      {
        "name": "匹配反例",
        "look": "独立重启轮次、同长度不同前缀、同前缀不同 schema、同形态重复；保留是否完整成功及冷/热组分布，不能用两个请求代表P95。"
      }
    ],
    "branches": [
      {
        "condition": "差异只随首个新 schema、前缀或特定 graph 形态出现",
        "next": "仅对该变量做隔离对照，检查对应缓存、编译或 eager 路径，匹配证据后才定位；不因Ready或第二次快就改GPU参数。"
      },
      {
        "condition": "冷/热均慢，或请求尚未到达引擎，或没有可对齐的观测",
        "next": "转回网关/入队与持续慢的排查；若不能重置状态或缺足量样本，停止定因并标为证据不足。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "Ready、Warmup 与业务形态覆盖",
        "href": "/radar/inference-ready-first-request-warmup-coverage/#report-mechanism",
        "task": "对照 SGLang v1.0.1/vLLM v0.36.0 健康探针、初始化和请求路径分别做了什么。"
      },
      {
        "stage": "公开案例",
        "title": "vLLM Bench：预热全失败仍继续主测量",
        "href": "/radar/vllm-bench-warmup-success-accounting/#report-mechanism",
        "task": "核对最终warmup成功数、salt与无盐回退；不要把完成日志或2/2小请求等同真实热态覆盖。"
      },
      {
        "stage": "动手验证",
        "title": "动手实验：Ready 与业务预热覆盖",
        "href": "/labs/warmup-coverage/",
        "task": "切换短探针、长形状、代表性schema和同prefix，对照四请求状态账本，区分预热与有效首输出；再阅读报告验收矩阵。"
      },
      {
        "stage": "补充反例",
        "title": "Pod Ready 不等于扩容生效",
        "href": "/radar/llmd-prefix-affinity-ready-to-goodput/#report-evidence",
        "task": "区分新实例持有计算能力与实际获得有效流量、满足SLO，避免把冷端未收到流量认成GPU慢。"
      },
      {
        "stage":"源码复验",
        "title":"昇腾Triton：相同tile遇到新的row-block数",
        "href":"/radar/ascend-triton-request-shape-specialization-first-use-stall/#report-mechanism",
        "task":"1024→1025→1040，逐条区分新编译、磁盘加载、进程内命中；作者单算子耗时不能替代真实服务TTFT。"
      }
    ],
    "quiz": {
      "context": "教学数据：服务Ready后，第一条schema A请求TTFT 900ms，第二条同shape不同prefix的A请求110ms，第三条首次schema B请求920ms。各组均为cache miss；相同模型执行路径与排队时间可对齐，CPU grammar编译仅A/B首次出现。",
      "question": "下一步最有区分力的验证是什么？",
      "choices": [
        {
          "label": "GPU一定没预热，扩大CUDA Graph捕获范围。",
          "feedback": "不同schema均只在首次变慢，且已有编译线索；没有形态相关GPU路径证据，不能直接改graph。"
        },
        {
          "label": "固定前缀、形态和路径，独立冷启动重复A/B顺序及编译观察。",
          "feedback": "正确。当前证据支持schema编译假设，独立重置和反序对照用于区分首次编译与其它冷状态；尚不能宣布生产根因。"
        },
        {
          "label": "第二条快，说明全业务已经完成warmup。",
          "feedback": "首次B仍慢，证明该判断被反例击穿；一个热形态不代表所有请求。"
        }
      ],
      "correct": 1
    },
    "boundary": "固定版本源码显示不同探针/初始化路径，并非证明所有模型必遇grammar首次开销；教学数据不来自真实服务，实际冷态分布需匹配流量与硬件独立复测。"
  },
  {
    "id": "503-endpoint-ejection",
    "short": "503 后误摘流",
    "symptom": "503 突增后，健康推理实例被摘流，流量集中到剩余实例",
    "question": "503 是输入拒绝、临时过载、上游连接失败，还是引擎真故障？",
    "first": "按单个请求、路由决策、attempt、选中实例及发生阶段串联客户端错误、网关响应来源与引擎日志。先区别请求失败和实例故障，再看摘流结果。",
    "evidence": [
      {
        "name": "响应来源",
        "look": "确认HTTP或gRPC、upstream响应耗时头、响应码/错误内容、是否由中间层合成；P/D分别找真正失败阶段，不能一律归给Decode。"
      },
      {
        "name": "实例证据",
        "look": "核对占用槽位与准入条件、设备/进程状态、合法短请求是否成功，识别输入过大拒绝和真的无法服务。"
      },
      {
        "name": "摘流与负载",
        "look": "固定路由/引擎版本和健康过滤参数，观察该实例的连续失败计数、摘流时点、剩余容量/流量分布，以及恢复后低负载独立请求。"
      }
    ],
    "branches": [
      {
        "condition": "拒绝只由超限输入或明确过载触发，匹配合法对照仍正常",
        "next": "先检查准入错误映射和健康过滤的来源归因；验证失败计数及其它请求是否被波及，不将请求错误直接当实例故障。"
      },
      {
        "condition": "合法独立对照也失败，或响应归属/阶段不清楚",
        "next": "以独立健康与引擎证据排查真故障；无来源或无对照则停止定因，不能为避免误摘流而关闭健康保护。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "SLO 分母：请求失败、重试和合格吞吐",
        "href": "/radar/inference-request-level-slo-goodput-contract/#report-mechanism",
        "task": "区分用户逻辑请求和实际attempt，两类失败账本不要混用。"
      },
      {
        "stage": "公开案例",
        "title": "llm-d/vLLM 503 错误归因公开反例",
        "href": "/radar/llmd-vllm-503-endpoint-ejection-attribution/#report-evidence",
        "task": "核对真实EPP/Envoy但替代引擎的20次请求实验及固定vLLM准入条件，避免扩大到所有GPU。"
      },
      {
        "stage": "动手验证",
        "title": "动手对照：503 错误归因与健康实例误摘流",
        "href": "/labs/endpoint-ejection/",
        "task": "切换坏请求、无头503、TCP真故障等6种场景，逐步比较两策略的摘流、正常请求和恢复；不要把教学数字当生产值。"
      },
      {
        "stage": "补充反例",
        "title": "冷回流与二次过载：llm-d 恢复边界",
        "href": "/radar/llmd-cold-recovery-prefix-cascade/#report-evidence",
        "task": "理解已恢复实例再接流量为何仍可雪崩；先核对可用容量与缓存冷热再谈流量恢复。"
      }
    ],
    "quiz": {
      "context": "教学状态：A、B两个实例平时均可服务合法短请求。A一个客户端连续发送5次远超约定上限的请求，每次503，合法短请求直连仍成功；网关摘掉A后，另一组新请求全部跑到B。未核实当前健康过滤版本及真实503来源。",
      "question": "现在最优先做什么？",
      "choices": [
        {
          "label": "503数量足够，已经证明A的GPU损坏。",
          "feedback": "连续拒绝与设备损坏不是同一证据。合法请求仍成功，需要查入参拒绝、来源及路由计数。"
        },
        {
          "label": "永久关闭健康过滤，避免任何503触发摘流。",
          "feedback": "这样可能放过真实服务故障。公开修复也有响应来源、协议和阶段条件，不是禁止摘流。"
        },
        {
          "label": "固定请求对照及版本，核对503来源、失败计数和A/B流量变迁。",
          "feedback": "正确。可以先怀疑请求级错误污染实例健康判断，但仍需要来源、版本与对照证据；若合法基线也失败，应改走真故障路径。"
        }
      ],
      "correct": 2
    },
    "boundary": "llm-d主干修复与vLLM v0.36.0 证据有版本/协议条件；某些真实引擎503也可能被该修复视作上游响应，不是健康保证。P/D与gRPC需独立核实。教学不得直接用于生产过滤或放量。"
  },
  {
    "id": "stream-final-contract",
    "short": "200 却无答案",
    "symptom": "HTTP 200 甚至收到 [DONE]，用户却无正文或流提前停止",
    "question": "协议完成、业务要求完成、实际交付完成，究竟哪一个失败了？",
    "first": "按同一请求与attempt保存脱敏原始流帧、客户端接收时刻、最终组装字段和接口类型；先冻结本次任务期望（文本、JSON或工具调用等），不要仅凭HTTP状态或最后一帧判断。",
    "evidence": [
      {
        "name": "完整协议",
        "look": "核对实际endpoint/版本定义的终态、finish_reason、错误事件、[DONE]/EOF（不能把Chat契约移植到Responses）；记录第一条和最后一条有效数据。"
      },
      {
        "name": "业务最终字段",
        "look": "重组content、reasoning与tool增量；区分预期工具调用、长度截止、拒绝与真正空正文；JSON按最终内容解析并匹配schema，不从reasoning强捞答案。"
      },
      {
        "name": "交付及结算",
        "look": "比较直连引擎和网关转发的同条件最终内容/终态；排除合并chunk、客户端取消与主动限长；取消后核对引擎请求是否终止和资源是否归还；若同一外部RID被后续attempt复用，须分别核对原请求世代和实际所有者，不能只按字符串拼接生命周期。"
      }
    ],
    "branches": [
      {
        "condition": "协议按约定终结，但最终内容缺失或schema不匹配",
        "next": "先查实际模型模板、默认thinking/grammar与解析器的耦合；做显式开关与缺省的匹配复验，缺少字段不能算成功。"
      },
      {
        "condition": "错误、异常EOF、丢帧、取消或仅转发侧失败",
        "next": "核对完整流与引擎结算，按真实协议区分预期终止与故障；若原始帧或契约未知，停止宣布成功/根因，不盲重试。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "请求级 SLO：有效输出、完整成功和goodput",
        "href": "/radar/inference-request-level-slo-goodput-contract/#report-mechanism",
        "task": "查TTFT/TPOT按数据帧计时的区别，理解完整成功分母不能忽略超时。"
      },
      {
        "stage": "公开案例",
        "title": "DeepSeek 默认 Thinking 与 JSON 正文为空",
        "href": "/radar/sglang-deepseek-default-thinking-json-contract/#report-evidence",
        "task": "核对两次已合并PR分别更改的模板/grammar判定及测试边界，不把合并等同正式镜像验收。"
      },
      {
        "stage": "动手验证",
        "title": "流式输出完整性实验",
        "href": "/labs/stream-gate/",
        "task": "逐帧回放reasoning-only、错误后DONE、长度截止与工具输出；判断协议成功和任务成功为何不同。"
      },
      {
        "stage": "补充反例",
        "title": "SGLang 流式交付与取消双门禁",
        "href": "/radar/sglang-stream-delivery-cancellation-gate/#report-acceptance",
        "task": "分别检查正常完成、取消结算、直连/网关；12月30日补充同一输出不同chunk下的工具与文本事件顺序、尾缀保真。"
      },
      {
        "stage": "源码复验",
        "title": "Kimi K3：XTML EOF 与空最终答复",
        "href": "/radar/vllm-kimi-k3-empty-response-xtml-eof-gates/#report-acceptance",
        "task": "先固定 K3 模板/解析器、tool_choice、include_reasoning及终态；分别验证公开正文、已提交工具参数完整性和隐私负控，结构标记或生成token计数不是有效答复。"
      }
    ],
    "quiz": {
      "context": "教学：预期返回 {answer: string} 的Chat兼容JSON文本；HTTP200，reasoning字段内有符合schema的JSON，最终content为空，finish_reason=stop，随后[DONE]；没有tool请求或被批准的reasoning回退规则。",
      "question": "哪项结论最准确？",
      "choices": [
        {
          "label": "终态已观察到，但最终JSON正文任务未完成。",
          "feedback": "正确。正常终态不证明业务字段有效；重组最终content再按schema验证，reasoning不能冒充最终答案。"
        },
        {
          "label": "[DONE]已到，整个用户请求必然成功。",
          "feedback": "[DONE]仅证明对应传输标记被接收，不能证明最终content和业务契约正确。"
        },
        {
          "label": "所有空正文都是引擎崩溃，直接重启。",
          "feedback": "该例有正常终止，且可能是解析/模板状态错位；还需匹配对照。工具调用等任务空正文也可能合规。"
        }
      ],
      "correct": 0
    },
    "boundary": "教学只约束本例Chat兼容文本/JSON任务；实际Responses、工具、拒绝、限长、取消、多个choice等各有契约。固定SGLang PR不能证明所有入口、模型或生产版本已修复。"
  },

  {
    id:'version-fence',short:'变更后串版本',symptom:'权重或 LoRA 更新后，同样请求输出却不一致',question:'旧流、新流、缓存和实际计算使用的是哪个版本世代？',
    first:'先保存一条异常请求的请求 ID、实际模型/adapter 世代、各 Rank 的有效版本、路由目标与客户端完整终态；不要仅以服务名、路径、HTTP 200 或 Ready 判断切换完成。',
    evidence:[
      {name:'生成与控制操作',look:'reload/add/remove/control 请求是否独立，何时通知完成；在途流开始/结束与每次生成读取到的adapter世代、调度ID能否对齐。'},
      {name:'权重与缓存身份',look:'权重/adapter immutable revision、实际加载摘要，持久缓存命名及运行时布局；同名路径、相同尺寸或prefix命中不证明同一世代。'},
      {name:'恢复/对照',look:'独立新旧请求、无缓存冷算，与缓存命中路径及原流完整终态逐一比较；记录失败数、合格goodput、回暖、旧资源结算及回滚可用性。'},
    ],
    branches:[
      {condition:'不同世代混入同一在途请求或旧缓存',next:'按现有变更门禁隔离未证实世代、冻结候选证据；分别验旧流终止、新请求实际版本、缓存隔离，不拿命中率掩盖错误。'},
      {condition:'仅有主干修复或Ready，无目标发行及请求级证明',next:'先核对实际镜像、固定源码与完整变更契约，使用离线和批准的灰度负控验证；未经验证不能认定修复已生效。'},
    ],
    links:[
      {stage:'原理',title:'同路径重启换权重：持久KV身份与Linker分裂',href:'/radar/sglang-hicache-checkpoint-restart-identity/#report-mechanism',task:'列出controller、direct-linker和session各自的缓存身份或世代入口。'},
      {stage:'公开案例',title:'vLLM LoRA热更：主干修复并不等于发行',href:'/radar/vllm-lora-generation-reload-version-fence/#report-evidence',task:'比较正式v0.36.0与候选的生成入口和显式add_lora约束，记录作者真实反例与尚未覆盖的边界。'},
      {stage:'动手验证',title:'KV身份实验：同长度不等于同状态',href:'/labs/kv-identity/',task:'用逻辑head错配负控理解“身份等于长度”的错误；这是布局教学，不是adapter实际热更实验。'},
      {stage:'补充反例',title:'Dynamo 滚动升级：新路由不等于容量恢复',href:'/radar/dynamo-pd-rollout-route-and-capacity-gates/#report-acceptance',task:'将请求完整交付、旧实例退出、候选容量及回滚逐项核对，不能只看健康状态。'},
    ],
    quiz:{context:'教学现象：同一adapter名称从版本A切到B，新Worker Ready。一个切换前发出的流仍在生成，另一个新请求命中持久缓存。未取得实际世代和缓存证据。',question:'现在最有把握的结论与下一步是？',choices:[
      {label:'Ready就证明旧流和新流都只能使用B。',feedback:'Ready没有证明在途流的权重世代，也未证明缓存命名隔离。'},
      {label:'分别核对旧流世代、实际新请求世代及冷算/缓存身份，再走既有门禁。',feedback:'正确。只有请求级证据才能判定混用、完整终态与回滚条件；不要事后拼接不同请求的日志。'},
      {label:'同一adapter名称说明缓存仍可安全复用。',feedback:'名称、路径和逻辑token相同并不证明权重未变或实际状态相容。'},
    ],correct:1},
    boundary:'此路径用于隔离证据和验收设计。LoRA作者A100案例、HiCache作者单910B小模型及公开候选并不证明其它引擎或实际线上版本存在同一缺陷；任何生产变更/止损仍经既有批准路径。',
  },

  {
    id:'startup-fault-domain',short:'启动故障域',symptom:'多卡 / 多机冷启动失败：是 OOM、通信还是初始化顺序？',question:'最后一个完成的启动阶段是谁，首个异常来自哪个 rank 与哪种资源？',
    first:'沿同一次实例启动记录进程、模型/镜像、各 rank、GPU/NPU 设备与通信库版本、权重加载与内存 profiling、通信初始化、graph warmup、Ready 的先后。取最早原始异常和相应 rank，而不是只看最终 watchdog、容器退出或上层 graph 报错。',
    evidence:[
      {name:'容量账与实际分配',look:'权重驻留、KV/state pool、工作区与设备/主机峰值；记录规划器需要与可用字节，设备分配失败或 cgroup OOM 证据。不要用总卡数推断单 rank 可用容量。'},
      {name:'通信和依赖阶段',look:'rank/group/team/communicator 建立和失败、首个 collective、网络路径与后端、实际分配的资源限制；核对节点拓扑、PP/TP/EP/DP 及版本，区分图捕获外层报错。'},
      {name:'就绪契约',look:'按相同镜像、拓扑、输入与初始化阶段对齐冷启动记录，分开是否Ready、端到端短请求/长请求、完整终态与合格SLO；回暖和旧实例退出不等同于可用。'},
    ],
    branches:[
      {condition:'设备内存或 KV/主机预算已出现具体缺口',next:'基于同一启动配置重建每 rank 容量账；把无法准入的长度/并发与其它通信错误拆开。确认真正的资源瓶颈，再按既有门禁验证调整候选。'},
      {condition:'首个失败是 communicator/team、collective 或 PP 上下游等待',next:'先辨识初始化顺序、真实控制/数据通路和故障 rank；只对已知边界做离线或批准的灰度单变量验证。不要仅凭外层 CUDA Graph 错误增加显存、重试次数或修改网卡参数。'},
    ],
    links:[
      {stage:'原理',title:'多机推理：PP / PD 与 hostNetwork 的边界',href:'/radar/multinode-inference-rdma-hostnetwork-transport/#report-mechanism',task:'标出 rendezvous 控制面、PP 激活或 P/D KV 数据面及真实 RDMA NIC/GDR 条件。'},
      {stage:'公开案例',title:'GLM-5.4 32 卡 H20：NVSHMEM team 耗尽',href:'/radar/sglang-glm54-h20-nvshmem-team-exhaustion/#report-evidence',task:'从作者原始异常分辨 team 配额与图捕获外层提示，记录正式版本和开放修复的不同状态。'},
      {stage:'动手验证',title:'RDMA / hostNetwork / PP 路径实验',href:'/labs/rdma-path/',task:'逐一关闭设备可见性或 peer 可达条件，比较跨机路径与同机未知后端；教学不等于实际链路测试。'},
      {stage:'补充反例',title:'Qwen4 / 910B：长上下文 KV 资源准入不足',href:'/radar/qwen4-ascend-long-context-admission/#report-acceptance',task:'比较 A2 的明确 KV 容量缺口与 A3 不同单次请求，判断 Ready 和有意义长输出不能互相替代。'},
      {stage:'配置反例',title:'DeepSeek-V4.1 / 910B：全局 KV dtype 与算子合同冲突',href:'/radar/ascend-deepseek-v41-kv-dtype-static-admission-contract/#report-mechanism',task:'区分具体dtype EZ0020与通信、OOM；检查混合格式自身PP/DCP/KV传输约束及能力豁免，不能只看Ready。'},
    ],
    quiz:{context:'教学现象：32 卡服务的权重加载完成，接下来 graph warmup 报错；首个 rank 的日志却显示某个通信 team 数量达到上限。没有观察到显存申请失败或容器 OOM，实例尚未Ready。',question:'最可靠的下一步是？',choices:[
      {label:'Graph 报错即显存不足，直接增加卡数。',feedback:'不能由上层错误推出缺内存；更多 rank/通信组甚至可能增加 team 需求。'},
      {label:'先对齐首个异常、group/team 资源、配置版本及 rank，再验证是否可达Ready与完整业务输出。',feedback:'正确。此时有通信资源失败的正向线索，但是否根因仍需匹配配置的反例、完整启动/请求证据。'},
      {label:'不断延长 watchdog 即可确认服务已经恢复。',feedback:'延长等待不证明依赖可用；未出现 Ready 和业务完整终态就不能判定恢复。'},
    ],correct:1},
    boundary:'GLM-5.4公开作者H20个案、Qwen4 Ascend不同NPU配置及教学RDMA路径均非本站真实生产复现。此路线不授权线上改卡数、通信环境变量、重试或阈值；以实际部署证据和既有变更流程为准。',
  },

  {
    id:'running-kv-reclaim',short:'运行中KV不足',symptom:'服务已Ready，Decode 报回收后仍 OOM；先来的请求反而失败',question:'当前持有 KV 的对象是否已进入调度器的可回收集合，其生命周期是否真的结算？',
    first:'对齐同一实例、rank、请求世代、终态与实际 KV allocator 水位。分别记录 running_batch、停驻 chunked_req、缓存树的已完成但仍锁定对象、在途复制/ACK 与可驱逐/可分配数量。不要只看总 GPU 显存、HTTP200 或“request finished”日志。',
    evidence:[
      {name:'容量账与预算',look:'同一时刻 allocator free / 已分配 / 可逐出 / 被锁住 slot、每请求已持与未来需求、页大小及准入预算；区别当前物理占用与未来投影。'},
      {name:'两类对象归属',look:'尚未完成的长 prompt 是否停在 chunked_req 且不在 decode retract 范围；已经完成的请求是否有 write-through D2H copy 的锁未 ACK、未变可驱逐。需要不同对象状态与时间证据。'},
      {name:'业务终态与真正结算',look:'关联同一请求全流帧，识别HTTP/SSE内部错误，直到目标输出完成、请求结束、ACK/锁释放、可驱逐和 allocator可用值逐项验证；等待的延迟代价需独立实测。'},
    ],
    branches:[
      {condition:'后来的未完成 prefill 已占物理 KV，却无法继续且不在 retract 集合',next:'复核连续分块预算与整请求投影是否一致，记录 A/B 入场、park 与首个失败。用可续段及刚好不足的负控检查候选，而非仅增加全局显存或重试。'},
      {condition:'后来请求已完成，write-through copy/ACK 所持锁仍阻止回收',next:'核对在途备份、锁的实际所有者、ACK与驱逐/分配前后差异。局部阻塞drain并不证明多rank调度安全；等待有界、协同及控制面SLO另行验证。'},
    ],
    links:[
      {stage:'原理',title:'KV容量：逻辑、page与每rank物理账',href:'/labs/kv-capacity/',task:'核对模型架构、KV dtype、SWA及每rank真实剩余预算；不要把理想打包当引擎准入。'},
      {stage:'公开案例',title:'HiCache：B已结束却持有回收锁，H20的A报错',href:'/radar/sglang-hicache-backup-lock-last-decode-oom/#report-evidence',task:'查看作者真实A6000/H20配对数据，辨别普通EOS负控、已关闭未合并的drain候选、HTTP200末事件500。'},
      {stage:'动手验证',title:'Chunked Prefill 停驻 KV：池内有B、回收集合无B',href:'/labs/parked-prefill/',task:'比较默认缺503 slots与小chunk不缺槽、续段合法、一slot边界等教学对照。'},
      {stage:'补充反例',title:'P/D 空 Decode 池却队首阻塞',href:'/radar/sglang-pd-decode-head-of-line-reserve/#report-mechanism',task:'判断空池下队首未入场与已经占池的B导致A中止是不同故障，不将等待和用户500混为同一根因。'},
      {stage:'回退反例',title:'MiniMax 稀疏 KV 撤回缺少 CPU copy',href:'/radar/sglang-minimax-sparse-kv-retraction-cpu-copy-contract/#report-mechanism',task:'演示有压力才触发的retract分支；核验主K/V、辅助索引、布局与新slot，不把普通Decode通过当稳定性门禁。'},
    ],
    quiz:{context:'教学：B已返回正常EOS、仍有write-through备份ACK在途，锁住的KV足以覆盖A缺槽。A流HTTP200，但末事件abort/500，当前allocator仍无余量。没有观察到chunked_req持有B。',question:'哪项判断最有依据？',choices:[
      {label:'B已结束，说明其KV必然已经可分配；A的500应忽略。',feedback:'完成、备份ACK、锁释放、可驱逐与实际可分配是不同状态，流末错误不能由HTTP200掩盖。'},
      {label:'应立即套用parked chunk准入候选并认为所有OOM都修复。',feedback:'此处B已完成，而parked chunk是未完成、已占KV且不在retract集合，机制不同。'},
      {label:'核对ACK/解锁/驱逐后allocator是否真的恢复，再与有界等待和请求完整性门禁对照。',feedback:'正确：已有回收锁线索，不等于回收已完成；还需实际容量与完整输出、控制面和多rank一致性证据。'},
    ],correct:2},
    boundary:'本路线来自公开单H20/A6000/H200等作者各自测试和本站局部CPU/教学推演，非同一硬件、非本站生产复测。#59992开放、#60600已关闭未合并；不得直接当作正式版本修复或将某个示例slot数、延迟阈值外推到生产。',
  },

  {
    id:'shutdown-host-reclaim',short:'关停Host残留',symptom:'模型升级 / 扩缩后旧进程已退，Host pinned 内存却越来越多',question:'真正的分配所有者、在途传输、设备Reset与资源释放先后是否都已结算？',
    first:'围绕同一次带流量的受控生命周期，保存启动前、启动后、请求后、关停后等待固定时间的Host和NPU资源账，关联实际 worker/connector owner、各rank调用日志和退出状态。不要把进程退出或Pod删除当作 pinned 内存已归还。',
    evidence:[
      {name:'生命周期差额',look:'同条件 start→请求→graceful stop，单轮after-down减before-up，记实际MemAvailable及作者hidden估算、设备/Host allocator各自统计；避免把baseline不同的实验直接减绝对值。'},
      {name:'释放顺序与异常',look:'分离KV offload、PLE/Engram、Mooncake/AscendStore等不同owner；找in-flight event/sync、ACL unpin/free的返回值、设备reset先后与teardown错误。失败必须保留owner用于核对，日志“清理完成”不证实每个分配已释放。'},
      {name:'连续稳定性',look:'重复受控轮次并观察pinned/host水位斜率，记录旧流完整输出、优雅退出时限、rank异常及后续实例Ready。单次成功和残留减少不等于不再泄漏。'},
    ],
    branches:[
      {condition:'某个owner未释放或在设备Reset后才释放',next:'核对实际版本、connector依赖和释放回执；先离线对照有/无相关owner、正常/失败路径，再按已有批准流程验收目标镜像，不以局部patch等同全部资源归还。'},
      {condition:'部分owner已确认释放，但Host总残留仍不下降到可接受水平',next:'继续分解PLE/Engram或其它pinned来源与driver teardown。不要把两个不同拓扑、不同启动基线的实验改善量直接相加或从配置预算推算实际归还。'},
    ],
    links:[
      {stage:'原理',title:'请求终态与资源结算：HiCache写入ACK',href:'/radar/sglang-hicache-backup-lock-last-decode-oom/#report-mechanism',task:'区分请求完成、备份ACK、锁解开、可驱逐和实际自由资源；不将GPU KV问题等同Host pinned泄漏。'},
      {stage:'公开案例',title:'910B4 P/D关停：63.432→44.556 GiB估算残留',href:'/radar/vllm-ascend-pinned-host-shutdown-accounting/#report-evidence',task:'逐项重算作者不同before基线的单轮残留；区分75 buffers的每rank合计与另一TP8单实例实验。'},
      {stage:'动手验证',title:'KV归属实验：持有者和身份必须明确',href:'/labs/kv-identity/',task:'用教学身份错配理解“名称相同不代表owned state相同”；这不是实际ACL释放、Host账或NPU性能测试。'},
      {stage:'补充反例',title:'Ascend NPU故障协调恢复的边界',href:'/radar/vllm-ascend-v035rc1-recovery-boundaries/#report-acceptance',task:'对齐故障检测、请求终态、实例恢复与资源结算门禁，不把进程恢复直接当设备/内存回收完成。'},
      {stage:'源码复验',title:'DWDP异步专家权重VMM teardown',href:'/radar/sglang-dwdp-expert-vmm-release-device-fence/#report-mechanism',task:'辨别copy完成、compute仍在读与实际设备同步；GPU VA释放不是Host pinned内存的同一指标。'},
    ],
    quiz:{context:'公开数据启发的教学：两个受控1P1D轮次的before-up不同，修复前与候选单轮hidden增量分别63.432和44.556 GiB；4个Decode rank日志声称全部75 buffers释放，仍有teardown错误。候选PR尚开放。',question:'当前可下什么结论？',choices:[
      {label:'每轮残留降低约18.876 GiB，但仍有未结算；核对不同owner、错误及匹配版本多轮结果。',feedback:'正确。残留降低不是清零；先核对实际释放返回与归属，不能把不同拓扑或日志单位拼成完整内存账。'},
      {label:'设备卡内存和进程已退出，Host残留必然来自系统正常缓存。',feedback:'没有owner与释放证据无法判断；pinned内存与普通page cache、HBM不同。'},
      {label:'把其它单实例实验19.46 GiB改善相加，就得到本P/D服务的总收益。',feedback:'两组拓扑、基线、候选及负载不同，不能合并成一次实际收益。'},
    ],correct:0},
    boundary:'910B4作者报告是固定设备、软件、配置与单轮对照；#26350/#26389 仍开放，原teardown错误及其它泄漏未解决；任何NPU/driver释放时机、生产关停顺序和容器操作需按现有授权流程验收。',
  },

  {
    id:'agent-replay-fidelity',short:'Agent负载偏差',symptom:'公开压测SLO通过，真实Agent多轮流量却把少数副本打满',question:'压测保留了真实跨会话共享prefix、依赖和请求形态，还是只模拟了请求长度？',
    first:'先按授权保留聚合或脱敏的目标模型流量形态：跨会话共享系统/工具prefix、同session后继、输入输出长度、并发与到达间隔、工具调用与取消/终态。真实文本或工具输出需要符合数据治理；无法访问时明确合成负载的盲区。',
    evidence:[
      {name:'工作量保真',look:'同一目标模型、版本与采样条件，检查每会话 token总量/峰值、跨会话公共prefix保留、工具依赖及session marker；记录回放与原记录的比值而非仅平均吞吐。'},
      {name:'路由和副本',look:'按同负载对齐实例分布、真实token成本、prefix命中与排队/尾延迟；控制回放中是否无意隔离共享前缀，避免用不共享负载证明热点路由安全。'},
      {name:'质量与SLO分开',look:'工具强制、记录输出替换、图依赖与失败传播会改变行为；区分真实live质量验证、回放稳定性/性能及合成负载覆盖。每项均看完整成功终态及合格goodput。'},
    ],
    branches:[
      {condition:'压测请求长度接近，但共享prefix/依赖结构被打散',next:'构造匹配的跨会话公共prefix与依赖负控，比较副本负载和真实token估算；缺真实分布时不要直接外推最优并发。'},
      {condition:'回放强制工具、复用记录结果或失败传播改变了模型行为',next:'用回放复测负载和服务SLO，用独立live‑run/人工质量集核对真实行为及完整终态；记录版本、替换比例、跳过session与不确定性。'},
    ],
    links:[
      {stage:'原理',title:'Herschel：保留触发依赖的受控实验',href:'/radar/herschel-production-inference-rsi-evidence-loop/#report-mechanism',task:'判断缩小部署后是否仍保留原瓶颈触发条件，而非只比较不同配置的峰值。'},
      {stage:'公开案例',title:'IBM/Red Hat：目标Agent trace暴露路由偏置',href:'/radar/agent-trace-replay-workload-fidelity-llmd/#report-evidence',task:'分清会话token比值、真实共享prefix与每卡吞吐；补读Particle调度否决对照，保留固定episode到达、依赖及最后终态，勿从输入P95推导延迟或质量。'},
      {stage:'动手验证',title:'Agent路由与调度对照实验',href:'/labs/agent-routing/',task:'比较prefix亲和与拥塞，并记录请求完成/归还槽，不把教学调度当实际llm-d复现。'},
      {stage:'补充反例',title:'请求级SLO与goodput门禁',href:'/radar/inference-request-level-slo-goodput-contract/#report-acceptance',task:'保留失败、错误后终态与取消的分母；在实际业务契约下选择匹配基线与受控复测。'},
    ],
    quiz:{context:'教学：公共负载按session独立散列大段prefix，实际Agent会话共享约17K token的工具定义。两种压测平均输入长度相同，公开负载各副本均衡，真实形态虽高命中却排队。',question:'哪项结论更可靠？',choices:[
      {label:'平均token长度同样大，公开压测的最优并发可以直接用于生产。',feedback:'长度不是共享结构和到达依赖；两种负载可能触发不同路由亲和与排队。'},
      {label:'保留跨session共享prefix、依赖和目标模型形态，对照真实token负载估算与副本SLO；另行验证真实Agent质量。',feedback:'正确。测试应保住实际触发条件，同时区分回放工具强制/记录替换与真实质量。'},
      {label:'既然某些prefix命中高，所有副本可用性一定提高。',feedback:'高命中仍可能使少数副本过载，合格goodput和尾延迟需独立观测。'},
    ],correct:1},
    boundary:'公开作者H100/H200四MoE测量、Inference Perf v0.7.1局部函数证据与本站教学并不是用户H20/昇腾910、网关或生产质量验证；测试使用授权数据并走既有审批。',
  },


  {
    id:'step-wall-regression',short:'算子快服务慢',symptom:'升级后 NPU 算子耗时下降，服务吞吐却下降',
    question:'是否真的减少了端到端关键路径，还是 Host 调度、融合/布局、等待或测量口径变了？',
    first:'冻结同一模型、量化、硬件、请求长度/并发、暖态、版本和完整输出契约。先在无 profiler 的配对负载确认服务退化，再给 forward/step 对齐 Host 与设备时间线。',
    evidence:[
      {name:'服务与计量边界',look:'同时收集客户端 req/s、engine tok/s、TTFT/TPOT、尾延迟和合格goodput；设备算子累计耗时与step wall不是同一个时间域，不把它们的差额直接当CPU busy。'},
      {name:'编译图与实际布局',look:'对比实际FX/ACL graph和matched_count、Q/K/V shape/stride、contiguous是否实际复制、cache写地址及PAD；相同的数学view或源码调用不等于有相同融合和物理复制。'},
      {name:'Host关键路径',look:'按forward id对齐launch间隙、API调用次数、设备busy区间、依赖与异步重叠，检查FIA tiling/workspace与模型图；nested API统计不能直接相加为wall。'},
    ],
    branches:[
      {condition:'同负载无profiler服务退化；设备算子统计却更短',next:'保留旧版为可回退基线，分离算子执行和Host/间隙，先以受控小样本验证真实融合/布局，再做无profiler配对回归。'},
      {condition:'单一局部补丁有所改善，但未恢复旧基线或合格SLO未知',next:'只标记已恢复的局部差额，不允许以平均延迟或算子收益自动放量；保留未解释的FIA/Host路径、独立正确性和尾延迟验收。'},
    ],
    links:[
      {stage:'原理',title:'H20 算子调优：从 kernel gain 到服务准入',href:'/radar/sglang-h20-moe-tuning-table-admission/#report-acceptance',task:'分开内核、端到端指标和适用形态；不同请求形态不直接相减。'},
      {stage:'公开案例',title:'910B3：NPU计算耗时降而step wall升',href:'/radar/vllm-ascend-qwen3-fusion-fia-regression/#report-evidence',task:'核对106.9→94 req/s与engine tok/s不同分母，重算作者局部恢复和仍未解释的差额。'},
      {stage:'动手验证',title:'Ascend固定源码/CPU布局及重叠负控',href:'/radar/vllm-ascend-qwen3-fusion-fia-regression/#report-experiments',task:'对照连续与strided V、显式head数与-1 view以及嵌套API并集，自己指出CPU不能证明的NPU行为。'},
      {stage:'补充反例',title:'请求级SLO与goodput验收',href:'/radar/inference-request-level-slo-goodput-contract/#report-acceptance',task:'保留所有请求、错误与未完成分母，比较SLO合格吞吐和实际卡时，不以设备util或平均时延自动替代。'},
    ],
    quiz:{context:'公开作者数据启发：同C60下，旧版NPU op累计21.66ms/step、wall约25ms；新18.00ms和31.5ms。局部修复提高engine吞吐但仍低于旧版。',question:'当前证据最适合支持哪项判断？',choices:[
      {label:'NPU算子耗时降3.66ms，所以必须放量。',feedback:'服务wall反而升高且SLO未知；局部kernel改善不能代替真实服务验收。'},
      {label:'差额13.5ms就是FIA CPU占用，所有API累计耗时加起来即可定位。',feedback:'差额只是不同统计口径的线索，嵌套和异步区间可能重叠；需对齐实际Host与设备时间线。'},
      {label:'保留旧版，按匹配负载验证融合/布局与Host等待，再独立测请求完整性、尾延迟和goodput。',feedback:'正确。先定位可控变量、确认局部收益及未解释差额，最后使用冻结的服务门禁。'},
    ],correct:2},
    boundary:'公开作者单910B3 W8A8短请求对照与独立CPU source fixture不代表用户生产、H20或其他模型；真实编译器、NPU和放量仍待验证。',
  },


  {
    id:'capacity-isolation-gate',short:'容量与隔离门禁',symptom:'声明的上下文可用，如何确认实际容量与输出状态始终正确？',
    question:'上线前双侧资源、拒绝终态和状态所有权是否都被验证，而不只是HTTP成功与吞吐？',
    first:'记录本次变更版本、两侧真实可服务容量和声明范围。仅在授权隔离环境使用自有合成标记与正常/拒绝反例，验证每个请求的状态身份、完整终态和资源结算；不操作他人或真实客户数据。',
    evidence:[
      {name:'声明与资源事实',look:'从实际运行的P/D实例读取容量、并行切分、精度、KV管理配置及版本；同一模型不同池可能不同。声明合格范围须有双侧可证明容量和同范围服务验收。'},
      {name:'终态与请求所有权',look:'区别HTTP成功、正确输出、明确拒绝和断流；隔离环境合成标记只用于确认自己的请求与状态匹配。已经持有资源或存在在途操作的请求不得走未入场的无资源路径。'},
      {name:'变更和恢复证据',look:'记录隔离、回滚、双侧状态终止与回收完成/超时/失败分类。Ready、资源数恢复及无checksum告警各自都不能代替正确性和隔离完整性。'},
    ],
    branches:[
      {condition:'P或D实际可服务容量小于声明，或缺少一侧证据',next:'拒绝当前发布门禁，调整经授权的声明或资源配置并在隔离环境走完整验收；不要从HTTP成功推定容量已满足。'},
      {condition:'出现请求状态归属、完整终态或资源结算异常',next:'依既有流程隔离受影响候选，保留必要且受保护的证据，回滚或修正后先独立验证正常路径与安全拒绝/回收，再恢复流量。'},
    ],
    links:[
      {stage:'原理',title:'P/D 分离的状态交接与可接管条件',href:'/handbooks/pd-handoff/',task:'读原教学路径并区分数据齐套、控制消息、身份与接管；教学不证明真实部署。'},
      {stage:'公开案例',title:'Cloudflare 运维复盘：真实容量与请求隔离',href:'/radar/cloudflare-pd-production-admission-isolation-gates/#report-evidence',task:'按厂商事件范围区分配置、退役安全修复和恢复验证；仅防御性研读，不复现事故。'},
      {stage:'动手验证',title:'本地KV归属教学实验',href:'/labs/kv-identity/',task:'用自有合成场景判断等长状态何时仍不能复用；不触碰真实服务或跨账户数据。'},
      {stage:'补充反例',title:'SGLang HiCache ACK与实际资源结算',href:'/radar/sglang-hicache-backup-lock-last-decode-oom/#report-mechanism',task:'分开请求结束、确认、可驱逐、实际可分配资源；不以超时或计数变化推断状态安全。'},
    ],
    quiz:{context:'纯教学：声明契约需要两侧都通过容量验证；P侧证据不足、D侧已通过，普通HTTP/流式冒烟成功。本地正常路径通过，但安全拒绝与状态身份证据仍缺失。',question:'当前可否将该候选视为通过稳定性门禁？',choices:[
      {label:'可以，HTTP成功且D侧资源通过就足够。',feedback:'两个阶段的资源、真实终态与所有权是独立约束，HTTP成功不足以补齐另一侧。'},
      {label:'不能。冻结声明和版本，补齐双侧资源、正常/安全拒绝、状态身份与结算证据再独立评审。',feedback:'正确。这是运行态部署验收，不是重跑一套通用效果评测，也不能先放量再等待证据。'},
      {label:'只要资源计数回到了基线，就可以忽略其他证据。',feedback:'资源数不能证明每次状态归属、输出语义与异步完成，必须保留对应终态和所有权。'},
    ],correct:1},
    boundary:'协调披露的历史公开事件不是用户公司事故、当前新漏洞或外部服务测试指引；本路径仅使用公开案例与授权隔离合成数据的防御性验收。任何线上变更、隔离和恢复须沿既有审批。',
  },

  {
    id:'multimodal-release-gate',short:'多模态准出',symptom:'插件 CI 通过，但图像 / 视频服务新形态首次请求很慢或交付失败',
    question:'版本、模型/形态、并行布局和实际接口交付的证据是否属于同一个候选？',
    first:'固定构建 SHA、插件/基础引擎版本、设备拓扑、checkpoint、分辨率、帧数、去噪步数、并行布局和客户端输出契约。先区分离线模型验证、同构建门禁及真实服务验收。',
    evidence:[
      {name:'同构建 CI',look:'记录最新构建与该构建的单设备、多设备校验结果；分别确认产物摘要、支持表的 PR / nightly 区别。旧构建绿色不代表新候选。'},
      {name:'形态与编译',look:'核对实际 eager/编译路径、编译缓存身份、请求 shape 与布局、独立冷态/热态各自的端到端延迟；不要用一个低分辨率短样例替代完整业务配置。'},
      {name:'服务交付',look:'实测已授权隔离环境 API 请求、完整输出及格式、时长/帧数、失败终态、资源归还与匹配的合格吞吐；交互式音视频/工具会话另验状态契约；理解任务还要用同标识不同自有合成内容、缺媒体和冷重算的负控证明输入语义。'},
    ],
    branches:[
      {condition:'两个 CI 结果来自不同构建，或只有离线模型/小形态测试',next:'保留候选但不放量，补齐同构建证据、真实目标形态、冷/热与对应 API 的端到端验收。'},
      {condition:'同构建 CI 和目标形态均通过，但真实服务交付或合格吞吐未通过',next:'定位阶段、编译、编码/传输和输出边界；不得只按计算核耗时或生成样例成功放量。保留前一可回退版本。'},
    ],
    links:[
      {stage:'原理',title:'vLLM Ascend 插件：宿主与引擎版本合同',href:'/radar/vllm-ascend-plugin-contract-upgrade/#report-mechanism',task:'区分上游接口、插件扩展与跨仓库版本验证，避免将一个后端支持等同另一后端。'},
      {stage:'公开案例',title:'TorchTPU：固定版本、形状与同构建发布门禁',href:'/radar/vllm-omni-torchtpu-shape-release-gates/#report-evidence',task:'读实际公开双 nightly 同构建证据，辨别文章支持表、离线 CI、CLI 和线上接口的边界。'},
      {stage:'动手验证',title:'TorchTPU 对照：形态与发布门禁负控',href:'/radar/vllm-omni-torchtpu-shape-release-gates/#report-experiments',task:'用报告反例区分跨构建绿色、缺失/失败结果以及目标 shape 未覆盖；CPU验证不能代替设备验收。'},
      {stage:'补充反例',title:'MAGI-2：音视频完整交付与合格输出秒',href:'/radar/magi2-diffusion-serving-multimodal-gates/#report-acceptance',task:'从权重版本、冷启动到完整音视频产物，区分处理时长、首响应与合格输出量。'},
      {stage:'语义反例',title:'vLLM 多模态缓存身份绑定验收',href:'/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-acceptance',task:'固定同UUID不同自有合成内容，区分旧行为、候选、缺媒体及协议形状；内容绑定不代替权限隔离。'},
    ],
    quiz:{context:'纯教学：版本A的单设备 nightly 成功，版本B的多设备 nightly 成功；B的目标模型小图离线生成成功，但多帧真实API未测。',question:'现在是否有完整证据允许B放量？',choices:[
      {label:'有，两次绿色 CI 可以合并证明B。',feedback:'跨构建结果不能补齐B的单设备、版本及形态一致性。'},
      {label:'有，离线小图完成已证明多帧真实接口。',feedback:'离线与接口不同，目标形态和产物终态仍缺真实证据。'},
      {label:'没有。先补齐B同构建证据，再以目标形态测试实际接口、输出完整性与SLO。',feedback:'正确。把版本证据、设备/形态覆盖、真实服务交付分开，再由既有准出机制独立判断。'},
    ],correct:2},
    boundary:'固定 TorchTPU v0.34.0 公开证据仅为 Ironwood 单机及列明模型；本站 CPU 反例是局部逻辑验证，不证明 H20、昇腾910、多机、真实生成质量或生产SLO。',
  },

  {
    id:'request-migration-contract',short:'运行中迁移',symptom:'升级、热点或故障需要迁移正在生成的请求，能否真正不中断？',
    question:'恢复的是整进程、请求计算状态，还是客户端看到的连续输出？',
    first:'先确认当前实际版本和支持路径，将已接收请求、计算进度、已生成 token、已发送游标、客户端确认与唯一 owner 分开记录。不要把整进程 checkpoint、P/D 交接、KV 缓存复用和单请求迁移当成一种能力。',
    evidence:[
      {name:'计算状态与兼容性',look:'记录固定模型/权重/并行布局、KV 内容身份与实际可恢复边界、采样历史和待生成状态；整进程 checkpoint 注意 pause/idle、所有 rank、未完成异步传输与实际 prepared 状态。'},
      {name:'输出所有权',look:'关联 request/attempt/epoch 和有序输出；比较已生成未发送、已发送及客户端确认的游标，任何时刻只有一个有权提交输出的 owner。仅服务端发送计数不能证明客户端收到了。'},
      {name:'失败和恢复',look:'在授权隔离测试中分别观察目标就绪、旧 owner 撤销、丢失/重复/乱序、断链后客户端恢复语义、终止和资源清理；记录迁移失败时本地续跑、失败终止或回退的条件。'},
    ],
    branches:[
      {condition:'只有 KV/进程恢复或已有 P/D 重建成功',next:'仅确认该路径的局部恢复；不能标记为单请求任意迁移或无损客户端流恢复，需补齐请求和协议的状态契约。'},
      {condition:'目标接管但客户端确认或旧 owner 撤销证据缺失',next:'不承诺 exactly-once；仅在协议和证据完备时接续，其他情形应明确失败或使用可证明的回退。禁止两个 owner 同时提交。'},
    ],
    links:[
      {stage:'原理',title:'SGLang：整进程 checkpoint、P/D 重建与单请求迁移',href:'/radar/sglang-request-checkpoint-live-migration-contract/#report-mechanism',task:'追踪固定 v1.0.1 已实现路径与开放提案，区分计算、输出、外部捕获和实际恢复条件。'},
      {stage:'公开案例',title:'Dynamo：sidecar 迁移错误与边界',href:'/radar/dynamo-sidecar-migration-error-boundaries/#report-evidence',task:'阅读实际公开版本支持与异常边界，不把已有 P/D 路由能力等同任意请求 checkpoint。'},
      {stage:'动手验证',title:'本地请求序列：游标、epoch、单owner、断链负控',href:'/radar/sglang-request-checkpoint-live-migration-contract/#report-experiments',task:'逐项判断已生成未发送和已发送未确认；用合成序列验证重复/漏 token，明确不能证明真实网络恢复。'},
      {stage:'补充反例',title:'请求 RID 世代与迟到流式清理',href:'/radar/sglang-stream-rid-generation-cleanup/#report-evidence',task:'核对旧世代状态、迟到事件和清理边界，避免复用同一 RID 就视为同一次输出。'},
    ],
    quiz:{context:'纯教学：源实例已生成 10 个 token、服务端已发送 8 个，客户端最后确认位置未知。备用实例重建了相同 KV，旧实例 owner 尚未撤销。',question:'当前能否宣称无损迁移并继续流式输出？',choices:[
      {label:'可以，KV相同即证明从第9个token续接。',feedback:'KV只是部分计算状态；服务端发送8个不证明客户端真正接收了8个。'},
      {label:'不能。先验证唯一owner、采样和输出状态，确认客户端游标/协议；缺证据时明确失败或回退。',feedback:'正确。计算恢复、输出所有权和客户端连续交付必须分别验证。'},
      {label:'可以，两实例同时输出可避免断流。',feedback:'两个输出owner可能产生重复、乱序和不同状态；必须有可验证的唯一提交者。'},
    ],correct:1},
    boundary:'SGLang #62859 为开放提案，并非当前已交付任意单请求迁移。当前固定 v1.0.1 仅核实报告列明机制，CPU教学验证不代表 H20/910、AIGW 或任何线上服务无损升级。',
  },

  {
    id:'pd-topology-coverage',short:'P/D拓扑配对',symptom:'P/D 两端都 Ready、传输也报告结束，但输出正确性仍未确认',
    question:'两侧模型层、并行拓扑、对端能力和请求状态真的覆盖了这次交接吗？',
    first:'先冻结版本、模型身份、P/D两端受支持的并行布局及连接器类型。用授权隔离环境的自有合成数据核对层集合、每组rank的一致性、对端世代与实际完成证据；不对真实服务尝试异常组合。',
    evidence:[
      {name:'版本与支持矩阵',look:'明确正式发行、候选PR和文档中的范围，按部署角色核对PP/TP及连接器方向；不从两个实例相同Ready推断任意拓扑可配对。'},
      {name:'覆盖与能力',look:'全体应覆盖的逻辑层必须由正确身份、唯一归属的组件分别确认；对端记录要匹配当前世代、角色和本次所需能力，单个成功回执不足。'},
      {name:'失败原子性与完整输出',look:'用无真实服务的合成状态模拟登记失败、身份变化与一致重试，核对未发布半成品状态；真实授权验收另测正常输出、终止、资源释放和请求级SLO。'},
    ],
    branches:[
      {condition:'覆盖缺失、重复或对端角色/世代不一致',next:'拒绝当前候选配对；保留明确错误与可回退基线，按受支持配置和既有审批修复；不让已有缓存记录绕过独立门禁。'},
      {condition:'所有预期层和互认状态均成立',next:'仍需验证该版本完整数据交接、正常输出、失败退出及后续复用；通过CPU集合合同不能替代真实设备和端到端服务验证。'},
    ],
    links:[
      {stage:'原理',title:'P/D分离：控制消息、数据与接管',href:'/handbooks/pd-handoff/',task:'将传输、状态信号和独立准入拆开；理解接管只在证据齐套后成立。'},
      {stage:'公开案例',title:'vLLM NIXL Push：PP层覆盖与对端缓存生命周期',href:'/radar/vllm-nixl-push-pp-layer-coverage-contract/#report-evidence',task:'读固定正式版本和开放候选范围，明确作者实验与本地CPU反例，拒绝未证实生产支持。'},
      {stage:'动手验证',title:'合成集合：唯一层归属、世代与能力、原子提交',href:'/radar/vllm-nixl-push-pp-layer-coverage-contract/#report-experiments',task:'使用纯教学集合验证全覆盖、缺失、重复、过期身份及失败重试；不要访问任何真实服务。'},
      {stage:'补充反例',title:'SGLang P/D与PP释放共识',href:'/radar/sglang-pd-pp-prefill-transfer-release-consensus/#report-mechanism',task:'对照数据完成与各阶段释放责任，识别只见局部完成为何无法证明整体可用。'},
      {stage:'源码复验',title:'NIXL：请求远端TP与真实peer声明',href:'/radar/vllm-nixl-requested-remote-tp-handshake-contract/#report-mechanism',task:'区分请求缺省1、对端未声明、合法异构与查询不存在rank；新握手保护不是旧peer清理。'},
      {stage:'源码复验',title:'SGLang DSA：Index-K声明与实际搬运分离',href:'/radar/sglang-pd-dsa-index-k-layout-registration-contract/#report-mechanism',task:'切换tv2/tv1及P/D布局，确认缺字段未知；按真实地址与读回验证另一份relayout候选。'},
    ],
    quiz:{context:'纯教学：一份层集合合同需要A、B、C三个唯一逻辑对象；只核对到A、B，并持有一个之前世代的成功回执。',question:'此时能否确认本次交接完整？',choices:[
      {label:'可以，之前已成功且收到新回执。',feedback:'旧世代回执和部分对象不能证明此次全部层身份、能力及完整性。'},
      {label:'可以，只要两端可用并返回HTTP。',feedback:'服务可达不证明计算状态齐套和输出正确。'},
      {label:'不能。先核对完整唯一覆盖、当前世代/能力与实际完成，失败时不发布半成品状态。',feedback:'正确。集合、身份与状态提交是独立的防御性验收条件。'},
    ],correct:2},
    boundary:'公开 #78741 与 #78824 仅为报告及开放候选，#78761能力生命周期仍待验证；CPU教学不执行旧问题复现，不证明任何 H20/昇腾910 或生产环境兼容。',
  },

  {
    id:'rsi-trial-cost',short:'RSI试验太慢',symptom:'一次推理优化试验要等很久，实验集群大部分时间不在有效测量',
    question:'慢在重复装载、重建与测量，还是候选不可靠？怎样提速同时保住独立晋级证据？',
    first:'仅在授权独立实验环境冻结逻辑父基线、模型/权重与拓扑、真实负载形态和正确性判据。记录每个候选从准备、构建、重建到测量和清理的时间；区分有效观测、失败和被拒绝候选，不把试验速率当线上吞吐。',
    evidence:[
      {name:'实验阶段与资源',look:'每轮记录候选准备、真实重建、图准备、测量、失败恢复时间；累计有效观测、活跃实验时间与全部预留卡时，明确外部模型或人工成本是否计入。'},
      {name:'代际与候选安全',look:'核对相同资源身份及候选改动范围；受控复用只用于已验证兼容条件，失败时前向恢复或回到干净基线；预筛选只用于排序/容量安全，不把近似模型当作吞吐裁判。'},
      {name:'独立晋级',look:'用独立新进程/干净环境、固定逻辑父基线、匹配流量、输出质量/完整终态、TTFT/TPOT及goodput复验；同一暖态环境的收益不能作为发布资格。'},
    ],
    branches:[
      {condition:'多数时间消耗于重复初始化，候选自身正确性还不明确',next:'先分摊测量阶段与失败成本，在隔离环境评估有边界的初始化复用；逐项验证版本/设备身份、回退和正负控，暂不触碰生产链路。'},
      {condition:'试验速率提高，但最终独立冷态或正确性/填充负载不通过',next:'只记录试验工程效率，不标记可发布或线上收益。冻结拒绝原因，保留总实验成本与失败样本再选择下一候选。'},
    ],
    links:[
      {stage:'原理',title:'FastRSI：R2/R3重建与R4独立冷态晋级',href:'/radar/fastrsi-generation-rebuild-fresh-certification/#report-mechanism',task:'理解作者仅在独占实验节点的代际重建，区分热迭代、失败恢复和独立上游进程验收。'},
      {stage:'公开案例',title:'FastRSI：作者同负载试验速率、资源与线上指标',href:'/radar/fastrsi-generation-rebuild-fresh-certification/#report-evidence',task:'核对试验速率2.26倍与4小时搜索观察率、最终吞吐不同分母；作者H20规格不等于所有H20。'},
      {stage:'动手验证',title:'FastRSI：CPU算术与合成晋级门禁',href:'/radar/fastrsi-generation-rebuild-fresh-certification/#report-experiments',task:'对照逻辑父基线与物理前一候选、活跃测量与总预留时间、暖态通过与独立验证拒绝。'},
      {stage:'补充反例',title:'RSInfer：独立冷启动准出验证',href:'/radar/rsinfer-cold-rebuild-release-gate/#report-acceptance',task:'避免将快速重建、卸载旧进程或warm结果冒称为新产物可准出。'},
      {stage:'存储复用',title:'WeightVault 与昇腾 L5 独立 owner',href:'/radar/ascend-l5-weightvault-engram-restart-ownership-contract/#report-mechanism',task:'验证真实旧worker退出、完整cache key、独立owner及回退；区分CUDA合并和NPU RFC。'},
    ],
    quiz:{context:'纯教学：候选试验速率翻倍，暖态测得吞吐10%提高，所有候选使用同一实验进程；独立新进程未完成复验，全部预留卡时尚未统计。',question:'此时最适合记录什么成果？',choices:[
      {label:'可直接宣称线上吞吐提升10%并节省一半成本。',feedback:'试验速率、线上吞吐、总预留和有效交付是不同分母，独立证据仍缺失。'},
      {label:'记录实验循环效率与待验证暖态收益，独立冷态/质量/SLO通过前不晋级，补齐总卡时。',feedback:'正确。应允许提速研究，但独立发布判据保持不变。'},
      {label:'让候选复用现有进程判卷，免去独立冷态成本。',feedback:'独立裁判、干净制品及真实冷态是晋级条件，不应为了循环速度降低门槛。'},
    ],correct:1},
    boundary:'FastRSI 是12/28公开预印本，未核实公开可安装实现；作者独占节点、特定H20规格与测试数据不等于用户实际H20或910，CPU教学不执行引擎或生产配置。',
  },

  {
    id:'simulator-calibration',short:'模拟与实测',symptom:'没有空闲 GPU，想用 CPU 模拟筛推理部署候选，但结果与真实卡是否可比？',
    question:'模拟器保留了目标部署的计算意图、负载偏斜与约束，还是只跑通了本地 CPU worker？',
    first:'冻结目标模型/引擎版本、卡型并行拓扑、实际负载形态与目标CLI，将目标意图和本地CPU执行配置分别记录。模拟器只用于发现机制、比较候选与规划实测，不直接决定线上配置。',
    evidence:[
      {name:'可追溯的目标意图',look:'核对原生CLI快照与CPU安全替换后的配置、隐式parallel展开、KV dtype、专家复制和graph优先级；本地worker安全启动不代表目标拓扑真的被模拟。'},
      {name:'负载与模型标定',look:'固定真实请求分布、DP各rank负载、prefill/decode阶段与预测器版本；比较模拟关键状态和实际设备配对测量的分布误差与异常，不能只用全局平均。'},
      {name:'验证和决策',look:'用平衡/偏斜的合成负控先确认输入特征保留，排除无效候选；真实设备再测启动、正确性、完整输出、TTFT/TPOT和goodput，保持人工验收与回退。'},
    ],
    branches:[
      {condition:'CPU模拟启动成功，但目标参数或DP负载特征丢失',next:'修正目标意图/配置映射；该预测仅是演示，停止拿数字比较真实部署。'},
      {condition:'目标意图与负载均匹配，候选模拟结果改善',next:'只能作为待实测排序；独立检验实际卡型、并行、量化和负载分布，不用预测器自动否决真实性能或准出。'},
    ],
    links:[
      {stage:'原理',title:'SGLang CPU Simulator：原生部署意图与DP偏斜',href:'/radar/sglang-simulator-native-intent-dp-calibration/#report-mechanism',task:'区分合入源码、CPU-safe执行、真实scheduler和预测器；核对隐式配置与数据格式。'},
      {stage:'公开案例',title:'Simulator公开作者H20标定：误差与边界',href:'/radar/sglang-simulator-native-intent-dp-calibration/#report-evidence',task:'阅读固定Decode-only配对数据，区分MAPE与均值误差，不外推其他卡型或P/D全链路。'},
      {stage:'动手验证',title:'本地CPU原生意图与平衡/偏斜特征负控',href:'/radar/sglang-simulator-native-intent-dp-calibration/#report-experiments',task:'对照隐式EP、dtype、graph、偏斜特征的实际局部函数/合成案例，不执行真实引擎或未知代码。'},
      {stage:'补充反例',title:'FastRSI：预测排序不是最终独立判卷',href:'/radar/fastrsi-generation-rebuild-fresh-certification/#report-acceptance',task:'以真实独立测量验证候选，分开模拟、暖实验、冷态和正式生产准出。'},
    ],
    quiz:{context:'纯教学：两组请求总数相同，第一组均衡分给各 rank，第二组集中在一个 rank。本地CPU启动成功，预测器只用了全局请求数。',question:'能否据此决定两组在真实设备上的尾时延必然相同？',choices:[
      {label:'不能。保留每rank状态和真实形态，按目标设备标定后才比较，并独立验收生产SLO。',feedback:'正确。聚合相同不等于实际局部等待或关键路径相同。'},
      {label:'可以，CPU没有报错且总数一致。',feedback:'CPU安全执行不是目标设备行为证明；聚合数忽略偏斜。'},
      {label:'可以，直接将模拟延迟用作硬放量门禁。',feedback:'缺少对应真实设备和任务的标定，不能用模拟替代真实验证。'},
    ],correct:0},
    boundary:'#60798 已合入开发主干，不代表正式v1.0.1已支持新增模拟功能；公开4×H20 Decode-only测量和本站局部CPU断言都不是用户 H20/910 或线上服务实测。',
  },


  {
    id:'cache-failure-domain',short:'L3缓存故障域',symptom:'Mooncake Store 某段不可用，仍有大量缓存对象，但连续前缀命中骤降',
    question:'当前读到了多少物理对象？真正可连续恢复多少逻辑页？业务是否完整且满足SLO？',
    first:'先冻结正式版本、模型/缓存身份、每页物理对象布局、各rank及副本的实际落点；用只读收据比较故障域和首缺边界。授权隔离环境才做故障演练，不在生产直接断开segment。',
    evidence:[
      {name:'对象与连续前缀',look:'记录有效物理对象、完整逻辑页、首个缺失页及实际连续加载成功量；MHA的K/V、分片rank、混合池状态均须满足其布局条件。'},
      {name:'放置与故障域',look:'核对实际host/segment身份、可用容量、显式preferred和副本约束。LOCAL_FIRST有条件地优先writer host，并非保证同一segment或自动复制。'},
      {name:'业务回退与终态',look:'按统一请求身份比较命中后实际读取、其他层恢复/重算、首token、完整正确终态和SLO合格吞吐；记录失败和超时，不能只报cache hit。'},
    ],
    branches:[
      {condition:'对象总体存活但首个逻辑页存在缺失',next:'按首缺边界与完整状态判断连续前缀；对缺失数据使用已核实的重新计算或可验证副本，不假装哈希重新选点会恢复数据。'},
      {condition:'LOCAL_FIRST已启用且writer、store同host',next:'核实同host多个segment、分配容量和跨rank布局，不能从同host推断同段或业务恢复达标。候选PR已关闭未合并，不启用其未发布参数。'},
    ],
    links:[
      {stage:'原理',title:'HiCache/Mooncake：物理对象存活与连续前缀',href:'/radar/hicache-mooncake-prefix-placement-failure-domain/#report-mechanism',task:'比较同样存活16/24个对象但连续前缀0或8页，辨别宿主机优先与段级放置。'},
      {stage:'公开案例',title:'B300作者单次失败域试验及已关闭候选',href:'/radar/hicache-mooncake-prefix-placement-failure-domain/#report-evidence',task:'核对0→39.5%为原作者候选一次实验，不是LOCAL_FIRST实测；检查control时延与缺失重复样本。'},
      {stage:'动手验证',title:'固定batch_exists的合成布局反例',href:'/radar/hicache-mooncake-prefix-placement-failure-domain/#report-experiments',task:'比较首缺页、单host多segment、K/V拆分和完整终态负控；不访问真实服务。'},
      {stage:'补充反例',title:'P/D与HiCache恢复共识',href:'/radar/sglang-pd-hicache-restore-consensus/#report-mechanism',task:'从缓存状态延伸至两端恢复证据，区分读取完成与独立业务准入。'},
    ],
    quiz:{context:'教学：12个逻辑页，每页2个必需对象，单副本；故障后16/24对象仍在，但第一页只有K存在、V丢失。',question:'可确认的连续可恢复前缀和业务结论是什么？',choices:[
      {label:'可复用8页，因2/3的对象仍在。',feedback:'物理对象的存活比例不是连续前缀边界；第一页已经不完整。'},
      {label:'连续前缀为0页；另测重算、副本恢复和业务终态，不能从命中率宣布请求失败。',feedback:'正确。对象存活、完整页、连续前缀和业务成功是四个独立证据。'},
      {label:'开启LOCAL_FIRST即可确保不发生此问题。',feedback:'LOCAL_FIRST是有条件的host优先，不保证同segment、复制或无损恢复。'},
    ],correct:1},
    boundary:'Mooncake #6070 和 SGLang #55072 已关闭未合并；正式v0.3.14/v1.0.1源码局部检查及CPU教学不证明真实H20/910、网络或生产故障恢复能力。',
  },


  {
    id:'weight-token-attribution',short:'权重版本归属',symptom:'在线权重更新后流式输出完整，但在途 token 的实际模型版本与 metadata 是否一致不确定',
    question:'每个真正提交的token来自哪个权重世代？返回的span是否仅连续，还是有独立归属证据？',
    first:'只在经授权的独立环境固定制品版本、调度模式和可独立判断真实生成代际的样本；将权重写入、forward、scheduler提交、客户端接收记录分开。不对真实服务执行权重更新试验。',
    evidence:[
      {name:'计算代际和队列',look:'关联目标模型/权重身份、实际完成的forward世代、在途结果、pause/commit与版本切换时间。设备forward结束不保证CPU已提交。'},
      {name:'真实提交与span',look:'核对保留token ID、真实提交长度和半开区间归属，考虑连续版本更新、grammar过滤、零输出和retract；不能按每次launch或候选槽位估算。'},
      {name:'客户端与晋级证据',look:'核对metadata归属与独立界标，同时记录完整流、正确终态、TTFT/TPOT、回退成本和RL消费方版本契约；仅HTTP200及连续span不够。'},
    ],
    branches:[
      {condition:'输出ID一致且span连续，但真实forward代际未对齐',next:'将动态更新标记为未验证；保留现有已知合格方案，隔离复核固定版本与提交归属，不以本报告开放候选直接上线。'},
      {condition:'实际提交的每token归属与metadata一致',next:'仍需目标模型、真实投机/grammar、分布式和当前协议独立验收；检查回退及客户端完整终态，不能从单机CPU证据外推。'},
    ],
    links:[
      {stage:'原理',title:'旧forward、新权重与提交版本收据',href:'/radar/sglang-overlap-weight-version-token-attribution/#report-mechanism',task:'拆解已合并写入排序和未合并候选的pending代际补记，不混淆计算、提交与发送。'},
      {stage:'公开案例',title:'A100、作者CPU与独立4060Ti边界检查',href:'/radar/sglang-overlap-weight-version-token-attribution/#report-evidence',task:'核对8/13→0/13与1248个ID不变，区分受控测试与线上故障率。'},
      {stage:'动手验证',title:'固定源码的版本span局部反例',href:'/radar/sglang-overlap-weight-version-token-attribution/#report-experiments',task:'对比旧版/候选同样连续的区间，连续两次更新、真实保留数量与零提交负控。'},
      {stage:'补充反例',title:'vLLM LoRA代际隔离',href:'/radar/vllm-lora-generation-reload-version-fence/#report-mechanism',task:'区分实际adapter身份、响应字段及版本切换边界，不能拿另一引擎问题推断本案。'},
    ],
    quiz:{context:'教学：旧权重v1已提交4个token，又算出1个还未提交；切v2后旧结果提交，再由v2计算2个token。返回span为v1[0,4)、v2[4,7)，输出ID完全一致。',question:'这份收据是否正确？',choices:[
      {label:'正确，span连续且覆盖全部7个token。',feedback:'连续只证明区间结构；下标4的token实际来自v1。'},
      {label:'不正确，应为v1[0,5)、v2[5,7)，并独立核对真实提交和生成版本。',feedback:'正确。代际归因必须准确，即使全部文本和终态都通过。'},
      {label:'不正确，因此这7个token都应视为v1产生。',feedback:'只修正旧在途结果的实际提交边界，后续真正由v2计算的token仍归v2。'},
    ],correct:1},
    boundary:'#62935仍是Open候选；固定v1.0.1源码只静态检查、局部CPU反例不代表用户H20/910、实际分布式或线上升级结果。没有执行实际权重更新。',
  },


  {
    id:'ascend-decode-writeback',short:'昇腾D写回闭环',symptom:'昇腾P/D传输和HTTP响应正常，但Decode写回报错，或下一轮Prefill复用不到D新增KV',
    question:'是本次P→D交接、D→共享池写回，还是下一轮P实际读回和业务正确性失败？',
    first:'冻结Ascend/vLLM/CANN/连接器精确版本、模型与量化、P/D各自PP/TP及hybrid group布局。只读核对真实请求提交与缓存身份、组/分片覆盖；只在授权隔离环境用自有测试样本复验。',
    evidence:[
      {name:'三段请求证据',look:'分别记录P→D传输完成、本请求完整终态、D新完成block的实际PUT及下一轮P对D独有KV的GET。短请求和total tokens达到LCM不必然触发D写回。'},
      {name:'物理层、组和访问身份',look:'按global physical layer、每层descriptor实际offset、组归属和PP stage对应PUT/probe键及大小；layerwise与whole-block identity必须匹配，非空owner才生成键。'},
      {name:'后续完整性和SLO',look:'清楚区分P自有前缀与D新增部分，确认必要组/rank/state都读回并校验内容、输出质量、正常终态和SLO；仅池中存在某组key不算命中。'},
    ],
    branches:[
      {condition:'P→D成功且HTTP200，但D写回错误或无实际PUT',next:'先检查D实际完成block边界与组层切分，不把传输正常当写回正常；候选未合并，不直接修改生产参数。'},
      {condition:'D已写回成功，但P没有匹配的D独有GET和完整组证据',next:'只记录写回局部通过；保留当前合格的生产方式，不宣称跨请求复用、命中收益或输出正确，补齐两轮隔离对照。'},
    ],
    links:[
      {stage:'原理',title:'昇腾910B混合组D写回：物理层与PP owner',href:'/radar/ascend-decode-writeback-pp-group-ownership/#report-mechanism',task:'核对全局层数不能均匀切每组descriptor；候选按真实层和offset切分。'},
      {stage:'公开案例',title:'作者910B写回成功与后续读回负控',href:'/radar/ascend-decode-writeback-pp-group-ownership/#report-evidence',task:'区分8/8 HTTP200、1167边界成功写回和两轮key/组读回缺失，不误报闭环。'},
      {stage:'动手验证',title:'固定正式与候选CPU切片、PUT/probe一致性',href:'/radar/ascend-decode-writeback-pp-group-ownership/#report-experiments',task:'比较旧全局均匀切片与真实group层偏移的合成反例，检查后续key与必要组负控。'},
      {stage:'补充反例',title:'昇腾共享KV生命周期与输出门禁',href:'/radar/ascend-shared-kv-lifecycle-output-gates/#report-acceptance',task:'将局部读写与完整正确请求终态、真实适配和回退验证分离。'},
    ],
    quiz:{context:'教学：两轮隔离请求中第一轮P→D和D的PUT都成功；第二轮P命中自己已有前缀，缓存池仍能读到D的一个group key，但无D独有GET及其他必要组。',question:'是否可以确认跨请求Decode新增KV复用成功？',choices:[
      {label:'可以，HTTP200且D写回没有错误。',feedback:'PUT只能证明写操作的局部状态，本案没有D独有KV的实际读回。'},
      {label:'不能。须确认匹配key、全部必要组/分片、D独有GET、内容/输出和完整SLO；目前最多写回局部通过。',feedback:'正确。三段证据独立，P自身命中和存在某组key不证明D新增KV复用。'},
      {label:'不能，所以可以直接判定P→D传输也失败。',feedback:'P→D可能已经成功；失败在后续阶段不应倒推前一阶段错误。'},
    ],correct:1},
    boundary:'#29240仍为开放候选，作者手工回植旧rc1的写回结果与本站局部CPU反例不是用户H20/910现网验证，未证明完整KV读回或可正式上线。',
  },


  {
    id:'pd-revision-rollout',short:'P/D滚升配对',symptom:'P/D 分阶段滚动升级时，新旧副本均Ready，如何证明同次请求不会跨revision混配？',
    question:'有完整角色覆盖的revision、请求内同一次决定、目标容量、实际排空和客户端终态是否分别成立？',
    first:'冻结升级前后制品、模型/KV协议与P/D角色版本，使用隔离自有样本记录每请求实际P/D revision和客户端时钟。不能只看Pod Ready、代理HTTP或单角色容量；真实发布依旧使用已有审批和回退。',
    evidence:[
      {name:'完整角色与一次决定',look:'按revision核对所有必需角色的Ready覆盖、同一请求的strict header/decision ID及两端实际制品；并行阶段依赖明确的决策共享机制，不能把跨revision溢出用于在途请求。'},
      {name:'新请求与容量',look:'分开新请求的revision亲和、可选溢出和指定角色实际准入；候选存在不等价任何角色仍有可服务槽位。冷热缓存、负载形状和各带等待需独立观察。'},
      {name:'排空和业务SLO',look:'记录已分配未到达、P完成但D未读取的在途KV、排空状态与完整客户端终态，也统计失败、超时、容量拒绝及真实SLO分母；预留卡时与收益另记。'},
    ],
    branches:[
      {condition:'新revision缺少任一必要角色，或同请求的revision证据不一致',next:'当前配对不可作为合格发布；保留已知可用完整版本，按授权流程核实路由/制品身份，不强制拼接旧P和新D。'},
      {condition:'全部角色Ready且同请求配对成立，但仍有排空延迟、超时或冷缓存',next:'分别验证容量与在途数据完成以及业务终态；同revision并不是全局预约，覆盖通过不等于零中断。'},
    ],
    links:[
      {stage:'原理',title:'CurveBender P/D revision、coverage与一次决定',href:'/radar/llmd-curvebender-pd-revision-rollout-contract/#report-mechanism',task:'拆解完整角色、strict header/decision ID以及新请求是否允许溢出。'},
      {stage:'公开案例',title:'IBM/Red Hat真实GLM5.3滚动发布',href:'/radar/llmd-curvebender-pd-revision-rollout-contract/#report-evidence',task:'核对130min/105k成功响应/0容量拒绝的分母及独立staging drill，不泛化为零失败。'},
      {stage:'动手验证',title:'合成revision覆盖与容量反例',href:'/radar/llmd-curvebender-pd-revision-rollout-contract/#report-experiments',task:'比较缺角色、严格版本决定、新请求溢出和无room控制，不运行真实服务。'},
      {stage:'补充反例',title:'Dynamo P/D滚升路由和容量门',href:'/radar/dynamo-pd-rollout-route-and-capacity-gates/#report-mechanism',task:'对照分阶段路由资格与排空，避免把单个工业实现当所有引擎保证。'},
    ],
    quiz:{context:'教学：新revision B只有P Ready；旧revision A的P/D均Ready；同一请求已在A完成P并持strict A决定，但A的D暂不可用。',question:'此时是否允许把D路由到另一个revision以避免拒绝？',choices:[
      {label:'允许，只要任何D Ready即可。',feedback:'同次请求的模型/KV协议及身份可能不兼容；不能覆盖既有严格决定，且B不具备完整角色。'},
      {label:'不允许擅自切换。应按已有协议明确等待、失败或合格回退，再验证完整终态与SLO。',feedback:'正确。新请求的溢出策略不能用来改变在途P/D已经选定的revision。'},
      {label:'只要代理返回200，就无需核对实际P/D版本。',feedback:'HTTP200不能证明P/D配对、客户端完整流或KV实际可读。'},
    ],correct:1},
    boundary:'公开CurveBender生产一期105k代理成功响应/0容量拒绝无完整attempt/SLO分母；正式llm-d-router v1.1.0固定源码与CPU教学不代表用户H20/910/线上滚动发布通过。',
  },


  {
    id:'certified-admission',short:'过载承诺保护',symptom:'新请求TTFT可以达标、KV仍有空闲，但冷Prefill插入后已有Decode请求尾时延恶化',
    question:'本次准入是否同时满足新请求和所有已经承诺的请求节拍？外溢后能否独立证明完整终态？',
    first:'用同一客户端时钟和请求身份记录真实到达、首token、后续token、排队与终态；在授权隔离环境冻结模型/卡型/负载形态，校准估算误差，不把本地GPU利用率或空闲KV当准入证明。',
    evidence:[
      {name:'剩余预算与已有承诺',look:'核对TTFT截止、当前时刻与拟执行prefill成本；对已生成请求使用首token与已生成数量计算累计节拍，保留预测误差和已承诺尚未执行请求的时间表。'},
      {name:'容量和远端可行性',look:'独立检查context、并发、KV预留和实际批次时长。备池最迟转出考虑预测首token与余量，但P95估计不是硬保证，身份、权限、网络和配额须另验。'},
      {name:'全路径结果和成本',look:'分别记录本地、备池、拒绝、超时和未知结果，以同一全部请求分母计算完整终态及SLO；本地goodput改善不能替代端到端收益。'},
    ],
    branches:[
      {condition:'新请求本身可以按时，KV够，但会错过任何已承诺Decode节拍',next:'不能只通过本请求准出。比较保留计划、延后或受授权且可独立核验的备池路径，明确拒绝与失败分母；不凭教学阈值直接改生产。'},
      {condition:'本地SLO改善，但转出请求的客户端完整结果未知',next:'只报告本地测量；保留远端未知分母和超时，补齐跨路径完整终态、模型质量、成本及SLO证据。'},
    ],
    links:[
      {stage:'原理',title:'Nimbus承诺式准入与累计Decode节拍',href:'/radar/nimbus-certified-commitment-inference-overload/#report-mechanism',task:'拆解新请求TTFT、已承诺计划、KV预留和远端最迟截止，区分累计TPOT与单次ITL。'},
      {stage:'公开案例',title:'48小时公共GLM5.3Flash本地观测及受控回放',href:'/radar/nimbus-certified-commitment-inference-overload/#report-evidence',task:'区分2H200两日前后观测、H100回放和mock群组，核对外溢后的远端未知分母。'},
      {stage:'动手验证',title:'合成新请求按时、既有token延误负控',href:'/radar/nimbus-certified-commitment-inference-overload/#report-experiments',task:'用自有整数时间轴判断两个请求可行性及未知远端的上下界，不运行真实引擎。'},
      {stage:'补充反例',title:'推理请求级SLO与goodput',href:'/radar/inference-request-level-slo-goodput-contract/#report-acceptance',task:'保持完整终态、全部请求分母和成本，使本地指标改善不掩盖其他路径异常。'},
    ],
    quiz:{context:'教学：旧请求的下一个token累计截止100ms，新请求拟在110ms前完成阶段而自己TTFT截止120ms，且KV容量充足；该安排使旧token只能在110ms发出。',question:'这一准入能否判定整体可行？',choices:[
      {label:'可以，新请求TTFT达标且KV未满。',feedback:'旧请求110>100，承诺已经违约；本请求自身通过不代表整体可行。'},
      {label:'不能，需保护旧承诺与新请求的全体可行计划，并独立验证任何备池结果。',feedback:'正确。准入应同时看已有约束和新候选，不能让选择性外溢隐藏失败。'},
      {label:'不能，所以所有冷Prefill一律转外部API。',feedback:'需要按模型、数据权限、实际预算和备池资格判断，不能用教学反例推出一律外溢。'},
    ],correct:1},
    boundary:'Nimbus论文为预印本；公共H200两天为本地前后观察、远端未见结果，PyPI0.4.1 Alpha后续制品静态核查，CPU教学非实际引擎或用户H20/910/生产验证。',
  },


  {
    id:'tiered-kv-shard-read',short:'多层KV读回',symptom:'共享存储让多层KV命中提高，但高并发TTFT改善收窄，跨rank是否真正读齐不清楚',
    question:'逻辑命中、连续页与各分片字节实际读回、队列等待和业务收益分别证明了吗？',
    first:'冻结模型、KV身份、实际分层缓存、并行拓扑和请求分布。只读核对每层命中口径、真实数据加载、worker/slot等待以及从同一客户端时钟记录的完整SLO；不把作者TPU数据外推H20/910。',
    evidence:[
      {name:'分层和连续前缀',look:'分别记录设备/主机/外部层互斥命中份额、连续页首缺边界、各rank必要对象与字节、加载成功及错误。目录TTL或存在记录不能代替读完成。'},
      {name:'实际容量与等待',look:'检查请求分配、batch/slot上限和局部队列等待，比较完全相同流量条件下仅路由与加存储两个对照；不能把命中率改善自动计为吞吐收益。'},
      {name:'一致性和业务收据',look:'单文件原子发布只保护该文件可见性，不保证所有rank同世代齐套或掉电持久性；完成数据校验和完整客户端SLO后再讨论生产方案。'},
    ],
    branches:[
      {condition:'目录显示大部分对象存在，但必要rank、首缺页或字节未读齐',next:'暂不承认连续前缀或跨层恢复成功；用明确起始身份和读取结果处理缺口，区分NotFound与真实读错误，保留正确的重新计算/失败路径。'},
      {condition:'连续读回已核实且命中增加，但高并发排队占主导',next:'分开记录cache、路由和slot容量收益，进行相同负载的真实对照；不从作者TPU或本地CPU否定/肯定用户设备适配。'},
    ],
    links:[
      {stage:'原理',title:'TPU三层KV与连续分片读回',href:'/radar/llmd-tpu-tiered-kv-queue-and-shard-contract/#report-mechanism',task:'区别控制面选择、跨层连续数据与真实复制，核对单文件与全rank边界。'},
      {stage:'公开案例',title:'Google TPU受控并发与三因素对照',href:'/radar/llmd-tpu-tiered-kv-queue-and-shard-contract/#report-evidence',task:'核对c64和c128同组实验、仅路由与增存储份额，读出排队导致收益收窄的反证。'},
      {stage:'动手验证',title:'合成目录命中、真实字节与首缺页',href:'/radar/llmd-tpu-tiered-kv-queue-and-shard-contract/#report-experiments',task:'对比本地CPU合成跨rank完整性、单文件可见和队列占主导的负控，不访问真实设备。'},
      {stage:'补充反例',title:'HiCache/Mooncake缓存对象与连续前缀',href:'/radar/hicache-mooncake-prefix-placement-failure-domain/#report-mechanism',task:'理解同样对象存活份额仍可有不同连续前缀，独立验证回退与终态。'},
    ],
    quiz:{context:'教学：两个rank的四个逻辑页本来都存在。目录仍显示全命中，但rank1在第2页的实际读取返回错误；后面页仍存在。',question:'是否可以直接宣布全部4页可恢复？',choices:[
      {label:'可以，只要目录命中率100%。',feedback:'目录可见并不代表所有必要字节已读回；第2页的rank1失败破坏连续性。'},
      {label:'不能。按实际首缺页与所有必要分片证据判断，处理读错误并独立确认输出终态。',feedback:'正确。必须用实际读取和组完整性证明恢复，不能从目录或单文件推导全部通过。'},
      {label:'不能，所以所有存储缓存都应关闭。',feedback:'一类合成反例不能推出所有设备和负载的技术策略；比较真实容量、读回、回退与完整SLO。'},
    ],correct:1},
    boundary:'Google团队TPU受控数据和12/28后续TPU Sync固定源码不是同一实验版本；本站CPU教学不证明H20/910、真实分片数据完整性或生产收益。',
  },


  {
    id:'pd-host-receive-drain',short:'Host接收与结算',symptom:'P/D发送失败或请求已终止，Decode的host接收池是否仍有未确认写入的页面不能重用？',
    question:'接收目标与布局协商、已知发送rank集合、真实远端停写及资源归还是同一件事吗？',
    first:'固定连接器版本、协议世代、模型KV布局和两端并行能力，建立只读的本次请求/世代/相关rank、接收池与资源释放收据。仅以授权隔离的自有样本做对照，不在生产触发断连或改变接收路径。',
    evidence:[
      {name:'接收目标与资格',look:'区分device接收、host retraction和共享L3；确认协议与布局、deferred release及真实候选支持范围，参数存在不等于后端已实现。'},
      {name:'发送与结算身份',look:'记录已知发送rank集合、实际接收/传输证据、取消与drain世代。ACK数量匹配不代表身份匹配，发送返回或tracker为空不证明物理远端停止。'},
      {name:'资源与业务终态',look:'独立核对未确认写入页面、host容量、恢复等待、端到端完整语义/TTFT/TPOT；无安全停写证据时不重用，不能把本地请求失败/timeout当资源可释。'},
    ],
    branches:[
      {condition:'请求已失败但握手/正确世代的必需rank drain未齐',next:'保持未结算资源隔离与明确错误；提交连接/设备生命周期证据给已有授权处置链路，不凭超时或人工清tracker重用。'},
      {condition:'host路径协商和必要rank结算均已确认',next:'仍需验证真实跨节点写入结束、完整结果与合格吞吐；NIXL的作者H20数据不能外推Mooncake或Ascend，开放候选不能直接晋级。'},
    ],
    links:[
      {stage:'原理',title:'Mooncake Host Receive能力协商与drain',href:'/radar/sglang-mooncake-host-receive-drain-contract/#report-mechanism',task:'区分先行控制逻辑和候选tv2目标布局；理解普通device路径资格仍需证明。'},
      {stage:'公开案例',title:'作者局部测试与不同后端H20反例',href:'/radar/sglang-mooncake-host-receive-drain-contract/#report-evidence',task:'区分初稿145/最新9测试和同机custom engine，不借NIXL loopback证明Mooncake。'},
      {stage:'动手验证',title:'固定候选集合身份与合成host容量',href:'/radar/sglang-mooncake-host-receive-drain-contract/#report-experiments',task:'相同数量但不匹配rank不能放行；缺确认不因等待时间自动释放，不运行真实传输。'},
      {stage:'补充反例',title:'NIXL对端reload与物理停写边界',href:'/radar/sglang-nixl-peer-reload/#report-evidence',task:'区别元数据恢复、deferred ACK状态和实际传输安全；不把另一个后端的机制混成已支持。'},
      {stage:'源码复验',title:'vLLM P2P同poll Disconnect与旧WRITE',href:'/radar/vllm-p2p-disconnect-same-poll-write-fence/#report-mechanism',task:'比较同poll预扫、跨poll迟到、已经提交三种时序；阻止新WRITE不证明旧WRITE停写或目的页能复用。'},
    ],
    quiz:{context:'教学：一份host槽位应等待rank1的有效世代确认，收到rank0的一条同代ACK；本地请求已经终止，已经等待很久。',question:'可以按1/1计数放行并重用这份槽位吗？',choices:[
      {label:'可以，ACK数满足，且请求早已终止。',feedback:'应确认集合为{1}而实际是{0}，数量相同不满足身份；终态也不等于远端写已停止。'},
      {label:'不能。保留隔离，确认实际需要的rank和写入结束后再走资源释放流程。',feedback:'正确。结算需匹配身份和物理安全证据，不能只看时间或计数。'},
      {label:'可以，只要切回device接收路径。',feedback:'新选路不会结束旧的远端写入，不证明旧host页面可重用。'},
    ],correct:1},
    boundary:'#62634固定8f8bde3仍Open，不是正式v1.0.1已支持；本地CPU gate/ACK mock只验证集合条件，未执行Mooncake真实网络、H20/910或生产故障。',
  },

  {
    id:'literal-think-tool-boundary',short:'工具参数被吞',symptom:'工具参数包含字面 <think> 时，正文或参数被错归到 reasoning，流式与完整响应可能不同。',
    question:'模型是否真的生成了错误，还是 reasoning detector 在首个工具边界后误把业务字符串当作控制标记？',
    first:'冻结模型版本、模板、thinking 开关、reasoning/tool parser、接口及同一脱敏的模型原始文本。用自有合成参数做隔离的整段与分块回放，不在生产注入异常。',
    evidence:[
      {name:'原始文本与位置',look:'定位首个工具边界、真正的 think opener 与工具参数内部字面标记的相对顺序；后者不是推理阶段再次开始的证据。'},
      {name:'解析前后分配',look:'同时保留 non-stream 与逐 chunk 的 reasoning、content，按单字符/跨 marker/同 chunk 切分对照；追踪是否原文从工具参数移走，而非仅对比最终文字。'},
      {name:'完整服务语义',look:'继续检查工具 ID、名称、重组参数与 schema，以及适用协议的终态、错误和客户端收到的完整结果。detector 局部通过不等于 API 工具调用成功。'},
    ],
    branches:[
      {condition:'原始工具文本完整，但解析后字面标记或前缀错归或丢失',next:'在固定相同输入、模板与 parser 下对照旧版/候选与分块边界；以真实工具前 opener 作为正控；先归因解析环节，禁止仅凭 HTTP 200 宣称成功。'},
      {condition:'原始生成已错误，或 detector 输出正确而 tool parser/SSE 客户端仍失败',next:'沿相同请求继续查模型、grammar、工具解析与转发，不把 #62371 当作所有工具故障根因；独立问题需独立证据。'},
    ],
    links:[
      {stage:'原理',title:'首个工具边界与字面 Think 标记',href:'/radar/sglang-literal-think-tool-boundary-contract/#report-mechanism',task:'比较真实 opener 与工具内部字面字符串的所有权；关注流式跨 chunk 的有限 lookbehind。'},
      {stage:'公开案例',title:'固定旧版与 main 的 parser 对照',href:'/radar/sglang-literal-think-tool-boundary-contract/#report-evidence',task:'核对四 detector 的旧0/40、新40/40以及真实 opener 4/4 正控；作者数据和本地验证分开。'},
      {stage:'动手验证',title:'流式输出完整性实验',href:'/labs/stream-gate/',task:'在协议终态之外核对重组字段；这里是独立交付检查，不是该修复的真实模型回归。'},
      {stage:'补充反例',title:'DeepSeek Thinking 默认值与 JSON 正文契约',href:'/radar/sglang-deepseek-default-thinking-json-contract/#report-evidence',task:'区分模板/grammar耦合与本例字面 marker 的 parser 所有权问题，不能混作同一根因。'},
    ],
    quiz:{context:'教学回放：原始模型文本里先出现合法工具边界，后出现业务参数字符串 <think>；收到 HTTP 200 与正常流终态，但该字符串被移入 reasoning。',question:'哪一条是当前能成立的判断？',choices:[
      {label:'正常流终态已经证明工具调用成功。',feedback:'终态不是工具参数保真或 schema 正确的证据。'},
      {label:'该字面标记属于工具参数。先定位 detector 字段分配，再单独核对工具解析和完整交付。',feedback:'正确。需要保留工具边界后的业务文本；局部修订仍必须做单独的服务契约验收。'},
      {label:'直接关闭所有模型的 thinking，即可解决。',feedback:'会改变正常推理契约，且无法证明文字、工具 parser 和完整交付均正确。'},
    ],correct:1},
    boundary:'#62371 已合并 main 固定2c06b7e，并非正式v1.0.1；本站40个合成 detector 条件、4个正控不包含完整工具 parser、真实模型、HTTP/网关、H20或910实测。#60569 为独立未解决案例。',
  },

  {
    id:'multi-prompt-pd-child-identity',short:'多Prompt身份错配',symptom:'P/D多prompt输入时，疑似多个子请求读取或发送到同一D目标；出现错答、缺失completion或超时。',
    question:'一次父请求拆成哪些实际子请求；每个子项的P/D全ID、engine与KV块是否一一匹配？',
    first:'冻结版本pin、proxy、connector push/pull、layerwise与接口输入形态。从自有隔离合成样例按父ID、外部子ID、P/D内部ID分别收集元数据与完整输出，不触碰其他用户KV。',
    evidence:[
      {name:'入口能力',look:'区分单prompt、多prompt、chat batch、n>1与多个独立请求；检查实际模型版本是否在P/D请求校验阶段拒绝不支持的形态。'},
      {name:'子请求归属',look:'核对每个子ID的remote_request_id、engine、地址、各组目标块和completion；不能用外层第一项缺省覆盖其他子项，缺identity拒绝。'},
      {name:'终态与结算',look:'分别验证每子的完整有效语义与取消/拒绝/lease/实际资源释放；D拒绝不等于旧P立即回收，具体connector和物理写入必须独立证实。'},
    ],
    branches:[
      {condition:'固定证据显示不同P子ID映射同一不合法D目标',next:'在隔离环境保留冲突收据，检查batch metadata是否按子ID消费；暂停扩大该输入形态，不凭此宣称线上真实泄露。'},
      {condition:'P/D多输入由前置400拒绝，或单项映射已独立',next:'确认接口能力变化、单prompt和非PD/offload控制未受影响；仍分别核对旧P资源结算与完整服务结果，不能混同拒绝和完整支持。'},
    ],
    links:[
      {stage:'原理',title:'多Prompt的父子请求与KV元数据',href:'/radar/ascend-mooncake-multiprompt-kv-child-identity/#report-mechanism',task:'区分外部子ID与P/D内部全ID，跟着两条block映射与独立目标。'},
      {stage:'公开案例',title:'Ascend作者CPU与上游NIXL作者服务证据',href:'/radar/ascend-mooncake-multiprompt-kv-child-identity/#report-evidence',task:'不要把不同后端实验归成同一个已修复真实NPU事故。'},
      {stage:'动手验证',title:'固定AST子请求身份与前置校验',href:'/radar/ascend-mooncake-multiprompt-kv-child-identity/#report-experiments',task:'比对两P元数据、已存在SFA选择器及上游多输入validator的边界。'},
      {stage:'补充反例',title:'P/D两个Ready的配对契约',href:'/radar/sglang-pd-pair-contract-isolation/#report-acceptance',task:'分辨健康实例、元数据配对、真实客户端完整成功，不能相互替代。'},
    ],
    quiz:{context:'教学：P A本地块1/11、P B本地块2/12，两个active子请求却都携带D A目标10/20；P/D均Ready，HTTP尚未结束。',question:'现在应该如何判断？',choices:[
      {label:'两个P均已分配，接收方Ready即可继续。',feedback:'不同本地请求获得资源不证明远端目标独立。'},
      {label:'元数据目标存在冲突，先拒绝扩大这次输入形态并核对逐子身份；仍未证明真实设备串用户。',feedback:'正确。先验证身份并保留边界，独立检查真实transfer、完整结果及资源结算。'},
      {label:'升级上游validator拒绝多prompt，就证明Mooncake V2已完整支持批量。',feedback:'拒绝不支持形态是保护，并非实现逐子push和完整资源收据。'},
    ],correct:1},
    boundary:'#29221固定e7792e8作者CPU与本站AST仅metadata；#65063独立上游main合并的拒绝规则和作者NIXL CPU TCP服务，不证明Ascend现有pin、NPU真实写入或全量批处理兼容。',
  },


  {
    id:'pd-role-switch-drain',short:'P/D角色切换未排空',symptom:'旧P/D角色已空闲，切换中新角色启动异常、传输超时、MR注销或疑似旧任务仍写入。',
    question:'旧role的业务请求、worker、executor任务、连接注册、物理写入是否分别有可靠终态？',
    first:'固定镜像、connector、deferred release、切换事件世代；在隔离环境记录旧role队列与正在执行future，分清管理面成功与真实资源结算。',
    evidence:[
      {name:'业务与控制面',look:'确认路由撤出、请求排空及PD_HELD，准备态不等于切换成功。记录role和版本世代。'},
      {name:'worker与任务',look:'失败layer后其它future可能仍在运行，cancel或loop退出不足以证明排空；记录join结果、MR/socket存续和重建顺序。'},
      {name:'物理停写',look:'实际连接器/设备需要独立完成收据；Python任务返回或默认5秒不能证明所有writer不再访问已分配KV。'},
    ],
    branches:[
      {condition:'切换时尚有worker或未结算的写入',next:'隔离旧role并保留资源，按当前服务授权处置；不自行恢复流量、强制清空MR或重用页。候选显式失败与重启要求不代表物理写已停。'},
      {condition:'worker与future都结束且待结算设备写独立证实完成',next:'再验证注销顺序、新角色Ready、完整业务请求和回退边界；候选合入前不宣称正式版本修复。'},
    ],
    links:[
      {stage:'原理',title:'角色切换与Mooncake资源所有权',href:'/radar/sglang-mooncake-pd-role-switch-executor-drain/#report-mechanism',task:'分清旧loop、executor、MR、socket与真实设备写入。'},
      {stage:'公开案例',title:'作者带GPU buffer的模拟引擎与CPU候选',href:'/radar/sglang-mooncake-pd-role-switch-executor-drain/#report-evidence',task:'不把模拟RDMA故障、CPU copy或Open候选误读成正式设备修复。'},
      {stage:'动手验证',title:'固定AST和8种真实CPU线程池条件',href:'/radar/sglang-mooncake-pd-role-switch-executor-drain/#report-experiments',task:'观察错误先返回和正常完成两种情况下注销、角色重建先后。'},
      {stage:'补充反例',title:'P/D与PP所有Prefill rank结算',href:'/radar/sglang-pd-pp-prefill-transfer-release-consensus/#report-acceptance',task:'区分Python worker drain与接收目标页面的实际释放。'},
      {stage:'源码复验',title:'NIXL热切换：DList与资源清理门',href:'/radar/sglang-nixl-pd-role-switch-resource-teardown-fence/#report-mechanism',task:'确认先停旧worker与未结算写，再释放DList、peer与注册；局部重试不等于scheduler回滚。'},
    ],
    quiz:{context:'教学：旧role业务请求清空；某层future失败返回，另一个64-byte合成write仍执行，旧worker循环退出；切换即返回成功。',question:'此时正确的资源判断是什么？',choices:[
      {label:'业务为空且loop已退出，可以直接复用旧KV。',feedback:'仍运行的executor任务可能访问旧注册；loop退出不是写入完成证据。'},
      {label:'必须等可证明结束或失败隔离，独立确认物理停写，候选不应重建新role。',feedback:'正确。worker、future和设备完成属于不同层次。'},
      {label:'只需要把join改成5秒，就能保证所有后端安全。',feedback:'超时不是物理完成收据；不同后端、rank与故障还需独立证据。'},
    ],correct:1},
    boundary:'#62959及#63317仍Open（NIXL为draft），两者的作者CPU及本站局部AST线程实验均非真实GPU/RDMA/生产实测。局部join阈值缩短仅用于注入超时；scheduler失败需要重启。NIXL候选启动配置排除PP>1、EP、MoE all-to-all、DCP>1与投机解码等，不能直接套用TP8+PP2生产路径。'
  },

  {
    id:'weight-update-integrity',short:'权重同步完整性',symptom:'权重同步返回成功，模型却输出异常或训练—推理概率对不上',
    question:'是参数覆盖、rank/worker身份、基线代际、固定序列概率，还是实际上使用了不同上下文？',
    first:'只在独立测试环境固定对应引擎、checkpoint、量化、拓扑与更新后端。先确认所有目标rank、每个worker实例和预期参数清单；同步成功或相同版本号不等于写入完整；量化后处理可能重绑storage，需比较copy目的与活跃scale地址及字节。线上环境只读核对已有证据，不执行清零或故障注入。',
    evidence:[
      {name:'初次安装与覆盖',look:'逐endpoint核对DP/PP/PCP/TP、worker identity、预期参数manifest和前后digest；初次清零后漏写全零张量仍可相同，必须独立补充覆盖证明。'},
      {name:'增量状态与恢复',look:'核对当前seed、旧actor与接收version、传输是否部分开始、远端是否真正结束；候选不确定时保留暂停并按受控full seed重新验收。vime固定tag的sparse路径要求推理PP=1/PCP=1。'},
      {name:'固定序列与业务输出',look:'固定prompt/decode token IDs、逐token logprob及截断/clamp状态，分别核对完整trace、自然生成业务输出、同版本SLO和服务恢复。相同短文本或HTTP200不证明一致。'},
    ],
    branches:[
      {condition:'digest相同但写入覆盖、worker身份、接收代际或远端终态缺失',next:'标记未验证；不要继续假定基线可用。保留证据并依既有流程使用受控测试资源复核完整seed、实际worker和失败恢复。'},
      {condition:'独立安装覆盖、参数值、版本与固定trace均通过',next:'继续验证目标硬件、量化、流量、完整自然生成终态、灰度及回退。RL rollout固定trace通过不等于生产API业务成功。'},
    ],
    links:[
      {stage:'原理',title:'vime 初次 Weight Checker 与增量恢复',href:'/radar/vime-v040-weight-sync-checker-trace-replay-contract/#report-mechanism',task:'区分初次hash检查、全零遗漏、rank覆盖与后续delta seed的证据。'},
      {stage:'公开案例',title:'昇腾MXFP4：权重写对但scale仍旧',href:'/radar/ascend-mxfp4-scale-direct-reload-storage/#report-mechanism',task:'连续两次更新，核对缓存计划与活跃scale的storage/offset/有效字节，做奇偶组与冷态对照；传输成功不能证明活跃参数正确。'},
      {stage:'动手验证',title:'vime 8场景交互与30条CPU局部验证',href:'/radar/vime-v040-weight-sync-checker-trace-replay-contract/#report-experiments',task:'对照全零与非零漏写、同version的新worker、PP2及短trace，核对建议的独立验收门。'},
      {stage:'补充反例',title:'CUDA/NIXL：管理返回不等于资源结束',href:'/radar/async-resource-retirement-cuda-vmm-nixl-contract/#report-mechanism',task:'若异步更新报错，区分本地执行、传输终态及待隔离旧资源，不直接重用。'},
      {stage:'故障反例',title:'vLLM：Trainer 已失败，RPC 仍阻塞',href:'/radar/vllm-weight-transfer-rendezvous-error-cleanup-boundary/#report-mechanism',task:'切换线程池退出方式与失败来源，区分异常传播、RPC退场、资源清理和服务恢复。'},
    ],
    quiz:{context:'教学：首次同步后同一endpoint所有rank均有digest，零张量X未写入，因为reset后本来全零，前后hash一致；另一个worker身份发生变化，仍报告同一version。',question:'此刻能否继续按旧基线进行增量同步？',choices:[
      {label:'能，所有hash一样、version也一样。',feedback:'最终值相同不证明覆盖；同version不能代替worker实例身份。'},
      {label:'不能确认；补齐独立写入覆盖和worker身份，取得完整基线再验收。',feedback:'正确。字节、覆盖及代际是三份相互补充的证据；真实服务须另外验收。'},
      {label:'直接比较一条生成文本，相同即可。',feedback:'短文本相同不排除参数遗漏、概率差异或不同版本混用。'},
    ],correct:1},
    boundary:'vime v0.4.0固定tag及公开RL实验、本站30条CPU局部复验均不证明用户实际H20/910、TP8/PP2、量化或生产服务可直接采用该路径；不在真实服务上清零权重或触发故障。'
  },

  {
    id:'input-semantic-integrity',short:'最后一问消失',symptom:'完整输出、HTTP 200，模型却像没有看到最后一条用户消息',
    question:'实际送进模型的输入是否仍包含最新问题，而非仅有正确终态或截断字段回显？',
    first:'在授权隔离环境用人工合成的多轮历史H1…H4、最新用户标记U1/U2、固定模板与tokenizer核验原始输入和最终实际输入。不要收集生产用户明文；留脱敏角色、位置与摘要标识。',
    evidence:[
      {name:'API 与输入契约',look:'记录endpoint、truncation的省略/null/disabled/auto、全局长度flag、模板和role边界；不同协议的截断语义不能互相代替。'},
      {name:'实际模型输入',look:'从渲染模板、分词后到引擎接收，检查最新用户标记、历史删除方向与输入长度。合成超限负控验证拒绝或按协议删除，而不是只看回显和token计数。'},
      {name:'输出预算与终态',look:'输入成功准入后独立记录输出预算调整、首有效输出、业务字段、终止原因及完整响应；流式错误、非流式HTTP状态分别核验。'},
    ],
    branches:[
      {condition:'最新用户标记在推理输入中被静默删除，或协议要求拒绝却继续执行',next:'先定位请求适配、服务全局截断与tokenizer边界；保留匹配负控，不把它归结为模型幻觉或直接扩大上下文。'},
      {condition:'输入完整，合法预算独立缩短，但输出仍错误或未完成',next:'区分长度终止、模板/解析、模型效果或真实流式错误；使用同输入的直连与网关比较、任务判定及终止协议。'},
    ],
    links:[
      {stage:'原理',title:'请求级 SLO 与完整成功',href:'/radar/inference-request-level-slo-goodput-contract/#report-mechanism',task:'定义业务成功的输入契约、首有效输出与完整终态，不能只看传输成功。'},
      {stage:'公开案例',title:'SGLang Responses 截断与最新用户消息',href:'/radar/sglang-responses-truncation-request-input-output-contract/#report-mechanism',task:'检查旧全局 head-slice 与 candidate disabled/auto 行为，识别公开 PR 边界。'},
      {stage:'动手验证',title:'同一多轮对话的截断反例',href:'/radar/sglang-responses-truncation-request-input-output-contract/#report-experiments',task:'逐个切换4种truncation、全局flag、输入长度与输出预算，验证最新U1/U2是否真的进模型。'},
      {stage:'补充反例',title:'dLLM 超时 503 为什么曾变 HTTP200 空答',href:'/radar/sglang-dllm-running-timeout-reason-fdfo-release-contract/#report-evidence',task:'比较作者非流式旧/新结果与CPU资源回归，区分输入语义、终态传播和资源清理。'},
    ],
    quiz:{context:'教学：客户端最新问题 U1/U2 位于长历史 H1…H4 后。Responses 请求明确 disabled；实际引擎只收到 H1…H4，服务生成完整文本且返回HTTP200。',question:'现在最先应该判定什么？',choices:[
      {label:'生成已完成，可以认为模型只是理解能力差。',feedback:'实际计算缺失最新问题；输出正常不能证明输入契约满足。'},
      {label:'确认输入完整性违约，定位截断与模板；输出预算和任务效果独立验证。',feedback:'正确。先证明模型实际收到请求的关键语义，再判断模型效果及输出。'},
      {label:'直接打开更大的上下文上限，不再检查实际输入。',feedback:'增加上下文可能暂时绕过反例，但无法证明超限行为符合协议，亦可能引入容量风险。'},
    ],correct:1},
    boundary:'固定公开 SGLang #63152 / #63168 仍需正式版本与实际模型/网关复验；本站只执行局部CPU源码及教学例，不证明用户的线上模型或路由存在此故障。',
  },
  {
    id:'kv-pending-pin-pressure',short:'缓存不可驱逐',symptom:'CPU KV 缓存有很多 resident，但可驱逐容量下降，等待中的 promotion 长时间不完成',
    question:'真实数据在途，还是已失效 key 被误当成 pending，间接锁住其他可读对象？',
    first:'只读对齐同一 CPU primary、缓存 key/版本、不同 tier、promotion job 与等待计划。记录每个对象的真实可读性、失效标记、在途操作、pin 持有人与 step live 状态。总缓存量、命中率和 GPU 空闲都不能替代可分配证据。',
    evidence:[
      {name:'有效性与发现',look:'区分 primary HIT/MISS/HIT_PENDING、invalidated 与 inflight；secondary 发现不等于已读到或可成功 promotion。比较 discovery/commit/claim 三个入口的每key分类。'},
      {name:'计划与可驱逐容量',look:'记录 mixed plan 中未到达K、resident R的引用或pin、live_plan_req_ids、schedule-end前后可驱逐与真实可分配容量；其他有效 pending 排除后才能判断长期保pin。'},
      {name:'物理传输与业务',look:'保留传输完成、失效世代、晚写丢弃及实际释放证据；配对冷重算验证正确输出，测相同负载完整成功、TTFT/TPOT，不将 pending数量当服务收益。'},
    ],
    branches:[
      {condition:'K 已失效且不可能命中，却被 batched lookup 误标给未调度 plan',next:'比较 cache discovery 与 commit/claim 的 invalidation guard；用正反例核对该计划能否解除 R 的 pin，保留实际数据面释放栅栏。'},
      {condition:'K 仍有效且真实 promotion 等待，或其他 live/有效 pending 继续持有 R',next:'不能一律解除保护；核对传输/分配/队列预算和活跃计划，确认真实读回后再衡量容量及延迟。'},
    ],
    links:[
      {stage:'原理',title:'多层 KV：逻辑命中与真实分片读回',href:'/radar/llmd-tpu-tiered-kv-queue-and-shard-contract/#report-mechanism',task:'将目录命中、tier选择、实际读回、排队和业务表现分别列证据。'},
      {stage:'公开案例',title:'vLLM CPU KV 失效 pending 与 mixed plan pin',href:'/radar/vllm-tiered-kv-invalidated-pending-mixed-plan-pin/#report-evidence',task:'核对作者旧版新commit/recommit和未调度计划的CPU回归，识别三行候选的范围。'},
      {stage:'动手验证',title:'改变 invalidated / inflight / secondary / held',href:'/radar/vllm-tiered-kv-invalidated-pending-mixed-plan-pin/#report-experiments',task:'分别操作有效在途、失效在途和secondary MISS；观察 commit 与 claim 为何不同。'},
      {stage:'补充反例',title:'Mooncake TCP 超时与旧 buffer 晚写',href:'/radar/mooncake-classic-tcp-store-timeout-buffer-drain/#report-mechanism',task:'对照逻辑失效与物理传输终态，不因标记失败就立即复用尚有在途写入的内存。'},
    ],
    quiz:{context:'教学：CPU primary 的 R 可读，K 已 invalidated 且有 inflight promotion。某非 live mixed plan 仅等待 K，却仍 pin R；K 的旧传输尚未结束，没有证据表明 R 还有其他 owner。',question:'此时哪一项最合理？',choices:[
      {label:'K在途，所以一定会变为可读；R继续无限保pin。',feedback:'invalidated 可能让这次在途写无法成为有效命中，需修正等待语义。'},
      {label:'K已失效，可以立即复用 K 的物理内存并释放所有pin。',feedback:'逻辑不可读与物理传输结束不同；只能在条件满足时解除该计划对R的pin，不能提前回收K。'},
      {label:'检查失效guard与非live计划，证明R解除可驱逐限制；K仍等待真实传输结算。',feedback:'正确。分类、计划持有与物理转移三项证据独立，其他有效owner也必须保留。'},
    ],correct:2},
    boundary:'公开 vLLM #78980 的测试为CPU tiering；Mooncake TCP是不同实现和传输链路。本站局部源代码复验不代表H20/910或用户实际共享KV架构已复现、可直接改配置。',
  },

  {
    id:'pd-cancellation-health-stall',short:'断连风暴与探针卡顿',symptom:'P/D 压测集中取消后 Decode 的 /health 卡顿，liveness 先于业务恢复重启实例',
    question:'是 APIServer 输出洪峰饿死 event loop、未派发 P 的 D 接收等待，还是实质 engine 故障？',
    first:'冻结一次隔离的取消压测，按同一时间轴记录请求终态、APIServer CPU/事件处理、EngineCore与device进展、P dispatch与D receive所有权、/health及探针动作。不能从 /health 无响应推断 GPU/NPU 已挂，也不能因进程尚在就宣布服务健康。',
    evidence:[
      {name:'业务与探针',look:'同一实例并发断连时间、完整请求终态、HTTP/SSE 与 heartbeat、readiness移出及恢复、liveness触发与SIGTERM；探针恢复不等于终止流程撤销。'},
      {name:'控制与数据责任',look:'父/子request attempt、proxy是否安装dispatch task、等待/迟到callback、410+marker、实际D connector版本、混合错误与 D receive终态；两端都更新才有新版确认。'},
      {name:'真正的执行和压力',look:'APIServer事件循环CPU/采样栈/统计输出频率、EngineCore设备进展、所有rank/allocator/ACK、真实业务恢复。区分控制面输出洪峰和数据plane阻塞。'},
    ],
    branches:[
      {condition:'P明确从未dispatch且新proxy和新D识别精确marker，D仍等不存在的DONE',next:'核查未派发取消路径与既有 failed-receive；用未知ID、普通410、已派发或错误歧义负控保证不提前重用旧buffer。'},
      {condition:'APIServer高CPU输出洪峰或真实engine未推进，缺少取消链关系',next:'分别排查 event-loop饥饿、同步统计/反序列化、引擎进度与探针状态；不能把取消候选当作所有liveness事故的修复，真实故障恢复需单测。'},
    ],
    links:[
      {stage:'原理',title:'P/D 交接：数据与控制面分开',href:'/labs/harnessworld/pd-mooncake/',task:'区分请求身份、KV传输、控制消息完成与Decode可接管，不用HTTP代替RDMA终态。'},
      {stage:'公开案例',title:'A3 断连风暴探针故障与未派发取消候选',href:'/radar/ascend-mooncake-pd-undispatched-cancellation-marker-contract/#report-evidence',task:'阅读真实A3 issue的event-loop分析和probe规避，不将#29474虚拟stats-only计数当生产修复。'},
      {stage:'动手验证',title:'Proxy/D 双版本与410 marker负控',href:'/radar/ascend-mooncake-pd-undispatched-cancellation-marker-contract/#report-experiments',task:'切换两端版本、未派发/已派发、tombstone淘汰、错误头与不确定性归并，检查提前结束资格。'},
      {stage:'补充反例',title:'Mooncake TCP timeout 与迟到写入',href:'/radar/mooncake-classic-tcp-store-timeout-buffer-drain/#report-mechanism',task:'时序里逻辑取消并不等于旧传输完成，资源回收须独立证明。'},
    ],
    quiz:{context:'教学：大量客户端断连后，/health 无响应，APIServer CPU忙，EngineCore仍有统计输出。一个迟到 callback 仅返回404，没有可靠未派发证明。',question:'哪项判断最稳妥？',choices:[
      {label:'404表示P绝未写入，立即释放D全部接收buffer。',feedback:'未知ID或已派发后的迟到同样会404，不能排除旧写。'},
      {label:'先分开定位APIServer事件循环与引擎进展，继续核对P/D所有权和真实恢复。',feedback:'正确。探针、引擎、取消责任和资源终态是不同证据。'},
      {label:'进程仍存在，所以永久禁用所有liveness检查。',feedback:'不能从单次自愈推导所有真正故障；需分别验收业务readiness与需要恢复的真实liveness。'},
    ],correct:1},
    boundary:'公开 issue #29363 的现场probe规避与 #29474 OPEN 局部取消候选是不同证据；本站48项局部AST/asyncio不证明真实A3/910或生产健康恢复，不能直接变更探针/超时策略。',
  },
  {
    id:'post-verify-graph-fallback',short:'投机图静默降级',symptom:'投机解码仍开启，旧请求形态稳定，但新 batch shape 变慢或 host开销上升',
    question:'post-verify graph 是否由 reserve 溢出导致新 key admission 降级，而非模型所有CUDA graph关闭？',
    first:'固定同版本SGLang、模型、draft配置、采样mix、TP rank和请求到达形态。查清实际post-verify graph开关、key构成、capture/warm-up/replay/eager分类和每rank pool allocator记录，不能仅凭batch size或总体GPU利用率归因。',
    evidence:[
      {name:'图键与负载形态',look:'记录batch size、sampling mode、draft shape、logits buffer和已捕获key；区分新key、已有key、warmup与真实eager，虚假命中或仅一次输出不算稳定收益。'},
      {name:'reserve与TP一致性',look:'对齐每rank capture前后 large_pool reserved、local growth、CPU TP MAX、bound变化与已有key数；只有本地增长rank触发warning，其他rank也可能降到64。'},
      {name:'性能与质量',look:'真实设备、相同负载、匹配冷暖，比较实际replay/eager数量、acceptance length、TTFT/TPOT、完整输出、goodput及实际峰值显存；候选只改日志不改机制。'},
    ],
    branches:[
      {condition:'发生 reserve overflow，所有rank的bound由256降到64，未知key回退eager',next:'核对错误发生的shape和新/旧key，记录已缓存数量并验证真实SLO；不要把64当作 GPU batch上限或旧图全部失效。'},
      {condition:'没有growth或仅首次warmup、已有key正常replay',next:'保留候选替代假设，包括dispatch/queue、采样/校验时间和kernel；同负载只改变一项条件测试，不因graph告警直接改draft参数。'},
    ],
    links:[
      {stage:'原理',title:'投机解码与请求生成',href:'/labs/harnessworld/four-optimizations/',task:'区分draft proposal、target verify、acceptance和生成链路，不以draft步数等同服务吞吐。'},
      {stage:'公开案例',title:'EAGLE graph pool reserve 与提前降级',href:'/radar/sglang-eagle-post-verify-graph-reserve-fallback-evidence/#report-evidence',task:'核对已合并#51057的microbench与#63187仅增加的warning，明确不同实验。'},
      {stage:'动手验证',title:'graph key bound与local/peer增长',href:'/radar/sglang-eagle-post-verify-graph-reserve-fallback-evidence/#report-experiments',task:'操控reserve、peer增长、已缓存197/新key，观察所有rank一致降级和旧key保留。'},
      {stage:'补充反例',title:'自适应EAGLE：不可达的 graph capture',href:'/radar/sglang-adaptive-eagle-reachable-graph-capture/#report-mechanism',task:'区分哪些shape根本不会运行与哪些运行时未进入capture，验证资源预算。'},
    ],
    quiz:{context:'教学：一个TP rank capture扩张，另一个没有本地warning；所有rank bound由256降到64，已有197个keys。新的key被拒绝，但此前的一条请求仍正常。',question:'哪个解释最准确？',choices:[
      {label:'所有CUDA graph都关闭了，batch只能到64。',feedback:'这里仅限制post-verify新key准入，非模型全部图也非batch上限。'},
      {label:'哪个rank没warning就没降级，可独立继续增加key。',feedback:'MAX投票要求TP组一致，局部warning不是各rank决策。'},
      {label:'已有key不被删除；未知key拒绝，所有rank一致，真实服务收益尚需匹配对照。',feedback:'正确。已有197与新上限64可以同时存在，日志只帮助定位。'},
    ],correct:2},
    boundary:'#51057已合并、#63187 OPEN；公开GB300/VR200和本站模拟控制流不是用户实际H20/910设备、正式镜像或真实ITL/TPOT收益。',
  },

  {
    id:'wide-ep-hot-rank',short:'EP扩宽变慢',symptom:'MoE 扩宽 Expert Parallel 后吞吐停滞或尾延迟升高',
    question:'是 expert 热rank、每rank工作不足，还是通信/显存压力在延长同步step？',
    first:'先固定模型、量化、引擎、EP拓扑、精确SLO和请求到达，标明跨节点和本地边。对同一层真实数据按rank采集时间，不直接从平均GPU利用率或平均网络带宽给根因。',
    evidence:[
      {name:'专家分配与局部执行',look:'同step每专家/每rank routed tokens、局部GEMM时间、最慢rank；gamma=max/mean只能代理token倾斜，不等于真实计算时长。'},
      {name:'通信关键路径',look:'dispatch/combine逐层本地/跨节点字节、collective延迟分布、进程与CPU proxy进度、DBO填充/排空；分开传输完成与rank等待。'},
      {name:'服务与容量',look:'实际额外专家副本、通信buffer和KV峰值余量；同负载完整输出、TTFT/TPOT尾部、goodput及错误/恢复。'},
    ],
    branches:[
      {condition:'热rank与局部expert时间同向、持续存在',next:'优先核对预计负载与合法复制拓扑，隔离比较EPLB；突发变化才评研究型LPLB。记录求解开销和显存，拒绝仅gamma下降即放量。'},
      {condition:'rank计算均衡但collective尾部长，或每rank slice/容量已不足',next:'检查跨节点关键路径、抖动和DBO是否有计算覆盖；先验证真实通信与资源契约，不因网络名字或专家直方图盲调。'},
    ],
    links:[
      {stage:'原理',title:'GPU并行选型',href:'/labs/parallel/',task:'弄清模型状态切分和实际同步域，避免将全局卡数当作单rank计算量。'},
      {stage:'公开案例',title:'Wide-EP：作者UCCL EFA对照及负载均衡边界',href:'/radar/wide-ep-hot-rank-topology-balance-gate/#report-evidence',task:'对照H200 EFA工作负载和TPOT/P99 TTFT相反的结果；不能从特定fabric推广到本地。'},
      {stage:'动手验证',title:'四rank受限复制流与显存门',href:'/radar/wide-ep-hot-rank-topology-balance-gate/#report-mechanism',task:'改变热点方向、合法边容量、每token成本、solver开销与headroom，找出拒绝分配的条件。'},
      {stage:'补充反例',title:'DEP Equal-Time Prefill 同步等待',href:'/radar/impala-equal-time-prefill-dep-wave-gate/#report-evidence',task:'即使P90 TTFT改善，P50可能恶化；不要把局部或总吞吐单项直接当服务验收。'},
    ],
    quiz:{context:'教学：调整冗余后gamma从1.8到1.2，但目标rank单位成本更高，教学关键路径720→1000us，显存也触底。',question:'该如何判定该候选？',choices:[
      {label:'gamma下降，专家不倾斜，应扩大EP。',feedback:'token均衡不证明真实时间或显存安全；关键路径与资源反例已失败。'},
      {label:'不能晋级；保持基线并测局部时间和真实资源，再比完整SLO。',feedback:'正确。资源和真实关键路径是独立的门。'},
      {label:'改成一定更快的网络后端即可。',feedback:'当前证据显示局部计算和容量问题，不能从名称推断传输是根因。'},
    ],correct:1},
    boundary:'公开H200/EFA作者结果和四rank独立CPU公式不是本地H20/910或真实生产配置，不自动修改EP、通信backend或专家副本。',
  },
  {
    id:'draft-parent-history',short:'草稿接受率',symptom:'投机树候选很多，但 accepted length 不稳定或修复后服务没有更快',
    question:'实际算法、tree shape、父分支历史以及新增draft开销是否与目标负载匹配？',
    first:'固定spec算法、steps/top-k/draft tokens、真实draft与target后端和模型版本、请求到达与采样；先定义accepted length是否含target bonus，再看真实生成质量及完整服务指标。',
    evidence:[
      {name:'候选树与归属',look:'每请求parent、row、prefix、之前所有draft读索引与当前写slot，区分top-k1及至少3步形态；用自有合成swap/fanout与多请求检验。'},
      {name:'实际执行路径',look:'匹配候选所支持的Triton、FlashInfer或其它backend，eager/graph、window/page、初始和最后selection；目标verify及输出终态独立核实。'},
      {name:'可兑现收益',look:'同真实模型对、负载/并发、输出长度、采样；accepted length、每轮draft/verify wall、端到端尾时延与合格goodput和资源。'},
    ],
    branches:[
      {condition:'top-k>1、有多步父重排，读索引仍旧row历史',next:'先验证全部历史、每请求偏移与写slot不变；只改最后一层或扩展未经确认backend不够。目标输出还需独立校验。'},
      {condition:'top-k1或真实acceptance小幅改变，新增开销抵消',next:'不将该树缺陷当普遍根因，按实际数据选择是否继续探索；核对其它graph/采样、负载及校验瓶颈，保留对照和回退。'},
    ],
    links:[
      {stage:'原理',title:'投机验证预算交互',href:'/labs/spec-verify-budget/',task:'区分accepted length、验证轮次与真实时间，明确其取舍。'},
      {stage:'公开案例',title:'SGLang draft父历史：真实4B收益近零',href:'/radar/sglang-spec-draft-parent-kv-history-index-gate/#report-evidence',task:'对比T4 toy明显变化与A10真实Qwen3-4B试验，区分开放Triton候选和额外FlashInfer修改。'},
      {stage:'动手验证',title:'row父历史及成本阈值',href:'/radar/sglang-spec-draft-parent-kv-history-index-gate/#report-mechanism',task:'切换top-k、swap/fanout、窗口、历史深度，检查旧读索引与真实parent；用教学额外开销测试收支。'},
      {stage:'补充反例',title:'GPU graph新key准入与EAGER回退',href:'/radar/sglang-eagle-post-verify-graph-reserve-fallback-evidence/#report-mechanism',task:'区分树历史正确性与实际图回放/开销；两条路径不能混为一项修复。'},
    ],
    quiz:{context:'教学：同一模型对的每轮输出由2.971→2.974，基线5ms，额外10us；模型输出仍合法。',question:'仅凭接受长度能否认定服务吞吐改善？',choices:[
      {label:'可以，accepted length提高就应上线。',feedback:'相同轮数定义下额外时间预算约5.05us，教学10us会抵消改善。'},
      {label:'不可以，须比真实硬件的完整轮次与请求级SLO；top-k1另排。',feedback:'正确。输出与可兑现净收益分开验收。'},
      {label:'接受长度几乎不变，所以历史错误不存在。',feedback:'真实4B试验曾有大量row换父，但收益小；机制正确性与性能是两道门。'},
    ],correct:1},
    boundary:'作者T4 toy、Laptop索引、A10真实FlashInfer额外试验均不同；本站数组及5ms教学不证明实际H20/910或SGLang已合并修复。',
  },

  {
    id:'graph-buffer-lifetime',short:'Graph回放非法址',symptom:'CUDA Graph 小 batch 能回放，但大 eager 请求后出现非法地址或输出异常',
    question:'被捕获的 GPU 地址是否仍由存活的缓冲区持有，还是被 eager 扩容撤销？',
    first:'固定真实镜像、CUDA/PyTorch、DP/TP布局及两个 FP8 gather 开关，核对执行路径、捕获shape、较大eager shape和出错时序。不要把任意 CUDA 700 归因于该问题。',
    evidence:[
      {name:'地址和所有权',look:'捕获的payload/scale指针标记、buffer的所属池、容量变化和graph生命周期；分清cache字典引用、物理显存和冻结虚拟地址。'},
      {name:'独立对照',look:'隔离环境中先小shape capture、再大eager、再多次原图replay；固定shape无增长作为负控。核对输出值、所有rank及同步错误位置。'},
      {name:'资源与交付',look:'真实显存 allocated/reserved、KV token 容量、多捕获shape、共享pool及服务完整输出、TTFT/TPOT/goodput；验证正式制品与回退。'},
    ],
    branches:[
      {condition:'只在实际FP8 gather与eager增长后回放失败，旧地址失效或内容错',next:'核对候选capture不读写全局cache、eager复用仍正常；独立GPU重现和对照先于发布，不直接修改线上开关。'},
      {condition:'无eager增长也失败，或从未进入FP8 gather路径',next:'另排graph输入生命周期、shape、kernel索引、通信与故障rank；不使用错误码单独确认根因。'},
    ],
    links:[
      {stage:'原理',title:'GPU 机制与 CUDA 调度',href:'/labs/harnessworld/gpu-mechanisms/',task:'区分GPU地址、kernel执行与通信，厘清重放与普通执行。'},
      {stage:'公开案例',title:'DP FP8 gather：小捕获、大 eager、旧地址',href:'/radar/sglang-dp-gather-fp8-graph-buffer-lifetime/#report-evidence',task:'对比实际候选作者回放与mock CPU测试，明确开放PR和正式制品区别。'},
      {stage:'动手验证',title:'双轨 graph 地址生命周期动画',href:'/radar/sglang-dp-gather-fp8-graph-buffer-lifetime/#report-mechanism',task:'逐步查看旧cache地址A与隔离graph G在eager扩容后的归属，独立核对输出。'},
      {stage:'补充反例',title:'CUDA Graph 与 NIXL 资源退场',href:'/radar/async-resource-retirement-cuda-vmm-nixl-contract/#report-mechanism',task:'分辨图地址有效期与异步传输、内存映射的退场确认，避免把控制面完成当数据面结束。'},
    ],
    quiz:{context:'教学：固定512行的图回放一直成功，eager增长32768行之后CUDA700消失于候选，但未检查图输出或显存。',question:'可以晋级吗？',choices:[
      {label:'可以，因为 CUDA700 不再出现。',feedback:'错误消失不代表没有静默污染，也没有资源与真实服务证据。'},
      {label:'不能，必须增长后反复回放并核对输出与独立资源预算。',feedback:'正确。固定形状负控、图地址归属、完整输出及资源是分别验收的。'},
      {label:'可以直接扩大 graph 捕获范围，避免调用 eager。',feedback:'扩大捕获的容量与负载代价未知，且未经证明能消除根因。'},
    ],correct:1},
    boundary:'公开开放候选与CPU地址教学不等于真实H20/910验证；不自动修改线上配置，不把其它CUDA700归因于本问题。',
  },
  {
    id:'ragged-cp-address',short:'CP尾部错址',symptom:'长上下文多机CP及MTP下偶发CUDA错误、输出异常或稀有尾部形状失败',
    question:'CP全局请求序列位置、source-rank本地行与收集后行号是否使用同一地址域？',
    first:'固定实际CP分片策略、rank数、MTP、每rank有效token数及padding，先排输入尾部非整除；对照有且仅一个尾部条件的独立测试。',
    evidence:[
      {name:'地址语义',look:'每rank的real rows、padding rows、源 rank 和本地 offset；核对 gather 前后的索引变换、无效行过滤及 cache/seed 读取。'},
      {name:'触发形状与负控',look:'同模型/硬件/版本、同输出；整除 vs ragged、CP1 vs CP多rank、MTP开关分别改变；验证完整输出和每rank同步。'},
      {name:'正式版本证明',look:'候选源码支持范围、CI、实际制品、持续请求和真实SLO；作者H100/H200结果不能替代自用H20/910。'},
    ],
    branches:[
      {condition:'仅非整除尾部在CP+MTP下错误，源rank本地offset未换算',next:'优先核对 source-rank 到本地行的地址变换，隔离验证有效边界和mask；不将任何非法地址自动视为GPU故障。'},
      {condition:'整除也出现错误，或不走MTP路径',next:'分别检查其它kernel、图地址生命周期、资源和collective通信；保留触发形状及真实版本信息。'},
    ],
    links:[
      {stage:'原理',title:'Prefill 四种并行',href:'/labs/harnessworld/prefill-parallel/',task:'明确CP切分序列的本地和跨rank通信位置，不与TP切分hidden混淆。'},
      {stage:'公开案例',title:'GLM5.4 ragged CP + MTP 复现',href:'/radar/sglang-glm54-cp-ragged-mtp-seed-address-domain/#report-evidence',task:'区分作者线上事故、受控H100复现和独立CPU地址教学，不能外推生产。'},
      {stage:'动手验证',title:'CP ragged rank地址域交互',href:'/radar/sglang-glm54-cp-ragged-mtp-seed-address-domain/#report-mechanism',task:'切换尾部真实行、rank和本地offset，逐个核对源数据，确认无OOB也不等于无错行。'},
      {stage:'补充反例',title:'DP FP8 gather graph 缓冲生命周期',href:'/radar/sglang-dp-gather-fp8-graph-buffer-lifetime/#report-mechanism',task:'同是CUDA700可能是冻结地址失效，不能不检查触发条件便归因CP。'},
    ],
    quiz:{context:'教学：8 rank尾部3 token，源本地offset被当作全局行号；部分行不越界但取到另一rank数据。',question:'若没有崩溃，可以判定通过吗？',choices:[
      {label:'可以，只需要无CUDA error。',feedback:'无越界也可能读取错误行并静默损坏输出。'},
      {label:'不能，核对每行的source-rank、本地offset和正确值，并比较完整输出。',feedback:'正确。合法地址和语义正确是两项不同不变式。'},
      {label:'将所有rank padding加大便完成修复。',feedback:'padding可能隐藏越界而没有修复索引归属。'},
    ],correct:1},
    boundary:'公开H100/H200作者数据与独立CPU教学不可代替H20/910及正式版本回归，不修改实际CP/MTP部署。',
  },

  {
    id:'pp-shutdown-vote',short:'暂停后关停卡住',symptom:'PP + Attention-DP 服务暂停后，个别 rank 进入 world barrier，其他 rank 仍未退出',
    question:'全组是否都收到并参与同一退场协议，还是局部排空后提前进入 fence？',
    first:'核对实际拓扑、pause 模式、ShutdownReq的对象、require_mlp_sync与真实控制通信路径；先拿到各rank首个阻塞点，不按最后一个错误码猜网络。',
    evidence:[
      {name:'控制状态',look:'逐rank的paused、gracefully_exit、shutdown_vote_pending/已发送、实际MLP-sync ordinal及peer回调；区分没有消息和收到但未完成。'},
      {name:'本地排空',look:'microbatch、pp_outputs、本地输出队列、send windows、device同步与最终world fence，检查是否仍有老请求或资源。'},
      {name:'同协议验证',look:'全部暂停且仅一rank收到退出、部分暂停、全部收到、非DP等负控；原真实调度loop各rank进入顺序、完整输出和资源终态。'},
    ],
    branches:[
      {condition:'本地 pending 被pause短路，提前进入最终fence',next:'核对控制回合为何未传播；候选必须同时保持pause业务语义、pending守门与peer活性，而不是直接增大barrier timeout。'},
      {condition:'发起rank允许vote，但paused peer不进入相同gather',next:'检查真实通知/空控制回合是否覆盖其他rank；只在fixture强制双方进入collective并不能证明真实修复。'},
    ],
    links:[
      {stage:'原理',title:'PP 与其它并行方式',href:'/labs/parallel/',task:'确认模型切分及不同group的通信边界，避免把所有rank当一个局部进程。'},
      {stage:'公开案例',title:'SGLang PP paused shutdown 证据',href:'/radar/sglang-paused-pp-dp-shutdown-vote-liveness/#report-evidence',task:'区分作者两进程Gloo原故障、候选替身与固定源码真值表。'},
      {stage:'动手验证',title:'两rank退场投票交互',href:'/radar/sglang-paused-pp-dp-shutdown-vote-liveness/#report-mechanism',task:'切换peer pause、通知范围、局部未排空，看局部guard与假设全组控制回合的差异。'},
      {stage:'补充反例',title:'PP NVLink本地probe失败与Gloo顺序错位',href:'/radar/sglang-pp-nvlink-collective-order-local-probe-failure/#report-mechanism',task:'同样是Gloo等不到peer，先明确是退场投票丢失还是collective序号错位。'},
    ],
    quiz:{context:'教学：R0和R1均暂停，只有R0有pending shutdown。候选允许R0进入MLP gather，R1仍不允许batch selection。',question:'候选可以仅凭R0不提前进入barrier就晋级吗？',choices:[
      {label:'可以，局部exit判断已修复。',feedback:'局部安全并不证明peer会参加vote，所有rank暂停时仍需活性证据。'},
      {label:'不可以，必须验证实际peer的控制通信与最终全组终态。',feedback:'正确。真实全组同步是独立验收门。'},
      {label:'提高barrier timeout就能解决。',feedback:'增加等待不能令peer获知尚未传播的退场状态。'},
    ],correct:1},
    boundary:'公开Gloo最小fixture/独立AST教学不代替真实PP+Attention-DP，不能未经验证操作线上pause/shutdown。',
  },
  {
    id:'remote-weight-abort',short:'远程权重传输中止',symptom:'远程实例加载权重时摘要已通过，但源端中途失败、目标端卡在 broadcast 或返回通用连接错误',
    question:'哪一个参数ordinal首先不再匹配，控制错误、payload故障和目标部分权重状态是否被区分？',
    first:'确认remote_instance NCCL loader、seed/dst真实版本及TP拓扑、先验digest和请求session；只有相同触发机制才参考本路径。',
    evidence:[
      {name:'传输结构门',look:'每TP rank参数名字顺序、vision tower是否存在、seed/dst制品及摘要结果，确认发生在rendezvous前还是payload中途。'},
      {name:'中途序号',look:'第几个参数准备、header或payload、目标post_recv各自结果；seed原始错误是否可在dst可见，真实group成员是否都退出。'},
      {name:'服务完整性',look:'目标禁止未完整权重Ready、临时显存和communicator清理、超时后的有界失败、回退及完整输出。'},
    ],
    branches:[
      {condition:'摘要不一致或seed旧版本不支持检查',next:'先按正式版本fail-closed，核对PP/DP和视觉tower，不进入未知布局的NCCL rendezvous。'},
      {condition:'摘要通过但第k项失败',next:'区分pre-payload准备失败与已开始payload/目标post失败；健康状态头可处理前者，后者仍需独立abort和资源完整结算。'},
    ],
    links:[
      {stage:'原理',title:'交付验收证据工作表',href:'/labs/release-evidence/',task:'记录制品、对照、失败、实际输出和回退门，防止控制面成功代替数据面完整。'},
      {stage:'公开案例',title:'远程权重名字摘要与中途失败证据',href:'/radar/sglang-remote-weight-midloop-abort-contract/#report-evidence',task:'对比已合并digest补丁和开放中途异常问题；作者CPU Gloo不能代表NCCL服务。'},
      {stage:'动手验证',title:'#63307 固定源码状态头与混版本拒绝',href:'/radar/sglang-remote-weight-loader-seed-abort-wire-status/#report-mechanism',task:'11组实际sender/receiver AST，切换准备失败位置、mixed digest与通知自身失败；CPU mock非NCCL。'},
      {stage:'补充反例',title:'vLLM 在线权重 rendezvous 异常',href:'/radar/vllm-weight-transfer-rendezvous-error-cleanup-boundary/#report-mechanism',task:'区分新实例加载和在位在线更新；两者都需要独立资源清理。'},
    ],
    quiz:{context:'教学：摘要通过，W0已写，W1 payload collective中途失效。',question:'只再广播一个abort header可保证安全恢复吗？',choices:[
      {label:'可以，header=0就能让目标退出。',feedback:'已经失效或失配的通信可能无法传递下一header。'},
      {label:'不能，必须独立健康的取消/清理及目标部分权重隔离。',feedback:'正确。状态头只证明健康通信、payload前明确故障的路径。'},
      {label:'摘要相同即可让目标继续接流量。',feedback:'名字摘要不证明每项权重都写入正确，也不证明后处理已完成。'},
    ],correct:1},
    boundary:'公开候选尚无正式NCCL实测或H20/910服务证明，不对线上模型做注入或改加载开关。',
  },
  {
    id:'embedding-tier-decision',short:'多模态缓存选择',symptom:'多图/视频同内容重复请求却重新编码，或跨节点 embedding 命中后首token仍变慢',
    question:'是KV prefix未覆盖、embedding身份不匹配，还是远程读取/共享层的等待抵消encoder收益？',
    first:'区分语言模型KV prefix覆盖与encoder embedding命中。固定媒体摘要、processor、模型revision、dtype、模态和输出layout；先比相同语义真实输入，不看聚合hit率。',
    evidence:[
      {name:'对象与身份',look:'实际媒体、encoder版本/processor/dtype/layout，KV覆盖位置、embedding key/命中层级、数值或byte参考。'},
      {name:'关键路径',look:'L1/L2/L3、GET与PUT队列、prefetch等待和可重叠窗口、encoder batch时长、错误或超时回退，统计真实TTFT。'},
      {name:'资源与协同',look:'L2 cache/buffer-only/direct的host/device实际预算、共享store拥塞、TP一致hit/fallback和PP/encoder DP角色，独立记录KV容量。'},
    ],
    branches:[
      {condition:'KV没覆盖但合法embedding命中，远程GET剩余等待小于重算',next:'评估真正端到端收益和shared tier故障；保留同图不同system prompt与真正新媒体负控。'},
      {condition:'身份不同、GET超时、尾部等待超过重算或某rank状态不一致',next:'不能为了提高hit率复用错误内容或放大尾部，验证重算回退、写入限压、资源结算与完整输出。'},
    ],
    links:[
      {stage:'原理',title:'Cloudflare TEPD cache-first 视觉架构',href:'/radar/cloudflare-tepd-cache-first-serving/#report-mechanism',task:'看清KV可覆盖媒体与encoder cache为何是不同对象。'},
      {stage:'公开案例',title:'SGLang 统一Embedding三层缓存RFC证据',href:'/radar/sglang-mm-embedding-unified-l3-capability-contract/#report-evidence',task:'区分当前host spill、EPD Mooncake与未实现统一L3提案。'},
      {stage:'动手验证',title:'多模态缓存关键路径工作表',href:'/radar/sglang-mm-embedding-unified-l3-capability-contract/#report-mechanism',task:'改变阅读延迟、可重叠窗口、L2角色和身份，验证不匹配时拒绝复用。'},
      {stage:'补充反例',title:'vLLM多模态UUID与内容绑定',href:'/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-mechanism',task:'确认用户给出的相同标识不能覆盖不同媒体的真实身份。'},
    ],
    quiz:{context:'教学：encoder重算80ms，L3 GET120ms、可重叠20ms，身份匹配。',question:'应仅凭L3命中率更高认定方案已优于重算吗？',choices:[
      {label:'应该，提高命中率就能提高TPS。',feedback:'教学剩余100ms超过80ms，关键路径可能更差。'},
      {label:'不能，需要同负载测完整尾部和回退、资源预算。',feedback:'正确。合法hit、避免重算与真实服务收益分别验收。'},
      {label:'禁用L2便可以不占任何host内存。',feedback:'buffer-only仍需要暂存，direct也受后端及其他资源使用约束。'},
    ],correct:1},
    boundary:'本路径所述统一L3为草案；CPU教学时延无生产测量，不修改线上cache配置。',
  },

  {
    id:'npu-mirrorless-replay',short:'昇腾无CPU镜像回归',symptom:'开启CANN FlashAttention后，padding/idle DP rank或多层EAGLE replay出现输出异常、ValueError或dtype错误',
    question:'调用者padding、full-attn的设备长度归属与空query输出dtype是否分别满足，还是优化绕开host镜像后遗留旧语义？',
    first:'确认实际CANN版本、sgl-kernel-npu接口、引擎commit、开关、plain/quant flash及是否真正进入该路径；公开合并PR只支持指定9.2.x而非9.3。分别固定真实raw_bs和graph bucket。',
    evidence:[
      {name:'显式padding',look:'num_padding、raw_bs、bs、query_start_loc、cache/mamba slot与conv/SSM状态；覆盖raw=0、非满bucket、满bucket及verify stride。'},
      {name:'replay执行',look:'多层EAGLE、full backend plain/quant/legacy、wrapper needs_CPU与实际CPU镜像；对照direct replay vs FIA host rebinding。'},
      {name:'dtype及完整性',look:'idle空query形状与dtype、plain FP16/BF16、quant BF16、下游o_proj、全rank同步；正确性和真实CANN硬件服务尾指标独立。'},
    ],
    branches:[
      {condition:'仅padding场景且caller num_padding被None CPU镜像覆盖',next:'先核对尾部有效length及状态索引，不能把pad有正长度当活跃请求。受控真实NPU复验，而不是仅CPU stub。'},
      {condition:'multi-layer或idle rank路径不同',next:'按实际full-attn能力和输出精度逐案排查；旧FIA无CPU guard仍要在legacy保留，不能一律跳过。'},
    ],
    links:[
      {stage:'原理',title:'投机验证预算',href:'/labs/spec-verify-budget/',task:'区分真实token/verify step数与graph中的静态占位，不把padding当业务。'},
      {stage:'公开案例',title:'CANN FlashAttention性能与三类回归',href:'/radar/sglang-ascend-cann-flash-padding-replay-dtype-gate/#report-evidence',task:'区分历史950DT性能分支与当前CPU候选，查看P95反向证据。'},
      {stage:'动手验证',title:'Graph metadata三个独立门',href:'/radar/sglang-ascend-cann-flash-padding-replay-dtype-gate/#report-mechanism',task:'切换bucket/raw、镜像、plain/quant和dtype，核对活动行、能力与输出。'},
      {stage:'补充反例',title:'Graph FP8 DP gather地址生命周期',href:'/radar/sglang-dp-gather-fp8-graph-buffer-lifetime/#report-mechanism',task:'不同硬件/机制：Graph地址所有权与Ascend padding/dtype不应混为一个故障。'},
    ],
    quiz:{context:'教学：raw batch 1 / bucket 4，verify每row 2 token，caller显式padding 3而CPU镜像None。',question:'候选query_start_loc应该是什么？',choices:[
      {label:'[0,2,4,6,8]，CPU镜像为空就是无padding。',feedback:'实际仅第一行有效，尾部若有正length可能污染状态。'},
      {label:'[0,2,2,2,2]，显式padding优先。',feedback:'正确；还需核对尾部indices、真实CANN执行和输出。'},
      {label:'[0,0,0,0,0]，所有rank一律不执行。',feedback:'第一行真实业务不能被删除，idle也可能需保持协议。'},
    ],correct:1},
    boundary:'候选和独立CPU逻辑不能替代真实NPU复验；不直接开启生产加速开关。',
  },
  {
    id:'agent-tool-wait-prefetch',short:'Agent工具等待KV回迁',symptom:'Agent多轮工具等待期间HBM压力增高，KV过早逐出或太早预取，回访TTFT/任务完成时间反而变慢',
    question:'是否根据已经等待的时间和真实恢复代价估计剩余回访，而不是把工具名或Hint软窗当强制缓存命令？',
    first:'冻结真实工作负载的job arrival、每轮业务token、tool dispatch/return、KV容量及分层存储；分别测原生基线和有无提示，保留工具实际等待与完整结果。',
    evidence:[
      {name:'回访预测',look:'只用已完成历史与当前tool参数，软语义窗校准、elapsed条件概率、无效提示/稀疏样本fallback；不可泄露未来返回值。'},
      {name:'容量和竞争',look:'HBM/host/external residency、预取能否及时完成、GET bytes/时间、preemptions、多session受影响的代价。'},
      {name:'业务效益',look:'业务TTFT分位、JCT、完整请求goodput、auxiliary计算token与排队，固定cache quota与arrival；保留不利容量点。'},
    ],
    branches:[
      {condition:'回访风险高且有合法可复用KV，恢复路径和预算允许',next:'在运行时重查cache是否缺失、恢复耗时及竞争，作为候选提前恢复而不是由模型控制显存。'},
      {condition:'提示无效、分布漂移、剩余质量很小或辅助成本抵消收益',next:'回退统计/原生策略、检查配额及实时负载；不能以提示使用次数作为因果收益。'},
    ],
    links:[
      {stage:'原理',title:'Agent路由与共享前缀',href:'/labs/agent-routing/',task:'理解跨轮prefix和任务到达如何形成缓存压力，不只看单次请求。'},
      {stage:'公开案例',title:'MIA 语义提示与回访概率实测',href:'/radar/mia-agentic-kv-semantic-hint-return-distribution/#report-evidence',task:'区分真实受控回放、辅助token成本和自由Agent任务成功；保留容量退化。'},
      {stage:'动手验证',title:'剩余等待概率与prefetch教学',href:'/radar/mia-agentic-kv-semantic-hint-return-distribution/#report-mechanism',task:'改变elapsed、软语义、restore和竞争，比较总CDF和条件CDF。'},
      {stage:'补充反例',title:'Xavier 工具等待期间前缀驻留',href:'/radar/xavier-tool-wait-prefix-retention/#report-mechanism',task:'可复用KV的生命期与调度选择是两道门，长期驻留也需要预算。'},
    ],
    quiz:{context:'教学：总CDF F(5)=0.6，F(7)=0.7，工具已等待5秒且尚未返回。',question:'未来2秒返回的条件概率是多少？',choices:[
      {label:'70%，直接看总CDF。',feedback:'包含已过去5秒发生返回的概率质量，不能用于当前剩余时间。'},
      {label:'25%，(0.7−0.6)/(1−0.6)。',feedback:'正确；实际调度还需恢复成本、容量及前缀身份。'},
      {label:'10%，只减去过去概率即可。',feedback:'还需将幸存的概率质量0.4重新归一化。'},
    ],correct:1},
    boundary:'arXiv作者A100/4090回放和教学CDF不等于生产推理收益，不自动执行模型提出的内存操作。',
  },

  {
    id:'thinking-empty-answer',short:'思考复读与空答复',symptom:'HTTP200且流式输出存在，reasoning反复或吃光max_new_tokens，最终 answer_tokens=0。',
    question:'是输出预算耗尽、模型循环、终止序列错配，还是解析器把真实正文归到reasoning？',
    first:'隔离真实完整请求与客户端取消；核对模型/Tokenizer/template、引擎和spec版本、thinking配置、max_new_tokens、finish_reason与重组后的正文/工具字段。',
    evidence:[
      {name:'预算账',look:'有效thinking cap和显式thinking_budget优先级、全局上限、实际reasoning与answer token数、停止原因；不要拿计划reserve当真实保证。'},
      {name:'循环与结束符',look:'重复周期、4-gram多样性、合法代码/数字/表格反例、结束token词表、overlap已提交与在途状态。'},
      {name:'干预效果',look:'guard armed/reset/cancel原因与真实force次数、AL、尾时延和完整stream、模型答案质量与工具JSON完整性。'},
    ],
    branches:[
      {condition:'max_new耗尽且answer为空',next:'同trace同采样对照动态预算/显式预算；显式值可高于默认reserve，核对确切版本及硬上限。'},
      {condition:'重复出现且预算未尽，或终止符已自然闭合',next:'核对词表、模型特殊token与KMP overlap；保护合法重复样本，不对已自然闭合重复forcing。若是parser正文错归，先分别修正解析与模型输出。'},
    ],
    links:[
      {stage:'原理',title:'Thinking budget、tail循环与KMP终止',href:'/radar/sglang-thinking-answer-reserve-loop-guard-contract/#report-mechanism',task:'区分默认off、显式优先、动态reserve、guard适用性和overlap取消。'},
      {stage:'公开案例',title:'作者旧分支H200 empty answer probe',href:'/radar/sglang-thinking-answer-reserve-loop-guard-contract/#report-evidence',task:'核对14/16→0/16、GPU旧部署分支与当前CPU验证，保留ignore_eos非触发反例。'},
      {stage:'动手验证',title:'预算与闭合反例',href:'/radar/sglang-thinking-answer-reserve-loop-guard-contract/#report-experiments',task:'复算显式2000覆盖2048*默认动态1536、自然闭合以及不能触发的worker。'},
      {stage:'补充反例',title:'流式工具参数字面think所有权',href:'/radar/sglang-literal-think-tool-boundary-contract/#report-mechanism',task:'验证模型已经输出的有效正文是否被parser误分类，不能把解析bug与思考预算混为同一个问题。'},
      {stage:'源码复验',title:'Kimi K3：生成token但没有公开答复',href:'/radar/vllm-kimi-k3-empty-response-xtml-eof-gates/#report-experiments',task:'用相同公开合成片段对比自动/禁用工具策略、流式/非流式和length/EOF；不把结构标记、隐藏思考或不完整工具当作业务答复。'},
    ],
    quiz:{context:'教学：max_new_tokens2048，默认reserve512；请求显式thinking_budget2000且无server hard cap。',question:'候选实际预算是多少？',choices:[
      {label:'1536，显式预算只能收紧。',feedback:'实际源码显式值优先，不一定只收紧动态预算。'},
      {label:'2000；只有48 token计划剩余，真实答复仍需独立验收。',feedback:'正确；计划余量并不保证生成有效答案。'},
      {label:'2048，显式预算不生效。',feedback:'候选代码识别有效非负整数显式值，但仍需核对适用性。'},
    ],correct:1},
    boundary:'作者GPU在旧分支，最新候选open；结构闭合不等于质量通过，不直接开启线上开关。',
  },
  {
    id:'pd-replicated-checksum',short:'P/D复制状态校验错',symptom:'NIXL P/D TP2→TP2返回KV checksum mismatch，D rank0通过但D rank1报500。',
    question:'源rank复制state是否已不一致，还是目标映射、传输字节或外部载入错误？',
    first:'固定模型、TP、cache group、state shape、dtype、block_size、speculative tokens与prefix命中；分开比对P0/P1源、D0/D1目的以及各position摘要。',
    evidence:[
      {name:'源副本',look:'复制还是分片；当前group复用的前一group，已写与未写positions、完整摘要及词表/布局。'},
      {name:'传输',look:'NIXL每个D rank与对应P rank映射，传输前后摘要；区分P0基准摘要与每个D实际state。'},
      {name:'生命周期',look:'本地新blockIDs、prefix checkpoint、COW顺序、外部load不zero、attention overlay与实际zeroer是否覆盖。'},
    ],
    branches:[
      {condition:'P0/P1源不同，D与各自源完全相同',next:'先查复用块未写尾部，确认local zero在COW/forward前且外部载入排除；不关闭checksum。'},
      {condition:'源副本一致但D与对应源不同',next:'转向rank映射、KV layout、传输/可见性与写入完成；同故障样本验证目标身份和checksum，不直接套用PLE修复。'},
    ],
    links:[
      {stage:'原理',title:'复制状态未写尾部与本地清零',href:'/radar/vllm-pd-mamba-replicated-state-zeroing-checksum/#report-mechanism',task:'比较9已写+3未写的状态，区分外部load与local复用。'},
      {stage:'公开案例',title:'B300/NIXL原始故障对照',href:'/radar/vllm-pd-mamba-replicated-state-zeroing-checksum/#report-evidence',task:'分清GB300首报与B300作者2/20→0，Granite B/C复制反例与粗测成本。'},
      {stage:'动手验证',title:'600组字节反例和交互',href:'/radar/vllm-pd-mamba-replicated-state-zeroing-checksum/#report-experiments',task:'切换新旧/纯Mamba/外部load，观察对应源一致但跨副本不一致。'},
      {stage:'补充反例',title:'另一类P/D checksum通过仍旧状态',href:'/radar/vllm-dsv41-pcp-ring-rollback-contract/#report-mechanism',task:'校验通过也不能替代语义状态归属；两个故障方向互补。'},
    ],
    quiz:{context:'教学：P0尾位A、P1尾位B，D0/D1字节分别与对应P一致，但D1不匹配P0 checksum。',question:'先排查什么？',choices:[
      {label:'NIXL必然损坏数据，先关闭校验。',feedback:'D与对应源一致；关闭校验会掩盖跨副本问题。'},
      {label:'P端复制state完整字节一致性与新块zeroing/COW时序。',feedback:'正确；还要核实外部load排除与实际zeroer覆盖。'},
      {label:'只让D0验checksum即可。',feedback:'这会隐藏D1副本状态不一致，不能作为修复。'},
    ],correct:1},
    boundary:'作者B300特定模型、候选open；纯Mamba无attention overlay不覆盖，不外推真实H20/910。',
  },
  {
    id:'pd-pp-poll-flush',short:'PD PP回执与Flush卡死',symptom:'PP2 async depth1 单次poll后暂停或关停发送None；idle flush甚至depth0超时。',
    question:'等待的是模型output还是撤回、预分配、传输结果的队列控制消息？是否已在本轮完成relay？',
    first:'冻结PP stages/async depth、微批slot、各rank进入poll/receive/relay/barrier与pause/resume/shutdown事件，不只看同一个collective超时。',
    evidence:[
      {name:'控制消息归属',look:'每个poll序号、slot、打开标志、三通道payload包括空列表/空字典，区分None与有效空结果。'},
      {name:'等待环',look:'各stage本轮实际apply后是否relay完再flush/checkpoint barrier，send window未完成数及group身份。'},
      {name:'终态顺序',look:'模型output/proxy/WAR原时序、请求retract/prealloc/transfer退休、shutdown所有poll drain与最终完整流。'},
    ],
    branches:[
      {condition:'上一slot有poll但当前slot无poll，发None或错退休',next:'按poll i→i+P−1匹配，不以model output额外depth选择控制消息；空回执照常走三路。'},
      {condition:'无模型batch而flush仍阻塞',next:'查当前轮relay在barrier之前是否完成；如果已完成，另查PP/DP退场投票或collective序号，不把所有暂停故障归同一根因。'},
    ],
    links:[
      {stage:'原理',title:'PD控制回执slot独立于output depth',href:'/radar/sglang-pd-decode-pp-poll-slot-consensus-contract/#report-mechanism',task:'按poll ID、三路空回执、当前turn relay与有界send window梳理等待图。'},
      {stage:'公开案例',title:'真实CPU Gloo scheduler反例',href:'/radar/sglang-pd-decode-pp-poll-slot-consensus-contract/#report-evidence',task:'基线9/27通过、18个None失败与候选27/27，三组flush超时→完成，不等同GPU性能。'},
      {stage:'动手验证',title:'ring slot与flush时钟',href:'/radar/sglang-pd-decode-pp-poll-slot-consensus-contract/#report-experiments',task:'切换PP/depth/pause/flush、看poll序号及三通道空回执。'},
      {stage:'补充反例',title:'PP+ADP退场投票',href:'/radar/sglang-paused-pp-dp-shutdown-vote-liveness/#report-mechanism',task:'同样暂停卡住，但局部shutdown vote与world barrier是另一个控制问题。'},
    ],
    quiz:{context:'PP2 depth1，slot0空poll已打开，下一轮current slot1无poll。',question:'候选应如何处理？',choices:[
      {label:'空poll不用传，只有有请求ID才传。',feedback:'接收者依赖完整协议顺序，空结果也必须传。'},
      {label:'匹配poll0，P−1=1轮后处理三路空回执；本轮relay后再barrier。',feedback:'正确；额外output depth不改变该控制消息时钟。'},
      {label:'把超时时间翻倍，等当前slot产生数据再发。',feedback:'等待未来slot可形成flush环，超时调整不修正payload归属。'},
    ],correct:1},
    boundary:'候选open，作者CPU真实scheduler但替换模型/KV输入，不是实际生产GPU和完整P/D验证。',
  },
  {
    id:'ascend-moe-sdma-prefill',short:'910B MoE流水回归',symptom:'昇腾A2 eager W8A8 MoE Prefill 启用双流微批后，短4K更慢或reserved HBM持续涨。',
    question:'是stride、fill、host vote及冷shape开销，还是通信流尾event 未排空的资源生命周期问题？',
    first:'记录设备SoC、CANN/torch_npu/kernel/引擎commit、allgather dispatch、ADP/EP、graph/SBO、量化、真实rank row布局；配对原路径和候选同trace。',
    evidence:[
      {name:'共同门',look:'stride>2048且fill>50%、layout metadata known、SDMA非AIV、hook/LoRA等各rank动态vote，检查是否全组一致fallback。'},
      {name:'流水与资源',look:'K/q_len、AG/compute/RS event依赖、量化scale/row恢复、allocated/reserved/npu-smi HBM及跨层prev_rs host drain。'},
      {name:'服务结果',look:'同时记录短/长、冷shape、稀疏、vote wait和arrival skew、完整请求成功与尾时延；单层profiling和1-token wave不是业务TTFT。'},
    ],
    branches:[
      {condition:'4K回归而长dense收益，显存仍安全',next:'保留短负载反例，隔离vote开销与首shape，与同会话forced fallback交错复测，不能仅凭单层overlap选全量优化。'},
      {condition:'allocated不涨但reserved跨层累积',next:'查尾RS event与cross-stream引用持有，控制跨层资源释放；只看allocated会漏过物理HBM墙。'},
    ],
    links:[
      {stage:'原理',title:'A2 SDMA微批分块、组一致和尾fence',href:'/radar/sglang-ascend-a2-moe-sdma-microbatch-prefill/#report-mechanism',task:'理解K/q、源rank前量化、AG/RS FIFO、资源与异常生命周期。'},
      {stage:'公开案例',title:'910B2 4K/8K/16K wave对照',href:'/radar/sglang-ascend-a2-moe-sdma-microbatch-prefill/#report-evidence',task:'保留DeepSeek 4K +4.3%、长dense负变化与Qwen 4K仍获益，host skew非因果。'},
      {stage:'动手验证',title:'短/稀/idle rank及尾RS fence',href:'/radar/sglang-ascend-a2-moe-sdma-microbatch-prefill/#report-experiments',task:'切换stride/fill、rank0 veto与跨层fence；输出计划slot不等于真实时间。'},
      {stage:'补充反例',title:'同口径硬件SLO成本',href:'/infrastructure/hardware-selection/',task:'用真实最差rank安全余量与goodput、卡小时独立验收，而非算子吞吐。'},
    ],
    quiz:{context:'教学：四rank行数[4096,4096,0,0]。',question:'是否进入候选microbatch planner的动态vote？',choices:[
      {label:'是，stride4096超过2048即可。',feedback:'还需要fill严格大于50%。'},
      {label:'否，恰50%走普通路径，microbatch planner动态vote不应发。',feedback:'正确；正常旧路径另有自身collective，不能说完全没有通信。'},
      {label:'选择两张忙rank局部进入候选。',feedback:'这会破坏全组collective顺序，不能在rank间各自选择。'},
    ],correct:1},
    boundary:'作者910B2特定eager实验+独立逻辑，真实A3/950/H20未证实，不直接变更生产。',
  },
  {
    id:'sglang-adp-cli-migration',short:'ADP参数升级与卡数漂移',symptom:'SGLang1.0升级后--enable-dp-attention被拒绝，简单删除可能导致资源数量变大。',
    question:'旧DP Attention与新版native DP的语义是否被混用？当前resolved参数和实际SKU资源账是否匹配？',
    first:'固定镜像digest、版本、完整argv、模型override、TP/PP/Attention DP/native DP/CP目标与卡数。冻结Ascend旧版本配方不得全局替换。',
    evidence:[
      {name:'CLI/版本',look:'v0.5.18旧flag有效；v1.0.1 DeprecatedAction拒绝，核对真正镜像与help，不从主线文档推断旧配方。'},
      {name:'拓扑资源',look:'普通ADP组在TP内，native DP复制完整实例；混合两维>1、不可整除、CP及实际卡/die/rank身份。'},
      {name:'resolved/服务',look:'schedule-conservativeness、chunked prefill和graph shapes的最终解析值，真实输出完整性/时延/失败和回退。'},
    ],
    branches:[
      {condition:'旧镜像明确冻结配方',next:'保留验证过的旧CLI拼写及CANN版本，不批量迁移；升级必须重新适配测试。'},
      {condition:'正式1.0.1使用旧flag或删除后资源漂移',next:'按旧组合替换为新版--attn-dp-size N，native --dp-size独立核对；普通拓扑预算正确也不代表完整launch准出。'},
    ],
    links:[
      {stage:'原理',title:'SGLang1.0 native DP与ADP语义',href:'/radar/sglang-v1-attention-dp-cli-migration-gate/#report-mechanism',task:'固定TP8PP2，ADP4为16卡而native DP4为64卡，并核对CP/EEP例外。'},
      {stage:'公开案例',title:'v1.0.1/v0.5.18 fixed tag 源码',href:'/radar/sglang-v1-attention-dp-cli-migration-gate/#report-evidence',task:'区分运行时行为和open #63238三处文档修订。'},
      {stage:'动手验证',title:'拓扑资源对照',href:'/radar/sglang-v1-attention-dp-cli-migration-gate/#report-experiments',task:'比较新ADP/native DP、旧flag、mixed和非整除拒绝。'},
      {stage:'补充反例',title:'硬件SKU与服务资源工作表',href:'/infrastructure/hardware-selection/',task:'先核实际卡型/die/rank、可见显存，再度量同SLO下实际卡小时。'},
    ],
    quiz:{context:'普通固定TP8 PP2 ACP1，旧Attention DP4配方升级至v1.0.1。',question:'单纯保留--dp-size4但删--enable-dp-attention会发生什么？',choices:[
      {label:'仍是16卡，与过去完全相同。',feedback:'native DP4可能变成4份完整模型，不是TP内attention分组。'},
      {label:'算术资源变成64卡；若保持原ADP语义需新版--attn-dp-size4、native DP1。',feedback:'正确；还要核对实际模型/CP/EEP及完整launch。'},
      {label:'ADP4与native DP4同时启用获得更多吞吐。',feedback:'候选固定标签代码明确拒绝两者同时>1。'},
    ],correct:1},
    boundary:'固定源码纯函数与教学拓扑不等于完整SGLang启动或生产容量，动态EEP offset joiner另验。',
  },

  {
    id:'tool-parser-name-grammar',short:'工具名与参数语法',symptom:'流式工具调用出现未声明函数、幽灵 index，或者合法 JSON 参数里的字面标签被截断。',
    question:'是生成文本本身出错、工具名单过滤不一致、语法分支误判，还是客户端重组和授权问题？',
    first:'固定模型revision、engine镜像、chat template、parser、forward flag、声明的tools及原始输出片段；用公开/脱敏相同文本比较流与非流。',
    evidence:[
      {name:'真实原始片段',look:'记录结束标记、name及payload原文、分片位置；核对声明工具集合与forward unknown策略。'},
      {name:'结构化事件',look:'比较允许的name、连续index、参数逐段重组、终态；区分输出index与tools声明下标。'},
      {name:'独立执行边界',look:'schema与tenant授权独立对照，HTTP200、parser转发和合法name并不等于执行成功。'},
    ],
    branches:[
      {condition:'未知名在默认关闭下仍产生事件或占用后续index',next:'复现未知→已声明、结束标记未齐和逐调用分片；先定位parser名单/状态分配，不调整线上forward掩盖异常。'},
      {condition:'JSON内的字面标记或tag value中的花括号消失',next:'比较纯JSON、name+JSON、tag；确保合法字面值保持不变，再检查客户端schema与权限。'},
    ],
    links:[
      {stage:'原理',title:'DeepSeek与Xing两种parser边界',href:'/radar/sglang-tool-parser-unknown-name-literal-tag-contract/#report-mechanism',task:'明确名单过滤与语法探测是不同状态，不分配幽灵slot。'},
      {stage:'公开案例',title:'#63291 / #63284作者测试',href:'/radar/sglang-tool-parser-unknown-name-literal-tag-contract/#report-evidence',task:'区分两个开放PR及作者15/18测试。'},
      {stage:'动手验证',title:'64组实际源码AST工具事件回放',href:'/radar/sglang-tool-parser-unknown-name-literal-tag-contract/#report-experiments',task:'对旧候选切换协议、分片、转发与字面量，直接观察名字和参数。'},
      {stage:'补充反例',title:'Responses工具事件边界与串行调用',href:'/radar/vllm-responses-serial-tool-item-boundary-status/#report-mechanism',task:'不要把一次parser通过当流式终态和客户端调用成功。'},
    ],
    quiz:{context:'默认禁止转发未知工具，模型原始流里先出现未知函数，再出现已声明函数；第一块最后结束标记尚未到达。',question:'正确处理是什么？',choices:[
      {label:'先分配index0并输出未知函数，结束后再撤销。',feedback:'客户端已可能收到未声明事件，无法假设后续撤销有效。'},
      {label:'等待未知块完整，跳过且不分配slot；已声明函数用index0。',feedback:'正确；还需客户端schema/权限验证，不代表允许执行。'},
      {label:'把forward flag设成true，避免丢调用。',feedback:'这改变了协议策略，不能作为修复名单过滤的证据。'},
    ],correct:1},
    boundary:'开放候选、选定AST及分片回放，不是实际LLM输出质量或线上授权判定。',
  },
  {
    id:'padded-shared-expert-parity',short:'FP8共享专家静默通道丢失',symptom:'模型能Ready，TP/EP配置改变后无明显硬件报错，但生成结果或训练推理logprob出现偏差。',
    question:'模型revision一致时，原始intermediate宽度与FP8对齐后物理shard实际有效通道是否一致？',
    first:'固定权重revision、镜像SHA、量化block、TP/EP、共享专家融合和clamp设置；确认是否真的选择padded shared expert路径。',
    evidence:[
      {name:'逻辑/物理布局',look:'读取intermediate/padded宽度、rank stride、每rank有效区间和零padding，不能假设均匀逻辑分片。'},
      {name:'逐rank激活及融合',look:'对照权重loader、gate/up/out，观察有效channel是否被slice，并验证无偏置、零填充、clamp。'},
      {name:'实际输出一致性',look:'匹配输入、权重版本、token及采样轨迹，比较unsharded/已知良好参照、logprob/KL、任务指标与完整终态。'},
    ],
    branches:[
      {condition:'前几个rank有效区间大于逻辑宽度/TP且被裁',next:'隔离实际padded路径，验证零padding保持为零、所有有效通道合计正确；真实FP8 loader和kernel需另验。'},
      {condition:'channel覆盖正确但logprob仍不一致',next:'转向checkpoint同步、采样、算子dtype和scale、rank通信；不能强行套用此PR根因。'},
    ],
    links:[
      {stage:'原理',title:'Ling-3.3 Flash物理TP stride',href:'/radar/sglang-ling33-shared-expert-padded-tp-channel-parity/#report-mechanism',task:'看1280→2048 TP8时实际每rank256而非160。'},
      {stage:'公开案例',title:'8层RL train/infer parity作者证据',href:'/radar/sglang-ling33-shared-expert-padded-tp-channel-parity/#report-evidence',task:'区分通道比例与实际logprob/KL，不推广到全模型。'},
      {stage:'动手验证',title:'24组实际forward AST矩阵',href:'/radar/sglang-ling33-shared-expert-padded-tp-channel-parity/#report-experiments',task:'切换clamp与布局，查看合成误差和rank保留情况。'},
      {stage:'补充反例',title:'权重传输错误整理',href:'/radar/vllm-weight-transfer-rendezvous-error-cleanup-boundary/#report-mechanism',task:'模型行为变化也可能来自更新生命周期，先核对版本与完整性。'},
    ],
    quiz:{context:'logical1280，padded2048，TP8，连续全局尾部补零。旧每rank只保留160个通道。',question:'旧路径实际丢失多少真实通道？',choices:[
      {label:'0，160×8=1280。',feedback:'实际前5 rank各256有效，后3 rank为零，不是8个相等逻辑块。'},
      {label:'480，即37.5%有效通道，不能据此推算质量损失。',feedback:'正确，前5 rank各丢96，总480。'},
      {label:'768，即padding数量都被丢失。',feedback:'768是本来为零的物理尾部；需要区分真实通道。'},
    ],correct:1},
    boundary:'固定开放PR与float64模拟linear/activation，作者8层parity不等于真实H20或全模型质量。',
  },
  {
    id:'catlass-jit-cache-race',short:'CATLASS 冷编译竞态',symptom:'昇腾 GLM5.4 多Worker 冷启动时 QSFA 编译失败，单worker或缓存已热时正常。',
    question:'是同一个 JIT cache key 的并发文件覆盖、缓存损坏，还是ACL Graph捕获前executor未准备？',
    first:'固定镜像、引擎SHA、CATLASS版本、设备SKU、backend、共享目录及真实resolved key；隔离复现单worker、多worker、冷与热cache。',
    evidence:[
      {name:'目录与编译事实',look:'确认实际cache key、compiler输出目录、共享文件系统跨进程flock支持、manifest和artifact、每key构建次数。'},
      {name:'生命周期与恢复',look:'观察write lock、超时、进程退出、坏manifest重建、磁盘artifact复用和各设备executor独立load；不删活跃目录。'},
      {name:'实际服务准入',look:'核对QSFA/QSMLA/Gather specialization，ACL Graph replay期间无新编译；Gather Host binding和输出、首请求完整、SLO需单独实测。'},
    ],
    branches:[
      {condition:'同key冷态多次真实compiler写同一目录',next:'验证每key互斥和锁内完整缓存处理，关闭预热的eager miss也要覆盖；不要靠延长启动探针掩盖。'},
      {condition:'磁盘artifact正常但capture仍失败或首请求卡住',next:'查device executor materialize、注册窗口、未预热shape或实际Host绑定；磁盘命中不是device ready。'},
    ],
    links:[
      {stage:'原理',title:'CATLASS 目录flock及executor生命周期',href:'/radar/ascend-catlass-jit-warmup-shared-cache-compile-lock/#report-mechanism',task:'区分per-key写锁、缓存复用、Graph捕获时拒绝意外编译。'},
      {stage:'公开案例',title:'作者A5真实编译结果',href:'/radar/ascend-catlass-jit-warmup-shared-cache-compile-lock/#report-evidence',task:'4进程7种binary各1次，不当作真实模型启动时延改善。'},
      {stage:'动手验证',title:'真实flock多进程fake compiler',href:'/radar/ascend-catlass-jit-warmup-shared-cache-compile-lock/#report-experiments',task:'切换2/4/8等worker、重启、坏文件、超时及进程终止。'},
      {stage:'补充反例',title:'昇腾Triton形态首次使用延迟',href:'/radar/ascend-triton-request-shape-specialization-first-use-stall/#report-mechanism',task:'另查形态覆盖而非仅共享缓存竞态，实际设备SLO单独验证。'},
    ],
    quiz:{context:'共享cache已存在有效kernel.o，四个worker重启；实际装载器尚未创建设备executor。',question:'哪些结论成立？',choices:[
      {label:'所有worker已经Ready，可直接进入所有graph shape。',feedback:'磁盘命中不能证明每个device executor已装载或shape覆盖。'},
      {label:'不必重复同key编译，但每worker仍要独立load；capture前验证。',feedback:'正确；真实backend支持、Host绑定和输出仍需核验。'},
      {label:'删除共享目录，所有worker再编译一次最安全。',feedback:'活跃目录删除可能破坏inode锁契约，不是安全恢复。'},
    ],correct:1},
    boundary:'开放PR作者A5真实编译、独立Linux假编译器；没有完整GLM5.4多NPU推理和910B/C证据。',
  },
  {
    id:'mamba-backup-metric-mismatch',short:'HiCache Mamba备份指标为零',symptom:'Host已有Mamba checkpoint且能读回，但HiCache L2备份slot、bytes或duration指标仍为0或延迟。',
    question:'究竟是传输没有完成，还是直接复制绕过ack记账、collector关闭或统计口径不同？',
    first:'固定 engine SHA、HiCache host only、各pool、kernel/direct backend、storage/linker、collector/timing，取得实际copy、event和load-back证据。',
    evidence:[
      {name:'复制真实完成',look:'分辨submit和finish event、blocking synchronize或stream-fenced，实际pinned state和恢复slot字节。'},
      {name:'完成ack账本',look:'直接Mamba copy是否进入统一ack；pending、FIFO队首、poll、drain，重复轮询不应重复统计。'},
      {name:'指标口径',look:'pool=mamba是状态slot非文本token；payload bytes包含sidecar且sharding按rank，timing只在启用时计duration。'},
    ],
    branches:[
      {condition:'loadback字节一致但completed计数缺失',next:'先查直接ack路径、collector与版本；不要仅凭counter为0判断cache失效或扩容。'},
      {condition:'pending或不完整复制/读回失败',next:'跟踪event与slot ownership/fence及L2读写依赖；计数修复不等价于传输正确性修复。'},
    ],
    links:[
      {stage:'原理',title:'Mamba host-only完成记账',href:'/radar/sglang-hicache-mamba-host-only-completion-metrics/#report-mechanism',task:'区分blocking完结、fenced FIFO和实际复制。'},
      {stage:'公开案例',title:'作者A100逻辑字节/slot/延迟对照',href:'/radar/sglang-hicache-mamba-host-only-completion-metrics/#report-evidence',task:'核对老指标2048B与候选258148416B，非带宽提升。'},
      {stage:'动手验证',title:'48组实际AST完成边界',href:'/radar/sglang-hicache-mamba-host-only-completion-metrics/#report-experiments',task:'切换pending/blocking/parked、collector/timing、poll/drain，比较计数结果。'},
      {stage:'补充反例',title:'HiCache L3 namespace与TP身份',href:'/radar/sglang-hicache-l3-namespace-tp-identity/#report-mechanism',task:'观测counter无异常也需验证缓存身份和可用性，避免误复用。'},
    ],
    quiz:{context:'两个合成64B Mamba slot使用stream fence，collector开启且event未完成。',question:'什么时候增加128B？',choices:[
      {label:'submit返回就增加，证明copy已到Host。',feedback:'提交不等于完成，可能误计未完成复制。'},
      {label:'event完成并消费一次ack后增加；重复poll不增。',feedback:'正确；blocking路径则同步返回后直接记账。'},
      {label:'每次poll都增加128B直到loadback。',feedback:'这会重复统计同一个copy。'},
    ],correct:1},
    boundary:'开放候选、作者A100合成组件和独立AST事件模拟，不是实际H20带宽或线上吞吐。',
  },

  {
    id:'nightly-regression-signal',short:'Nightly 连续红灯',symptom:'昇腾 nightly 长期失败，无法判断这次候选是否新增回归',question:'失败是测试实例、日期、归一化用例还是汇总门？同形态实际运行了吗？',
    first:'按候选镜像、芯片、模型、并行与流量形态建立实际运行矩阵；缓存公共CI job元数据，排除汇总门后分开记录新失败、旧失败、恢复和未执行。',
    evidence:[
      {name:'真实执行记录',look:'按 run、job、matrix instance去重，检查成功/失败/skip及应跑未跑；不把归一化失败数当夜数。'},
      {name:'对照与根因',look:'同形态同环境候选/稳定版对照；SIGKILL需容器退出原因、cgroup memory.events、node/rank事件时间线才能判断OOM。'},
      {name:'回归账本',look:'已知failure signature、首次出现、责任人、截止期和正确恢复证据；新增或复发独立记录。'},
    ],
    branches:[
      {condition:'红灯是汇总门或既知失败，且没有对应新测试',next:'保留红灯事实；补实际用例覆盖，不以跳过全绿或放宽阈值为通过。'},
      {condition:'同一运行形态出现新失败或未知退出',next:'隔离候选影响范围，最小复现并提引擎团队；未知根因保持待证，不能默认扩大超时。'},
    ],
    links:[
      {stage:'原理',title:'CI signal 与新回归边界',href:'/radar/sglang-npu-nightly-regression-signal-job-evidence/#report-mechanism',task:'区分聚合门、单job失败与已知失败账本。'},
      {stage:'公开案例',title:'22夜真实Actions jobs核对',href:'/radar/sglang-npu-nightly-regression-signal-job-evidence/#report-evidence',task:'验证730 job、117非汇总failure与17实例/12夜的差异。'},
      {stage:'动手验证',title:'PCP/DCP逐日复核与SIGKILL',href:'/radar/sglang-npu-nightly-regression-signal-job-evidence/#report-experiments',task:'检查12/29 DCP未列出；设置同窗口对照与内存证据。'},
      {stage:'补充反例',title:'Ready并不代表真实请求可用',href:'/radar/vllm-generation-readiness-busy-progress-contract/#report-acceptance',task:'测试覆盖真实请求而非健康接口，建立生产准出证据边界。'},
    ],
    quiz:{context:'教学状态：一个nightly共30条job，包含1个汇总门失败和1个PCP测试失败；DCP未列出，日志只有SIGKILL。',question:'哪条结论成立？',choices:[
      {label:'两个NPU测试失败，PCP已确认是OOM。',feedback:'汇总门不是独立测试实例；SIGKILL不能确认OOM。'},
      {label:'一个非汇总测试失败；DCP无同run证据，OOM仍待证。',feedback:'正确。先核对覆盖与资源事件，不能从缺失推断对照通过。'},
      {label:'把已知失败的PCP标为skip就证明候选稳定。',feedback:'跳过不是成功，仍是覆盖缺口。'},
    ],correct:1},
    boundary:'公开NPU CI元数据与社区issue，不代表用户实际910/H20、集群根因或生产故障计数。',
  },
  {
    id:'latency-slo-population',short:'SLO 分母失真',symptom:'TTFT/TPOT告警看起来健康，但实际有大量超时或SLO评估缺失',question:'违规与分母是否属于相同评估人口、相同标签和副本？0是否真零？',
    first:'先按实际请求生命周期定义TTFT/TPOT可评估条件，逐副本核对 evaluated/violation 两counter和至少2个抓取，另记所有请求端到端成功率。',
    evidence:[
      {name:'分母/标签范围',look:'路由全部请求≠带SLO且有效观测；依namespace/job/plugin/model/target/type，混版需要同副本配对。'},
      {name:'缺失/重置',look:'零违规须正评估数；无指标、无评估、样本不足和分子缺失均记录为覆盖问题；rate先于sum。'},
      {name:'多窗确认',look:'按预设目标预算与长短窗、for持续时间；低量无隐含样本门，检查终态和完整输出，定位真实退化。'},
    ],
    branches:[
      {condition:'比率=0或无输出，但有副本未评估/缺指标',next:'先证明覆盖与路由/计数配对，不把缺数据填0；单独评估成功及失败。'},
      {condition:'匹配人群多窗真实违规',next:'查请求阈值、排队、后端容量或预测器；先分离原因，不直接下扩容结论。'},
    ],
    links:[
      {stage:'原理',title:'EPP评估分母与同副本合并',href:'/radar/llmd-epp-latency-slo-evaluated-population-burn-rate/#report-mechanism',task:'将100/1000的实际评估人口和所有路由请求区分。'},
      {stage:'公开案例',title:'13个原生Prometheus fixtures及负控制',href:'/radar/llmd-epp-latency-slo-evaluated-population-burn-rate/#report-evidence',task:'辨别1765%人口错误和5%缺分子误稀释。'},
      {stage:'动手验证',title:'多窗burn rate候选规则',href:'/radar/llmd-epp-latency-slo-evaluated-population-burn-rate/#report-experiments',task:'测试严格阈值、短窗恢复、缺数据和持续时长。'},
      {stage:'补充反例',title:'TTFT与终态必须分开',href:'/radar/vllm-benchmark-input-special-tokens-success-timeline-integrity/#report-acceptance',task:'把HTTP200、业务成功、终态和请求分母分开。'},
    ],
    quiz:{context:'1000路由请求仅100次有有效评估，其中10次违规；另一旧router没有新评估counter。',question:'应如何判断？',choices:[
      {label:'全请求10/1000=1%，恰好达标。',feedback:'900条未评估请求不能自动算达标。'},
      {label:'评估人群10%，旧副本覆盖不足；另查端到端SLO。',feedback:'正确。比率和覆盖分别核对。'},
      {label:'缺分母的旧router也直接参与新router评估分母。',feedback:'跨人口合并会让分子分母失配。'},
    ],correct:1},
    boundary:'开放llm-d候选PR与CPU Prometheus语义复验，不代表用户线上监控口径或GPU服务已验证。',
  },
  {
    id:'wide-ep-repair-proof',short:'Wide-EP 修复≠零中断',symptom:'Wide-EP 自愈显示已恢复，但业务仍可能超时、拒绝或无完整结果',question:'是原位成员恢复、路由恢复，还是端到端SLO真实恢复？',
    first:'把单组故障、两次闭门、缩组、扩组与请求终态串起来；另评健康副本单组容量是否承接业务流量，固定对照版本和负载。',
    evidence:[
      {name:'真实成员身份',look:'Pod UID、container ID、restartCount、launcher ID及slot覆盖；确认原3成员身份、替换UID和最终路由。'},
      {name:'闭门窗口请求',look:'分开新请求/在途请求，用发起与完成时间、route UID、终态和失败原因核对两个窗口；至少一条响应不能代替持续可用。'},
      {name:'容量与回退',look:'健康组实际SLO goodput对照全流量，限制适用故障范围；实测RTO而非watch超时，记录退化/回退。'},
    ],
    branches:[
      {condition:'原位修复机制通过，但流量未实测或错误仍发生',next:'分开机制与生产门；要求逐请求终态和两个窗口完整成功率/TTFT/TPOT，禁止标零中断。'},
      {condition:'健康组容量不足或故障超出单非leader进程',next:'记录不适用和故障域，按既有容灾策略独立评审；不把候选in-place修复当通用手段。'},
    ],
    links:[
      {stage:'原理',title:'Wide-EP 两次闭门与成员身份',href:'/radar/llmd-wide-ep-iro-inplace-repair-slo-proof/#report-mechanism',task:'回放4→3→4，观察B的独立可用性和容量。'},
      {stage:'公开案例',title:'候选verify.py AST复验9例',href:'/radar/llmd-wide-ep-iro-inplace-repair-slo-proof/#report-evidence',task:'核对HTTP503或choices非空仍能过机制门的边界。'},
      {stage:'动手验证',title:'独立服务SLO验收',href:'/radar/llmd-wide-ep-iro-inplace-repair-slo-proof/#report-experiments',task:'按两次闭门窗口分配证据、比较健康副本合格吞吐。'},
      {stage:'补充反例',title:'专家热rank与拓扑故障域',href:'/radar/wide-ep-hot-rank-topology-balance-gate/#report-evidence',task:'区分热专家和单组故障，不把网络或显存问题直接归因自愈。'},
    ],
    quiz:{context:'两个4-worker副本，A修复时B回应过1次，部分请求503；A原3成员未变，新成员UID变化。',question:'可以宣布服务零中断吗？',choices:[
      {label:'可以，原位修复通过。',feedback:'机制通过只说明指定证据成立，部分请求已失败。'},
      {label:'不行，需按两次闭门窗口核对成功率、终态、延迟和容量。',feedback:'正确；机制验证与用户可用性是两个合同。'},
      {label:'只要恢复在55分钟内就满足生产RTO。',feedback:'55分钟为候选脚本等待上限，非已设SLO或实测RTO。'},
    ],correct:1},
    boundary:'开放llm-d guide、H100候选拓扑、fake cluster/CPU AST，不是真实集群验证或H20/昇腾部署建议。',
  },

  {
    id:'kv-recurrent-hit-boundary',short:'Mamba命中却错答',symptom:'混合Mamba/Attention模型CPU offload命中后，输出与冷运行明显不同',
    question:'实际恢复的recurrent state位置是否等于可复用边界？另一个小chunk组是否缩短了整体hit？',
    first:'固定模型、adapter、版本、各组tokens_per_chunk、KV dtype/滑窗与draft配置。抓各组local hit、CPU候选/最终hit以及load plan中真实state尾位置。',
    evidence:[
      {name:'状态与块身份',look:'Mamba checkpoint是某位置的递归状态；Attention末块的部分K/V不是同一语义，检查requires_cow_source与实际token位置。'},
      {name:'多组共同边界',look:'细粒度组miss可缩窄全请求hit，核对完整chunk walk回收与commit keys；单组round_down不等于最终共同hit。'},
      {name:'正确性对照',look:'冷运行/完整命中/部分驱逐同形态，实际logprob、生成任务与响应终态；记录uncached tokens和TTFT，勿只看hit rate。'},
    ],
    branches:[
      {condition:'recurrent state位置高于实际hit',next:'隔离该缓存复用组合并取证，转交引擎团队。复现同模型细粒度组miss及真实state边界，不将高命中视为通过。'},
      {condition:'位置一致但输出仍变化',next:'查partial-tail/CoW、布局、数值与真实任务评测；不要仅以字符串逐字相等或命中率判定全部正确性。'},
    ],
    links:[
      {stage:'原理',title:'Mamba state与Attention末块',href:'/radar/vllm-mamba-offload-hit-boundary-state-ownership/#report-mechanism',task:'辨析cap、scan、完整walk与实际commit key位置。'},
      {stage:'公开案例',title:'#79134 作者224/256及CPU独立walk',href:'/radar/vllm-mamba-offload-hit-boundary-state-ownership/#report-evidence',task:'区分作者整链224→128与本地单scan224→192及92→80。'},
      {stage:'动手验证',title:'8场景扫描 + 2种完整walk',href:'/radar/vllm-mamba-offload-hit-boundary-state-ownership/#report-experiments',task:'切换attention、Mamba、显式load cap、SWA/DFlash。'},
      {stage:'补充反例',title:'KV请求级与物理共享所有权',href:'/radar/autoregressive-kv-cache-request-ownership-vllm-sglang/#report-mechanism',task:'区分物理前缀共享、可写尾与状态位置，各自保持owner。'},
    ],
    quiz:{context:'合成场景：更细draft组命中92，Mamba chunk16，旧load plan把state恢复到96。',question:'可以从92继续推理并声称命中正确吗？',choices:[
      {label:'可以，state96包含92以前历史。',feedback:'递归state包含96以前状态，不能从其中切出92的正确状态。'},
      {label:'不可以，必须核验合法状态边界；候选完整walk可收敛到80。',feedback:'正确。属性与窗口共同决定最终边界，不能直接用另组hit。'},
      {label:'只要输出文本仍正常，就是缓存正确。',feedback:'业务可能静默错答；要有state位置和质量对照。'},
    ],correct:1},
    boundary:'vLLM开放候选、作者RTX3080 Laptop与独立CPU fake cache，非真实H20/910验证或直接上线建议。',
  },
  {
    id:'kv-late-instruction-prefix',short:'晚到指令前缀失效',symptom:'Agent多轮续接本应复用历史，却因末尾developer/system指令变化造成长Prefill',
    question:'是消息被前移归并、真实encoder内容/末尾标记变化，还是路由到不同KV作用域？',
    first:'固定同一模型/encoder、显式template/parser、权重和实例。用脱敏同历史仅追加一条指令进行对照，分别记录归一化消息、真实token IDs、实际页边界与命中。',
    evidence:[
      {name:'消息归一化',look:'developer保留tier标识，是否inline或归并leading system；显式命名template优先，不凭模型摘要判断supports。'},
      {name:'实际渲染',look:'源message prefix≠token prefix；Jinja sentinel存在并不证明定位正确，native末尾生成标记和token差异需逐个比对。'},
      {name:'缓存作用域',look:'token IDs+位置/adapter/cache salt、路由实例和实际block/page完整性；单独比较uncached prefill与TTFT。'},
    ],
    branches:[
      {condition:'归一化system头部变化，最终token前缀缩短',next:'定位该模型/模板的实际编码器兼容性，在预生产复验新候选。禁止为缓存改变指令角色/层级。'},
      {condition:'消息看似不变，token或命中仍异常',next:'查真实renderer、末尾标记、cache身份和路由；消息保持只是第一道证据。'},
    ],
    links:[
      {stage:'原理',title:'Responses晚到developer与模板优先级',href:'/radar/sglang-responses-late-instruction-encoder-prefix-identity/#report-mechanism',task:'逐步区分归一化、实际编码器与KV查询。'},
      {stage:'公开案例',title:'#50506固定diff与15组AST',href:'/radar/sglang-responses-late-instruction-encoder-prefix-identity/#report-evidence',task:'验证当前只新增DSV4.1/Inkling，不把DSV4/V3.2误判支持。'},
      {stage:'动手验证',title:'Jinja sentinel的反例',href:'/radar/sglang-responses-late-instruction-encoder-prefix-identity/#report-experiments',task:'对比消息、合成渲染字符串、真实token及URL路由作用域。'},
      {stage:'补充反例',title:'KV Cache namespace与真实物理所有权',href:'/radar/autoregressive-kv-cache-request-ownership-vllm-sglang/#report-evidence',task:'相同token前缀还需身份及共享条件满足，不等价跨实例全命中。'},
    ],
    quiz:{context:'合成Jinja探测发现第二system sentinel存在，源码保留消息list前缀；模板实际先输出所有system。',question:'可以据此认定历史token全部命中吗？',choices:[
      {label:'可以，消息序列前缀完全相同。',feedback:'模板重排可改变实际序列；不能由消息前缀推导token前缀。'},
      {label:'不行，先比较真实render/token前缀与cache identity。',feedback:'正确。probe存在不证明位置，token与缓存页才决定真实命中。'},
      {label:'把所有developer改成user最保险。',feedback:'会改变指令层级与语义，不应以命中率换取正确性。'},
    ],correct:1},
    boundary:'开放候选15组真实消息AST和合成Jinja字符串，不是真实native模型token/生产命中率。',
  },
  {
    id:'benchmark-warm-cache-completion',short:'压测全失败/0ms',symptom:'Warm-cache benchmark 报IndexError、0ms TPOT或100%成功但输出为空',
    question:'是实际HTTP请求失败、统计无样本、流式终态缺失还是warmup没有真实效果？',
    first:'保留引擎版本、真实送出/完成/终态、失败类型及每指标有效样本数。预热请求和正式压测分开，不能把HTTP200、零填充值或成功者p99当整体SLO。',
    evidence:[
      {name:'请求人口',look:'送出数、HTTP错误、解析异常、首有效token、流式完整终态、完整业务完成，单独统计失败者。'},
      {name:'统计样本',look:'TTFT要有首有效文本等协议定义，TPOT/ITL需要后续token或实际观测；百分位空样本无值，不得标健康0。'},
      {name:'预热与基准',look:'实际cache hit、token输入、冷热条件、concurrency与版本；warmup HTTP200不能证明所需shape/缓存生效。'},
    ],
    branches:[
      {condition:'全失败触发NumPy异常或空延迟数组',next:'先还原具体请求错误和失败人口，不据统计异常归因引擎性能；无有效样本不生成延迟指标。'},
      {condition:'HTTP200但终态/输出或预热未证',next:'按接口真实语义追加负例；成功者延迟、实际请求成功率及goodput并列验收。'},
    ],
    links:[
      {stage:'原理',title:'Warm-cache错误先后与成功定义',href:'/radar/sglang-warm-cache-benchmark-all-failed-empty-percentile/#report-mechanism',task:'理解all-failed guard放在percentile前及统计人口。'},
      {stage:'公开案例',title:'8组真实HTTP/SSE回环',href:'/radar/sglang-warm-cache-benchmark-all-failed-empty-percentile/#report-evidence',task:'复核全503、仅DONE、无DONE、warmup空答和mixed结果。'},
      {stage:'动手验证',title:'基准完整性回放',href:'/radar/sglang-warm-cache-benchmark-all-failed-empty-percentile/#report-experiments',task:'判断0ms是否无样本fallback、失败率是否被成功者延迟掩盖。'},
      {stage:'补充反例',title:'vLLM 输入长度和最终成功证据',href:'/radar/vllm-benchmark-input-special-tokens-success-timeline-integrity/#report-acceptance',task:'验证实际输入长度、结束时间、服务完成和统计字段的同源。'},
    ],
    quiz:{context:'2条请求HTTP200且仅返回DONE，没有有效文本，benchmark报completed=2、TTFT=0、TPOT=0。',question:'如何判定？',choices:[
      {label:'100%成功且延迟极低，可以晋级。',feedback:'client success只是当前实现的标志，缺少首token和TPOT样本不等于业务成功。'},
      {label:'按协议检查实际业务终态/内容，有效样本缺失单列；不能宣称SLO合格。',feedback:'正确。指标fallback不是观测值，预热也要独立验收。'},
      {label:'GPU肯定挂了，直接重启。',feedback:'只能观察到该场景的响应/统计异常，尚未定位GPU根因。'},
    ],correct:1},
    boundary:'开放候选与真实CPU HTTP loopback（替代flush/sleep/tokenizer）；没有运行真实模型、缓存或生产加载。',
  },

  {
    id:'pd-draft-head-mapping',short:'投机KV读错head',symptom:'PD异构DCP且NIXL无失败，draft acceptance下降或质量异常',
    question:'target DCP分块和draft TP切head是否使用了不同region配对规则？',
    first:'固定P/D TP与DCP、target/draft模型、各cache spec的dcp_sharded、head layout、connector和权重版本；捕获region映射而非只抓NIXL failures。',
    evidence:[
      {name:'目标与draft布局',look:'DCP1 draft保留完整序列块但仍可以按TP切head，不能认为DCP不分片就完全复制。'},
      {name:'范围与握手',look:'每条实际source rank、block、head、destination offset及允许握手；同offset来自不同head是异常，DCP分片target多源可以合法。'},
      {name:'服务对照',look:'同DCP/异DCP、无draft、复制head负控；完整输出/任务正确性、每位置acceptance、端到端SLO，固定请求负载。'},
    ],
    branches:[
      {condition:'draft跨head覆盖同range或需未握手rank',next:'隔离该拓扑，在测试环境复验合法映射/明确拒绝；不能只依据零NIXL failure或提高接受率判断通过。'},
      {condition:'映射合法但接受率变化',next:'进一步查真实KV字节、block位置、权重版本、数值与采样负载，不能归因于开放PR。'},
    ],
    links:[
      {stage:'原理',title:'NIXL按region区分DCP和TP',href:'/radar/vllm-nixl-dcp-unsharded-draft-kv-rank-mapping/#report-mechanism',task:'理解dcp_sharded和pair_shards、握手范围，不混同全局拓扑。'},
      {stage:'公开案例',title:'#78514 作者GB300与实际源码CPU',href:'/radar/vllm-nixl-dcp-unsharded-draft-kv-rank-mapping/#report-evidence',task:'核对16/24→0映射错配与作者真实descriptor/acceptance，区分范围。'},
      {stage:'动手验证',title:'六种虚构metadata拓扑',href:'/radar/vllm-nixl-dcp-unsharded-draft-kv-rank-mapping/#report-experiments',task:'切换等TP异DCP、1 head复制、跨TP拒绝与合法target分片。'},
      {stage:'补充反例',title:'Mamba state位置',href:'/radar/vllm-mamba-offload-hit-boundary-state-ownership/#report-mechanism',task:'映射字节正确仍需状态位置与模型版本一致。'},
    ],
    quiz:{context:'合成D0 draft head0需要P0，旧计划向同一offset从P0与P2读取；NIXL failures均0。',question:'可以认定数据正确吗？',choices:[
      {label:'可以，传输完成且失败为零。',feedback:'成功的字节搬运不证明source head语义正确。'},
      {label:'不行，应核验region/head/block身份与正确来源，再测真实输出。',feedback:'正确。draft的TP分片与target的DCP分块不能混用。'},
      {label:'每个region必须只从一个source rank读取。',feedback:'DCP分片target多source可能是合法的不同序列块。'},
    ],correct:1},
    boundary:'开放候选固定CPU metadata与作者较早GB300实验；无用户生产、H20或昇腾实测。',
  },
  {
    id:'rdma-wr-credit-drain',short:'RDMA错误后credit泄漏',symptom:'ibv_post_send错误后P/D请求不结束，QP depth/CQ outstanding长期不回落',
    question:'已处理的每个slice是否都有明确提交或失败归属？预占credit是否按实际未提交尾部归还？',
    first:'关联同一batch、request/slice/WR、endpoint/QP、connector与实现版本，确认rc和bad_wr语义、registry/FIFO/失败列表和实际完成。',
    evidence:[
      {name:'归属闭环',look:'从pending移除的slice要么真实提交并待完成，要么返回明确错误；诊断untrack不等于业务终态。'},
      {name:'credit账本',look:'QP/CQ软件预占、已提交前缀、失败尾部及completion；部分失败时不能把在途前缀的credit也退掉。'},
      {name:'恢复证据',look:'真实provider对异常bad_wr契约、迟到CQ、防重复、endpoint drain、重试及P/D业务SLO；不要仅用日志判断。'},
    ],
    branches:[
      {condition:'NULL bad_wr后registry空，但failed列表也空、credit残留',next:'确认是否为对应classic transport源码路径，在隔离环境复验失败尾部结算；不要直接强制回收生产buffer。'},
      {condition:'合法部分提交或provider实际prefix不明',next:'保持在途所有权，核验真实completion、provider契约；不能将未知已提交状态无条件重试。'},
    ],
    links:[
      {stage:'原理',title:'Mooncake post-send错误回收账本',href:'/radar/mooncake-rdma-post-send-bad-wr-credit-leak/#report-mechanism',task:'看清credit预占、track、bad_wr、failed尾部与FIFO。'},
      {stage:'公开案例',title:'真实局部C++ 224 mock cases',href:'/radar/mooncake-rdma-post-send-bad-wr-credit-leak/#report-evidence',task:'核对16组null旧泄漏与192正常对照，越界旧路径未运行。'},
      {stage:'动手验证',title:'六种WR错误注入回放',href:'/radar/mooncake-rdma-post-send-bad-wr-credit-leak/#report-experiments',task:'切换null、合法部分失败、成功及范围外指针。'},
      {stage:'补充反例',title:'经典RDMA sparse CQ完成',href:'/radar/mooncake-rdma-sparse-completion/#report-mechanism',task:'区分实际completion和软件FIFO退休，检查最坏容量。'},
    ],
    quiz:{context:'合成3个WR中第2个返回失败，首个已真实提交。',question:'应当怎样归还QP/CQ credit？',choices:[
      {label:'三个都归零，因为post_send失败。',feedback:'第一个已提交，仍要保留其所有权等待真实completion。'},
      {label:'只归还未提交的两个；前缀完成后再减其credit。',feedback:'正确。失败返回和实际提交必须分账。'},
      {label:'只要registry为空，无需查看failed。',feedback:'旧null错误路径可能registry为空、failed也为空却credit泄漏。'},
    ],correct:1},
    boundary:'Mooncake开放候选真实局部C++ mock；非实际RNIC、完整endpoint、CQ或生产验证。',
  },

  {
    id:'pd-affinity-capacity',short:'命中率高但D rank卡住',symptom:'PD分离热门prefix命中率高，少数Decode rank本地预分配排队很长而其他rank空闲',
    question:'是实例级路由、rank级容量门、遥测延迟或绑定后的局部队列造成瓶颈？',
    first:'画清gateway→D实例→D rank controller→worker preallocation，固定模型版本/DP/EP、真实请求多轮依赖和P/D关联；逐rank核对可回收容量、完整需求、未确认reservation与实际接管。',
    evidence:[
      {name:'容量与ACK',look:'完整cold-entry预算、已锁定与可驱逐prefix页、worker snapshot时间、rank/epoch/request ID或累积ACK；TTL过期不是已完成。'},
      {name:'热点与语义',look:'每rank prefix hit/uncached、控制排队和local preallocation、head年龄、spill、EP barrier，实例平均水位不替代具体rank。'},
      {name:'端到端',look:'同会话同负载完整请求与失败人口、TTFT/TPOT、合格goodput和card-hours；合成TTFT proxy和论文H200数据不可代替现场。'},
    ],
    branches:[
      {condition:'优选rank耗尽、其他rank有空间',next:'在隔离回放比较容量门、有限亲和、aged spill/队首保护，保证完整预算和正确ACK；先确认AIGW是否能控制rank而非仅实例。'},
      {condition:'报告陈旧、reservation过期或身份错配',next:'先修账本与真实终态，保守拒绝未知容量。不能凭TTL释放后free增大立即扩大准入。'},
    ],
    links:[
      {stage:'原理',title:'EvoDP rank容量与prefix affinity',href:'/radar/evodp-capacity-prefix-affinity-rank-admission/#report-mechanism',task:'理解完整预算、top-K与队首单目标，区分论文累积ACK和Go helper。'},
      {stage:'公开案例',title:'H200论文与本地Go模拟24场景',href:'/radar/evodp-capacity-prefix-affinity-rank-admission/#report-evidence',task:'读默认结果、高压seed、慢telemetry和TTL反例。'},
      {stage:'动手验证',title:'24组同trace+6账本情景',href:'/radar/evodp-capacity-prefix-affinity-rank-admission/#report-experiments',task:'切换K、spill、遥测周期与无ACK/错误ACK场景。'},
      {stage:'补充反例',title:'Goodput与完整请求分母',href:'/labs/goodput/',task:'明确达标工作量，拒绝用cache命中或单一p99代替。'},
    ],
    quiz:{context:'假设A rank报告容量100，r1预留80但未确认，TTL后helper报告free100，r1可能仍活跃。',question:'此时可直接放第二个80请求吗？',choices:[
      {label:'可以，TTL已经过期，所以容量释放。',feedback:'TTL并非真实完成或worker计入证明；可能形成160需求。'},
      {label:'不行，先确认实际占用和正确rank/epoch的ACK或终态。',feedback:'正确。账本交接与保守准入是前置独立门。'},
      {label:'高prefix命中时可以从完整需求扣掉预测命中。',feedback:'可回收页中的prefix锁定同样占用容量，预测命中不能当免费空间。'},
    ],correct:1},
    boundary:'论文作者实际40 H200与独立Go合成trace分列，开放helper未集成，非用户AIGW/生产改动建议。',
  },
  {
    id:'mtp-draft-weight-ready',short:'MTP接受率0与权重完整性',symptom:'模型服务启动后目标模型可生成，但原生MTP draft acceptance长时间为零或输出异常',
    question:'checkpoint实际包含完整draft权重、融合分片和有效重载代际吗？',
    first:'确认模型是否原生MTP、引擎实际draft加载路径、checkpoint/export版本、量化和TP/PP，检查实际registered primary weights、加载与融合expert parts；不要只依赖config。',
    evidence:[
      {name:'制品身份',look:'固定checkpoint index、实际mtp keys、量化与共享embedding/head，config 声明不证明权重内容。'},
      {name:'实际完整性',look:'loaded/incomplete及QKV/expert分片、实际可写storage、完整与partial加载区别；dirty write必须使valid失效。'},
      {name:'业务证据',look:'真实draft/target版本、位置acceptance、完整任务输出、TTFT/TPOT及goodput，固定负载；不同算法与硬件分开。'},
    ],
    branches:[
      {condition:'全量加载缺fc或融合分片',next:'拒绝候选，补齐正确制品/量化导出或按配置独立关闭投机复验，不把开放PR当线上自动修复。'},
      {condition:'合法target-only在线更新且旧draft有效',next:'验证未触碰MTP、旧版本/共享权重及实际生成质量。部分MTP或异常写入后不得仅依赖旧valid。'},
    ],
    links:[
      {stage:'原理',title:'Qwen MTP完整加载与代际状态',href:'/radar/sglang-qwen-mtp-full-load-readiness-shard-coverage/#report-mechanism',task:'区分required、loaded、incomplete、valid和partial loader。'},
      {stage:'公开案例',title:'#62556 W7900 与实际Qwen3.5 AST',href:'/radar/sglang-qwen-mtp-full-load-readiness-shard-coverage/#report-evidence',task:'作者剥离mtp keys旧accept0%; CPU fake param缺q/expert负控。'},
      {stage:'动手验证',title:'12组加载及重载状态机',href:'/radar/sglang-qwen-mtp-full-load-readiness-shard-coverage/#report-experiments',task:'切换缺失fc、缺q、dirty reload及合法target-only。'},
      {stage:'补充反例',title:'投机draft KV语义head错误',href:'/radar/vllm-nixl-dcp-unsharded-draft-kv-rank-mapping/#report-mechanism',task:'权重齐套也不代表缓存/传输正确；核实实际算法链路。'},
    ],
    quiz:{context:'fake MTP qkv参数已经收到K和V，但Q shard缺失；目标模型仍可生成。',question:'可否从模型Ready和loaded qkv key推断draft完整？',choices:[
      {label:'可以，qkv key存在即可。',feedback:'融合parameter必须验证每个真实shard的加载集合。'},
      {label:'不行，必须确认q/k/v全部到位和真实draft输出。',feedback:'正确；状态机缺失时应拒绝全量加载。'},
      {label:'接受率0一定是MTP权重缺失。',feedback:'还有采样、draft KV错配、模型版本与算法等其它因素。'},
    ],correct:1},
    boundary:'开放候选、作者W7900和局部fake Qwen3.5 params；未证用户H20/910真实量化及服务效果。',
  },


  {
    id:'pp-activation-wire-contract',short:'PP激活静默错位',symptom:'TP+PP两端通信正常，但新模型或版本上线后出现NaN、乱码、数值偏差或异步接收异常',
    question:'PP每层间传递的激活与残差，是否具有一致的key、dtype、row shape、SP顺序和实际逻辑token数？',
    first:'冻结实际模型checkpoint、TP/PP/PCP/SP、引擎和加速库版本。对同一受控请求记录各PP stage的输入输出元数据和真实token数，先排除模型/模板/量化差异，再比较PP1与PP2对应输出。不要用NCCL/HCCL完成或Pod Ready替代模型语义。',
    evidence:[
      {name:'启动时schema',look:'检查完整PP column的每个tensor名、dtype、每token形状和SP key顺序；集合相同不代表有序通信一致。区分模型实际schema与预分配缓冲。'},
      {name:'发送与接收',look:'分别看logical tokens、graph padded rows、SP分片行、PCP local count及重建后rows；不能只核TP各rank的平均token数。通信成功不能排除隐式cast、广播或旧缓冲残留。'},
      {name:'业务与性能',look:'同一制品、请求、采样和目标设备比较PP1/PP2 token/logprobs、任务完整终态、最坏形态和错误传播；FP32 residual扩容的实际峰值显存、TPOT/TTFT另测。'},
    ],
    branches:[
      {condition:'schema、SP顺序、rank token数或接收后dtype/rows不一致',next:'拒绝升级证据，定位发送/重建/接收复制边界，使用同一受控样本的负控验证一致拒绝并将错误传给下游。保留仍可用旧版本。'},
      {condition:'所有元数据一致但真实输出或SLO仍不一致',next:'元数据是必要条件而非充分条件；补齐实际模型输出对照、数值容差、通信和资源峰值。特别保留PP1/PP2及FP32 residual对照。'},
    ],
    links:[
      {stage:'原理',title:'PP激活线协议：加载、发送、接收三道校验',href:'/radar/ascend-pp-intermediate-tensor-wire-validation/#report-mechanism',task:'区分PP传递activation与P/D传递KV、TP归约与PCP本地token重建。'},
      {stage:'公开案例',title:'vLLM-Ascend #26613 CPU/Gloo和候选边界',href:'/radar/ascend-pp-intermediate-tensor-wire-validation/#report-evidence',task:'核对作者真实CPU/Gloo、本站局部AST及待验的A3/A5实际NPU结果。'},
      {stage:'动手验证',title:'SP顺序、平均值陷阱与FP32缓冲算例',href:'/radar/ascend-pp-intermediate-tensor-wire-validation/#report-experiments',task:'切换局部与全组逻辑token、SP/PCP和dtype；比较单个buffer的额外128MiB而非整卡。'},
      {stage:'补充反例',title:'PP NVLink local probe与collective顺序',href:'/radar/sglang-pp-nvlink-collective-order-local-probe-failure/#report-mechanism',task:'区别通信调用序号错位导致卡住与通信完成后激活语义不匹配。'},
    ],
    quiz:{context:'教学：TP rank A/B期望各收到312行，实际分别306/318，平均仍312；PP接收端persistent buffer可复制，HCCL返回成功。',question:'是否已经证明两端激活一致？',choices:[
      {label:'是，平均token数和HCCL均正常。',feedback:'平均掩盖两个rank各自错误；通信状态只证明传输调用，未证明真实激活行归属。'},
      {label:'否，核对每rank的逻辑数、完整schema及重建后实际语义，再做模型输出对照。',feedback:'正确。全组一致性需要逐rank或零方差证据，且元数据通过仍需真实输出。'},
      {label:'否，因此肯定是RDMA网络故障。',feedback:'这是激活线协议和模型语义的负例，不能直接把错误归因于网络。'},
    ],correct:1},
    boundary:'vLLM-Ascend #26613开放候选；固定vLLM v0.36.0 CPU元数据/AST与作者Gloo均不证明目标H20/910、真实HCCL、Step5输出或服务性能，不能直接套用生产配置。',
  },


  {
    id:'loop-kv-topology-capacity',short:'循环层KV与拓扑',symptom:'小参数循环模型首启报KV容量不足，或长上下文设置下模型Ready但输出/投机状态异常。',
    question:'模型的物理权重层、实际逻辑执行步、每轮KV槽、实际engine topology以及draft捕获位置是否对齐？',
    first:'固定模型/权重、量化和KV精度、引擎实际版本、并行拓扑；检查原生实现是否有独立逻辑注意力索引。记录真实每rank的KV pool、驻留参数及峰值；声明最大上下文不能代替实际分配。',
    evidence:[
      {name:'物理与逻辑层口径',look:'对照checkpoint完整物理层和loop次数，实际每轮cache索引映射是否冲突；区分shared weights、不同hidden、逻辑attention层以及外部引擎管理KV。'},
      {name:'每rank资源与拓扑',look:'按实际KV heads、head_dim、logical layers、dtype及真实每rank布局核算；原生PP/TP断言先验合法，FP8权重不是FP8 KV；用实际设备余量和并发峰值独立验收。'},
      {name:'业务输出与draft',look:'不同上下文/loop配置的真实输出、完整终态及质量；draft捕获逻辑层和对应前后边界、采样、tokenizer、接受率与SLO。不能只看命中率、短输出或Ready。'},
    ],
    branches:[
      {condition:'同一物理层的两个循环写入同一个KV索引，或规划层数少于逻辑访问数',next:'拒绝候选，固定源代码复验cache身份和实际分配；明确是否是HF本地还是外部engine管理的paged KV，不能盲目增加cache容量掩盖串槽。'},
      {condition:'索引正确，但原生拓扑被拒或长上下文真实余量不足',next:'保留旧服务，在已授权隔离环境选择静态合法的目标拓扑及容量边界，做同制品的真实生成、显存和SLO；不套用TP8PP2默认模板。'},
    ],
    links:[
      {stage:'原理',title:'循环层复用与每轮KV：Nanbeige 22→44',href:'/radar/nanbeige43-loop-kv-slot-physical-logical-capacity-contract/#report-mechanism',task:'区分权重一次驻留、每轮生成的不同KV、实际逻辑索引及DFlash2 target capture。'},
      {stage:'公开案例',title:'HF #11 作者RTX PRO6000缓存开关',href:'/radar/nanbeige43-loop-kv-slot-physical-logical-capacity-contract/#report-evidence',task:'了解修正后的cache=false重算与cache=true对照，样本量和GPU条件，不泛化111.6倍。'},
      {stage:'动手验证',title:'固定源CPU循环槽及容量互动',href:'/radar/nanbeige43-loop-kv-slot-physical-logical-capacity-contract/#report-experiments',task:'比较旧索引碰撞、新44槽、native TP/PP和512Ki/FP8理论量。'},
      {stage:'补充反例',title:'Dory2.0：不同循环结构的KV与GDP状态',href:'/radar/dory2-elastic-loop-serving-contract/#report-mechanism',task:'不要用Nanbeige全轮独立KV规则概括所有循环模型，具体模型另查cache策略。'},
    ],
    quiz:{context:'教学：Nanbeige4.3-3B固定22物理层、2循环、8KV heads/128、BF16。规划器据22层计算512Ki上下文44GiB，同时把模型部署为SGLang v1.0.1 TP8PP2。',question:'此资源与拓扑能否直接准出？',choices:[
      {label:'能。只存22层权重，所以KV也只需要22层。',feedback:'权重共享不意味着不同循环的KV值或槽共享；总KV应按44逻辑层估计。'},
      {label:'不能。44层全模型理想KV88GiB；原生仅PP1，还要验证实际每rank分片与峰值。',feedback:'正确。两个独立门：正确索引/容量和合法拓扑。理论全模型88GiB不能直接视为单rank占用。'},
      {label:'直接启用FP8权重就等于44逻辑层KV降一半。',feedback:'权重与KV精度独立；FP8 KV理想44GiB仍需实际支持、scale及其它资源。'},
    ],correct:1},
    boundary:'固定HF旧/新源码、SGLang v1.0.1静态门及CPU替身，作者RTX PRO6000 cache开关独立；真实H20/910、模型/DFlash2、生产SLO仍待验证。',
  },


  {
    id:'tepd-stale-embedding-409',short:'TEPD缓存预测过期',symptom:'外部Router跳过E编码，P在真实KV命中下降或SWA replay时缺少图片embedding。',
    question:'缓存预测、实际有效prefix和需要的媒体span、实际E接收与结构化重试是否一致？',
    first:'固定T/E/P/D的制品、协议、token/媒体身份和路由决定。对同一次自有合成请求读取实际L1/host hit、replay窗口、已派发encoder项及接收完成，保留所有失败/重试分母。不要因预测命中直接放行。',
    evidence:[
      {name:'Token和媒体身份',look:'核对input_ids、排序后canonical item_index、inclusive span、可信hash与预处理版本；不得凭hash声称真实embedding可用。'},
      {name:'实际覆盖和数据接收',look:'核对prefix_len+host_hit_length、replay窗口及所有必要媒体是否实到；pending不能被当完成，最后admission需独立重新检查。'},
      {name:'完整终态与恢复',look:'保留409的missing indices、实际prefix、replay、seq_len、E选择性重试和D完整终态；核对实际lease/传输结算、P/D版本和真实端到端SLO。'},
    ],
    branches:[
      {condition:'外部预测全命中，但实际窗口覆盖到一个尚无embedding的媒体',next:'拒绝当前准入，按实际协议核对缺失index、选择性重试资格；不可默默用空embedding或事后拼接成功率。'},
      {condition:'实际窗口不需要媒体或全部必要embedding真实完成',next:'仍需验证token/hash身份、确切资源终态、真实D输出及服务性能。不要把快速拒绝和重试代价隐藏。'},
    ],
    links:[
      {stage:'原理',title:'SGLang TEPD选择性encoder与真实缓存窗口',href:'/radar/sglang-tepd-selective-encoder-stale-kv-miss-contract/#report-mechanism',task:'区分T/E/P/D与控制面，caller metadata、真实prefix/replay和接收三门。'},
      {stage:'公开案例',title:'三个公开Draft及另一H200 EPD候选的证据边界',href:'/radar/sglang-tepd-selective-encoder-stale-kv-miss-contract/#report-evidence',task:'作者H100组合声明、HF单测与真实部署不同，不能借另一PR H200指标。'},
      {stage:'动手验证',title:'窗口边界与409选择性重试',href:'/radar/sglang-tepd-selective-encoder-stale-kv-miss-contract/#report-experiments',task:'比较L256/R128与L257的inclusive媒体边缘，初次/最后异步拒绝。'},
      {stage:'补充反例',title:'Cloudflare cache-first TEPD服务架构',href:'/radar/cloudflare-tepd-cache-first-serving/#report-mechanism',task:'理解不同阶段解耦的收益，不能把另一实现的协议和测量直接套用。'},
    ],
    quiz:{context:'假设媒体span=[127,128]，P实际prefix=256、replay=128、序列400。Router判断items=[]，媒体embedding缺失。',question:'可以直接进入P/D生成吗？',choices:[
      {label:'可以，128小于256，图片在缓存前缀。',feedback:'SWA replay从128开始，inclusive媒体end=128仍重叠，不能跳过实际所需embedding。'},
      {label:'不可直接准入；确认缺失、按结构化409或已有协议重试，再核完整业务。',feedback:'正确。最后的有效窗口必须用实际媒体证据，不是外部预测。'},
      {label:'把错误409转为HTTP200空响应可保持SLO。',feedback:'明确失败也是请求分母的一部分，不能伪装成完整成功。'},
    ],correct:1},
    boundary:'2026-12-31凌晨开放draft #63324/25/26，PP仍限制1、language-only，固定局部AST与作者H100声明非正式版本或用户H20/910实际验证。',
  },


  {
    id:'kv-residency-event-privacy',short:'驻留事件与脱敏',symptom:'外部KV-aware Router要使用驻留事件，但脱敏后cache树快照失败或仍可见请求元数据。',
    question:'真实live/replay/snapshot字段、hash连续路径、owner/media/copy和canonical身份是否分别被验证？',
    first:'固定publisher实际版本、format、residency_only、cursor和publisher id。仅用授权的虚构请求，核对三类消息实际字段及owner/medium；确认外部Router未把缓存预测当真实KV可用，不对生产注入故障或私有内容。',
    evidence:[
      {name:'字段与作用域',look:'真实live/replay/snapshot编码；token_ids/session_id/mm_routing_spans应按配置剥离，但cache_salt/request_cache_salt及hash仍可见。default快照本就丢session，不代表整个链路脱敏。'},
      {name:'驻留与恢复',look:'分清当前publisher/cursor、按medium/owner的copy、删除中间块时后块parent和根路径。真实replay/snapshot覆盖及实际请求连续前缀须独立核验。'},
      {name:'身份与业务',look:'可信caller hash、modality、实际内容/预处理/模型与namespace一致；对真实P prefix/replay/embedding及D完整输出、失败分母、回退独立验收。'},
    ],
    branches:[
      {condition:'live/replay仍有原始字段，或消费者未按版本与cursor恢复',next:'拒绝当前配置的脱敏/正确性结论，限制外部消费，核对实际消息编码和合法format。使用合成负控改造/验收，不把关闭一条路径当全部解决。'},
      {condition:'禁止字段均省略，但仍有opaque hash、namespace或已删除parent的后块',next:'保留独立隐私审查和实际前缀可读、媒体身份及真实业务的门。不能把字段脱敏认定匿名、ZDR或cache命中真实。'},
    ],
    links:[
      {stage:'原理',title:'SGLang residency-only 双重strip与canonical身份',href:'/radar/sglang-tepd-kv-residency-only-canonical-mm-hash-contract/#report-mechanism',task:'区分live/replay/snapshot、hash保留以及caller信任、processor fingerprint。'},
      {stage:'公开案例',title:'固定源码真实CPU ZMQ与msgspec回环',href:'/radar/sglang-tepd-kv-residency-only-canonical-mm-hash-contract/#report-evidence',task:'比较default/dynamo及开关、default snapshot的session本就省略和旧base拒绝。'},
      {stage:'动手验证',title:'事件字段与复制/删除中块',href:'/radar/sglang-tepd-kv-residency-only-canonical-mm-hash-contract/#report-experiments',task:'切换live/replay/snapshot、medium和parent，观察same hash多copy及实际缺失。'},
      {stage:'补充反例',title:'KV Router snapshot gap/cursor恢复',href:'/radar/sglang-router-kv-snapshot-gap-repair-cursor-contract/#report-mechanism',task:'真实publisher序号/快照恢复仍需要完整一致路径，事件字段剥离不能解决消息丢失。'},
    ],
    quiz:{context:'教学：开启residency-only后默认snapshot不含session，仍有block 10和30，30的parent=20已被移除；Router打算直接按三块连续前缀命中。',question:'是否能认定整个系统已经ZDR且三块KV可用？',choices:[
      {label:'是，snapshot没有session就证明了。',feedback:'旧default snapshot本来也没有session，live/replay/token/spans和namespace须独立检查。'},
      {label:'否。必须检查实际三条消息路径、所有字段、parent连续性与真实P/KV命中。',feedback:'正确。保留hash/namespace不等于匿名，后块存在不证实被移除的中块。'},
      {label:'hash保留说明没有任何脱敏作用。',feedback:'实际剥离原始token等有明确范围的保护，但不是全部数据零留存或真实KV保证。'},
    ],correct:1},
    boundary:'#63327开放draft；实际局部CPU inproc ZMQ/身份函数与作者声明均非真实Router、GPU/NPU或生产企业合规验证。',
  },


  {
    id:'mrv2-mixed-seq-lens',short:'投机拒绝后混合批越界',symptom:'Ascend MRV2 的PD Decode节点局部Prefill或混合批次出现507035、非法KV gather或异步投机后失败。',
    question:'是真正混合批的Host/Device长度几何分歧，还是既有同步、Wo布局、页表或其他kernel故障？',
    first:'先记录实际engine版本/后端/NPU型号、DSpark及async、kv_role/connector、PP同步与decoder_append_prefill。只从已授权的脱敏trace或隔离合成回放收集真实请求相位、拒绝数及Host/Device长度；不能由507035单独归因或在生产注入非法gather。',
    evidence:[
      {name:'触发条件',look:'区分真实>=2-token局部Prefill、单token prompt尾巴与纯Decode；是否有效混合、FlashMLA后端、DSpark/async、非colocated且每步同步确实跳过。记录PP已有同步状态。'},
      {name:'两份长度与页几何',look:'同批request顺序、有效query boundaries、拒绝后设备准确length与Host乐观length；固定SWA窗口、压缩比、page rows、block-table owner、gather范围及segment分配。相同页数不能证明相同范围。'},
      {name:'独立故障与业务终态',look:'验证真实Prefill的Wo权重布局、profile workspace与KV fallback，不用候选#29528覆盖独立#29529；同模型/版本/负载完整成功、输出正确性、D2H次数、TPOT/ITL和回滚。'},
    ],
    branches:[
      {condition:'真正混合 + skip + 拒绝造成Host/Device范围不同，且证据对应故障批次',next:'在目标NPU隔离验证候选定向D2H，先测纯D/1-token尾巴负控与已有同步、再真实mixed及远端KV回退。检查范围、设备错误、输出终态和性能，不直接上线draft。'},
      {condition:'仅纯Decode/尾巴，或已有同步，或长度几何一致，或证据缺失',next:'不把所有507035归因于#29528。核对Wo和workspace、页表/owner、request顺序、设备与版本；若缺真实批次证据标无法归因，不用零新增D2H证明修复。'},
    ],
    links:[
      {stage:'原理',title:'MRV2 乐观Host长度与准确NPU长度',href:'/radar/ascend-mrv2-flashmla-mixed-seq-lens-sync-contract/#report-mechanism',task:'切换有效批相、角色与PP已有同步，比较真正mixed的定向D2H。'},
      {stage:'公开案例',title:'#29528 固定源码与507035报告',href:'/radar/ascend-mrv2-flashmla-mixed-seq-lens-sync-contract/#report-evidence',task:'区分作者Windows静态检查、本站CPU谓词及未运行的实际950 NPU。'},
      {stage:'动手验证',title:'目标NPU matched负载验收矩阵',href:'/radar/ascend-mrv2-flashmla-mixed-seq-lens-sync-contract/#report-experiments',task:'同配置构造纯D、1-token尾巴、真P+拒绝和KV失败回退；记录业务终态与同步成本。'},
      {stage:'补充反例',title:'PCP ring rollback：checksum都对仍可能读旧状态',href:'/radar/vllm-dsv41-pcp-ring-rollback-contract/#report-mechanism',task:'独立核对页表位置、请求归属和rollback；不要从相同页数/校验和推断范围正确。'},
    ],
    quiz:{context:'同一真实混合批，GPU/NPU准确decode length=255而Host乐观=256。教学window128、page64下Host SWA 2页，device按准确范围需要3页。两个请求都有完整block-table条目。',question:'仅增加Host长度或看到更多KV页就能证明安全了吗？',choices:[
      {label:'可以，Host长度更大一定分配更多页。',feedback:'反例恰好是2页对3页，起始位置也随长度变化；乐观上界不等价gather几何上界。'},
      {label:'不能。先固定真实mixed/skip并核两份范围；再验证有针对性的同步和负控。',feedback:'正确。相位与版本命中才是额外D2H的边界，真实设备几何、完整输出及性能还须验收。'},
      {label:'所有decode都强制D2H即可直接上线。',feedback:'不能据此推广。纯D和1-token尾巴无需候选额外D2H，且真实NPU、Wo布局和生产性能仍待验。'},
    ],correct:1},
    boundary:'#29528仅开放draft。固定CPU实际AST/host range循环不是NPU kernel复现；作者950混合批验证待补，未证明H20/910或线上修复。',
  },


  {
    id:'pid1-runtime-exit',short:'引擎崩溃却 Completed',symptom:'Scheduler/worker崩溃后容器显示Completed或仍Running，网关却无完整输出；外层runtime仍存活或重启策略未触发。',
    question:'故障发生后，子引擎退出、PID 1状态、Kubelet重启和业务恢复是否沿真实进程边界一致？',
    first:'先留存实际进程树、容器入口、engine与runtime版本、故障证据、容器lastState.terminated、exitCode/reason/signal、restartCount、Pod事件及网关完整流终态。不要在生产向PID 1或任意进程主动发送信号。',
    evidence:[
      {name:'故障与进程边界',look:'确认scheduler实际崩溃及调用线程；识别引擎是否PID 1、runtime是否另有父进程；区分普通SIGKILL的子进程返回−9与PID1自发信号返回，不能只看OOM字样猜测。'},
      {name:'退出码传播与策略',look:'同一容器ID的子进程wait原始状态、runtime终态映射、Kubelet容器终态、restartPolicy及实际控制器。显式debug成功0与故障默认非0分别验证；后台线程退场不是父进程退出。'},
      {name:'恢复而非重启',look:'核对子资源和RDMA/GPU持有者回收、探针和路由摘挂、warmup后首请求TTFT、完整stream终态和连续成功率；固定负载版本，与正常停止和原始故障两组负控比较。'},
    ],
    branches:[
      {condition:'故障后旧路径PID1退出0或后台线程结束而父仍活；容器/子引擎证据一致',next:'优先在隔离复现验证失败码与候选#63331，另测实际runtime转译/吞码；OnFailure是否重启、Always是否能正常重启及业务是否恢复均独立验收。'},
      {condition:'非PID1或退出码已非0，依然无业务恢复；或者父进程身份不明',next:'不要把Completed或Running概括为PID1 bug。检查runtime重试、探针、控制器、CrashLoop/backoff、资源回收与AIGW路由；没有链路证据标无法归因。'},
    ],
    links:[
      {stage:'原理',title:'PID1信号与sys.exit后台线程差异',href:'/radar/sglang-container-pid1-crash-exit-status-contract/#report-mechanism',task:'实验切换PID1/普通进程、主/后台、restartPolicy，观察退出边界。'},
      {stage:'公开案例',title:'#63331与#59843的固定源码和真实隔离验证',href:'/radar/sglang-container-pid1-crash-exit-status-contract/#report-evidence',task:'核20次真实Linux子进程与6组mock；99仅为实验哨兵。'},
      {stage:'动手验证',title:'runtime和K8s业务端到端验收',href:'/radar/sglang-container-pid1-crash-exit-status-contract/#report-experiments',task:'同镜像隔离环境记录engine→runtime→Kubelet→AIGW→完整请求终态。'},
      {stage:'补充反例',title:'PP关停投票：局部退场不等于所有rank退出',href:'/radar/sglang-paused-pp-dp-shutdown-vote-liveness/#report-mechanism',task:'独立核对全部rank、等待条件与资源释放，不能用容器非0代替集群收敛证据。'},
    ],
    quiz:{context:'引擎在后台线程处理故障，容器PID1旧sys.exit(0)路径只结束该线程，runtime仍Running。探针绿，但AIGW已无法拿到完整流式响应。',question:'只把restartPolicy改成Always就能证明故障会恢复吗？',choices:[
      {label:'可以，Always会对仍Running的父进程自动重启。',feedback:'Always针对容器终止后的重启；父仍活时不会仅因子线程退出而触发该策略。'},
      {label:'不可以。先核父进程是否退出、子状态传播，再测控制器和业务终态。',feedback:'正确。PID1、外层runtime、Kubelet策略、资源回收与重挂业务是独立证据层。'},
      {label:'容器退出非0就可以认定业务已经恢复。',feedback:'非0是退出语义，不是恢复证明；还要验证重启、资源、warmup、摘挂流量与完整成功。'},
    ],correct:1},
    boundary:'#63331为公开候选；本站真实Linux隔离PID namespace及普通进程试验不是用户xruntime、K8s集群或GPU试验。未证明修复在H20/910或生产环境可用。',
  },


  {
    id:'pd-commit-swa-step-wall',short:'P/D 接管后 step 抖动',symptom:'KV传输已齐、D端首token交接成功，但大量P侧请求同时完成时D端scheduler step wall / ITL抖动或吞吐下降。',
    question:'是metadata commit的CPU复制、窗口retirement的mapping clear、其他Host/GPU等待，还是负载和统计分母变化？',
    first:'先固定同引擎commit、P/D后端、模型量化、TP/PP、真实请求mix和并发，按同一attempt、scheduler step和请求终态对齐P完成→metadata ready→D入批与SWA退页。不把传输完成/首token成功等同于持续业务成功；只用隔离或已授权脱敏trace。',
    evidence:[
      {name:'metadata身份与路径',look:'每step完成transfer数、普通/投机/logprob/sampling mask/fake/rebootstrap/callback及原buffer类型；room预期/实际、get_buf clone调用与实际CPU开销、output/cache字段及callback tail owner。room0/错room应拒绝、receiver清理。'},
      {name:'SWA映射可见性',look:'每step退休段数、page size、stock/继承/override、per-request ring、组中read/set/clear/full free、page rep视图生命周期；核映射、返回页ID、owner与完整资源回收。少clear不能证明新映射没被误清。'},
      {name:'同负载配对服务',look:'先配对旧版本，单独验证scalar、单独defer、组合验证；记录scheduler Host wall、设备时间线/launch与等待、P/D queue、TTFT/TPOT/p99 ITL、完整请求与goodput；分别测慢路径和无中途barrier的负控。'},
    ],
    branches:[
      {condition:'同step确认大量transfer commit或retirement，存在匹配fast path或可合并clear',next:'在隔离源码/目标设备做两项独立的单变量实验；通过room、callback、page mapping、ring和view不变性负控后，才结合匹配负载验证端到端。'},
      {condition:'没有对应的commit/retirement证据；或局部次数下降但step wall/业务未改善',next:'保留旧基线；检查CPU调度、设备等待、跨机通信、DP/TP rendezvous、缓存失效或负载统计口径。证据不足标无法归因，不以局部计数直接放量。'},
    ],
    links:[
      {stage:'原理',title:'#63330 两项独立优化的真实源码分叉',href:'/radar/sglang-pd-scalar-metadata-deferred-swa-retirement-contract/#report-mechanism',task:'切换7个条件、room、mask buffer与SWA barrier，观察clone和映射清理。'},
      {stage:'公开案例',title:'768对照与90组退页、36组caller证据',href:'/radar/sglang-pd-scalar-metadata-deferred-swa-retirement-contract/#report-evidence',task:'核对真正的CPU桥数据与非法view变化反例，区分作者测试与未运行GPU。'},
      {stage:'动手验证',title:'P/D metadata / SWA 单变量验收矩阵',href:'/radar/sglang-pd-scalar-metadata-deferred-swa-retirement-contract/#report-experiments',task:'分别开关两项候选，匹配流量、完整输出、tail owner及p99，再比较业务goodput。'},
      {stage:'补充反例',title:'设备算子快而step wall反而慢',href:'/radar/vllm-ascend-qwen3-fusion-fia-regression/#report-evidence',task:'区分局部launch/clone、设备累计耗时、真实wall与合格服务吞吐；不能直接相减归因。'},
    ],
    quiz:{context:'同一个教学step内4个SWA退休段，候选从4次clear合并到1次；普通请求10次clone变0，room身份正确。目标H20/910端到端尚未测。',question:'是否可以由这两个数直接推断D侧吞吐提高4倍并上线？',choices:[
      {label:'可以，clear次数减少4倍，所以服务吞吐至少4倍。',feedback:'调用次数不是耗时，CPU桥没有设备时间、交接排队和服务分母；不能推断4倍吞吐。'},
      {label:'不可以。先独立校验各自正确性与适用条件，再做目标硬件matched负载的完整业务验收。',feedback:'正确。标量快路径与延迟映射清理各有边界，单项与组合收益分开、错误码和终态也必须保留。'},
      {label:'只要mapping总页数相同，就可允许组内任意修改排队view。',feedback:'反例：旧清full4–7，延迟后非法修改view导致清full8–11，页数相同而owner不同。必须保持view不变到flush。'},
    ],correct:1},
    boundary:'#63330仍开放；真实Python AST+NumPy合成桥不是torch/CUDA/NPU性能测试，未证明实际metadata slot并发、H20/910吞吐或生产修复。',
  },


  {
    id:'pd-ipv6-bootstrap-control',short:'P/D 查不到 DP rank',symptom:'P/D双实例都Ready，但D迟迟查不到本次bootstrap room的P端DP rank，P侧可能在数分钟后超时，实际KV传输尚未发起。',
    question:'是bootstrap HTTP authority或注册/query条件失效，还是已完成控制面配对后才出现的数据面故障？',
    first:'先固定engine commit、P/D后端、DP/TP/PP及CP角色。沿同一room/attempt检查实际bootstrap_host/port、P的最终HTTP authority、register日志和D query结果；判断是否真的需要动态注册，再区分传输未发起、传输失败和业务终态。不要通过改hostNetwork或拉长超时掩盖身份/地址错误。',
    evidence:[
      {name:'地址与动态DP条件',look:'同一请求的host原始字符串、端口、P/D实际authority（脱敏）、IPv4/IPv6括号、网络namespace/地址来源；DP>1、未给显式P rank、非dummy且非follow或force query才需要动态注册。fake None不是无效网络请求。'},
      {name:'控制面room与时钟',look:'P register是否调用、HTTP是否成功、同room/attempt的rank和D query返回；排除历史room污染、follow派发冲突、dummy CP、不同版本。单次HTTP timeout与bootstrap时钟独立，不把query空一概当错。'},
      {name:'数据面与服务终态',look:'控制配对后再看实际transfer启动/完成、真实Mooncake/NIXL/TCP/RDMA后端、实际NIC/GID及路由；完整stream、TTFT/TPOT、timeout/abort、资源回收和回滚独立验证。'},
    ],
    branches:[
      {condition:'需要动态注册，P authority格式错误或register未到达，D确实查不到同room的rank',next:'隔离环境复核固定候选#63337；以IPv4、已括号IPv6、裸IPv6或明确非必需分支作配对负控。先修正/验证控制面再逐步验证真实KV数据面与服务，不能直接判RDMA故障。'},
      {condition:'非动态注册分支、follow独立冲突，或room→rank已确认但数据/业务仍卡住',next:'按实际策略与对端身份核查；控制面成功不代表数据面成功。再查NIC、路由、连接器、传输回执和资源/完整流；缺同room证据标无法归因。'},
    ],
    links:[
      {stage:'原理',title:'#63337 IPv6地址、HTTP authority与DP rank条件',href:'/radar/sglang-pd-ipv6-bootstrap-dp-rank-control-plane-contract/#report-mechanism',task:'切换裸/括号IPv6、DP规模、显式rank、follow/force和dummy，分辨控制面是否注册。'},
      {stage:'公开案例',title:'198个真实本地HTTP场景、33组地址格式',href:'/radar/sglang-pd-ipv6-bootstrap-dp-rank-control-plane-contract/#report-evidence',task:'看仅旧裸IPv6 3次注册失败；HTTPX桥与原requests、作者测试和生产网络的边界。'},
      {stage:'动手验证',title:'IPv6 Bootstrap控制面、数据面端到端验收矩阵',href:'/radar/sglang-pd-ipv6-bootstrap-dp-rank-control-plane-contract/#report-experiments',task:'隔离环境记录同room/attempt、实际注册、查询、KV开始/完成与完整业务恢复。'},
      {stage:'补充反例',title:'RDMA、hostNetwork与跨机数据路径',href:'/radar/multinode-inference-rdma-hostnetwork-transport/#report-mechanism',task:'区分宿主机物理NIC与Pod网络命名空间，控制HTTP成功不证明RDMA路径已建立。'},
    ],
    quiz:{context:'P/D两端Ready，DP2、round_robin、未显式P rank、非dummy；P把裸IPv6 ::1 拼成 ::1:8998 并记录register失败，D同room query为空，尚无KV传输发起记录。',question:'当前最合理的下一步是什么？',choices:[
      {label:'直接增加bootstrap timeout到600秒或开启hostNetwork。',feedback:'等待更久或改变Pod网络不会主动修正有歧义的HTTP authority，且生产变更需要独立证据。'},
      {label:'先在隔离复核地址和真实register/query；随后再验证实际KV数据路径及业务终态。',feedback:'正确。此分支需动态rank，先找到控制面断点，不能从未发起传输推断RDMA故障。'},
      {label:'如果其他DP1请求query也为空，就能确认同样的故障。',feedback:'DP1等非必需动态注册分支查询为空可能正常；须核实际DP、显式rank、CP及路由条件。'},
    ],correct:1},
    boundary:'#63337仍开放；本站真实IPv4/IPv6本地TCP HTTP与固定Python AST使用HTTPX客户端桥、合成KV manager，未运行生产K8s、真实RDMA、GPU或实际300秒超时。',
  },


  {
    id:'tp-shutdown-rpc-drain',short:'TP 关停已提交 RPC 未排空',symptom:'摘流后 rank0 RPC 已返回，但其他 worker 仍在读取已提交消息或执行 collective；父进程强杀后可能出现退出超时、设备通信异常或后续启动资源占用。',
    question:'是已提交 RPC 前缀被取消打断，PP/DP 关停投票不一致，还是进程退出码及资源结算独立失败？',
    first:'先固定引擎 commit、相同进程组与请求序列，保留 rank 级 RPC ordinal、提交水位、实际取出/完成、退出通知及父进程 EOF 时间线。rank0 返回不能代表所有 rank 已经进入或完成同一 collective。不要以 SIGKILL 成功或容器重启代替排空证据。',
    evidence:[
      {name:'提交水位与每rank消耗',look:'同一 executor generation、RPC ordinal、commit 前缀、各rank dequeue 与 collective 进入/完成；区分 inline、overflow、远端 reader，确认消息是否已提交且可读。记录最慢rank、异步输出线程与实际消费时间。'},
      {name:'关停时钟与进程组',look:'网关摘流、queue cancel、sentinel、parent EOF、worker SIGTERM/SIGINT/SIGKILL 的相对顺序和实际超时；分别核查 PP/DP vote、父进程退出码、设备通信错误与强杀兜底，不从单个 rank 状态推断全组。'},
      {name:'资源与业务恢复',look:'GPU process/context、共享内存/ZMQ/pipe、RDMA/NCCL状态、Host/GPU占用的前后基线；在相同流量下验完整stream、终态、取消/失败归因、恢复耗时及回滚，不把所有原在途请求都算作成功。'},
    ],
    branches:[
      {condition:'同一已提交 ordinal 在一个 rank 成功取出，另一个 rank 被 shutdown cancel 打断，尚存在 collective 不一致风险',next:'在隔离环境复核 #79181 固定候选。先以真实队列的 inline/overflow/远端 reader 及迟到/缺失数据对照复现，再以实际 TP 设备通信及进程组信号验证相同已提交前缀、有限等待和退出。'},
      {condition:'已提交前缀与设备操作全部有一致完成证据，但退出或业务仍异常；或缺完整 rank 水位',next:'核对 PP/DP vote、PID1退出码、外部强杀、异步输出线程和资源回收。没有同 generation 的 per-rank 水位与设备证据则标无法归因，不能直接换关停策略。'},
    ],
    links:[
      {stage:'原理',title:'#79181 两阶段 death pipe、可读性与已提交 RPC',href:'/radar/vllm-multiproc-shutdown-committed-rpc-drain-contract/#report-mechanism',task:'切换 inline/overflow/remote-reader，观察 old/new dequeue；分辨通知、EOF、可读性与真正取出。'},
      {stage:'公开案例',title:'真实 Linux SHM/ZMQ、信号与 Pipe 边界',href:'/radar/vllm-multiproc-shutdown-committed-rpc-drain-contract/#report-evidence',task:'区分真实 CPU fixture、模拟 executor 与作者 MI355X TP8 结果；不要将其泛化为 H20、910。'},
      {stage:'动手验证',title:'同镜像同序列的关停最小验收矩阵',href:'/radar/vllm-multiproc-shutdown-committed-rpc-drain-contract/#report-experiments',task:'建立可审计的 per-rank commit/dequeue/collective 日志，再验证摘流、有限退场、完整业务及资源回收。'},
      {stage:'补充反例',title:'SGLang PP+DP Pause 后的关停投票',href:'/radar/sglang-paused-pp-dp-shutdown-vote-liveness/#report-mechanism',task:'另一故障域：所有rank同序列消费与全组 vote 不能相互替代；PID1错误退出码另查。'},
    ],
    quiz:{context:'同一 TP8 executor generation，rank0 已返回 ordinal 17；其余 rank 有已提交队列前缀，但一名 worker 在 dequeue 前收到 cancel，尚无该 rank collective 完成证据。容器随后被 SIGKILL。',question:'当前最合理的下一步是什么？',choices:[
      {label:'rank0 已返回，认为所有 rank 已排空；SIGKILL 后直接验 Pod Ready。',feedback:'rank0 返回不是全组 collective 完成；SIGKILL 和 Ready 也不是已提交前缀排空证据。'},
      {label:'核每 rank 提交、取出和设备完成水位；隔离复核通知/EOF/超时顺序，再验资源与业务恢复。',feedback:'正确。先验证同一个已提交前缀是否一致消耗，再判断强杀兜底、资源和业务终态。'},
      {label:'只要把父进程退出码改成非零，就证明未排空问题已解决。',feedback:'PID1非零退出有助故障传播，但无法证明设备通信或队列前缀一致完成。'},
    ],correct:1},
    boundary:'#79181 仍开放；本站真实 Linux SHM/ZMQ inproc、独立子进程信号和 multiprocessing Pipe，加合成 executor 时序；未运行真实 GPU collective、完整进程组关停、生产 K8s/xruntime 或 H20/910。作者 MI355X TP8 不是本站实测。',
  },


  {
    id:'long-schema-cpu-tpot',short:'GPU 低利用率、长请求 TPOT 高',symptom:'长上下文、结构化输出或投机解码的请求，在首 token 已返回后生成间隔显著拉长；GPU 利用率低，EngineCore CPU/单线程忙。',question:'是 CPU 重复解析和 grammar 约束关键路径，还是 KV/通信、队列或设备 kernel 卡住？',
    first:'固定镜像、model/tokenizer/parser、Python、schema 与 draft 配置，关联同一 request/attempt 和 decode step。先分长短 prompt、schema on/off、draft 实际接受率、reasoning 状态，区分 TTFT 的接收前等待与首 token 后 TPOT/ITL。GPU 低利用率本身不是 CPU 根因，必须看实际 EngineCore 调用火焰图和设备时间线。若表现为工具参数的客户端流式间隔异常，另外对齐模型token已产生、detokenize、DSML parser、SSE enqueue/write与客户端接收的时序，不把API层解析耗时误判为GPU decode TPOT。',
    evidence:[
      {name:'CPU 调用与工作量',look:'同一 step 的 parser/grammar 调用次数、detokenize token 数、TokenIdsView materialize、CPU单核/线程、scheduler wall；按 prompt 长度、draft前缀数、是否已 latch 归组，区分 tokenizer耗时与总 step耗时。对于DSML长工具参数，按实际chunk与字符长度检查regex输入跨度、substring tail累计切片、pending_scan_pos推进、buffer拼接开销，并保持完整参数和finish轨迹，单独记录API/parser CPU wall。'},
      {name:'设备时间与竞争路径',look:'同一 step 的 GPU kernel 供给间隙、通信、KV读回/内存压力、异步输出与调度队列；用相同负载 schema-off/短prompt/draft条件作隔离对照，不能从平均 GPU 利用率推断 GPU 算力不足或 CPU阻塞。'},
      {name:'语义与服务终态',look:'实际 checkpoint 的 start/assistant token 分段、split/echo/历史tool marker、接受与拒绝 draft、earliest constraint bound、reasoning_ended latch、完整 JSON schema / tool 参数/stream；同输入、同版本 B/C/B 配对 p95 TPOT/TTFT、goodput 和回滚。'},
    ],
    branches:[
      {condition:'长 prompt + schema/draft 组独有 detokenize/grammar CPU 热点，设备空档与其同一 step；短/无schema组没有',next:'在隔离栈复核 #79179 适用 parser/tokenizer、调用量和同阶段时间线，先核实功能语义。候选快路径的工作量减少/作者微基准并非服务收益，真实词表和完整 stream 必须复验。'},
      {condition:'CPU 热点与 step 空档不对齐，或 KV/通信/调度已有实际耗时证据；或者观测不够',next:'沿同 step 继续看 KV 同步读回、通信排队、kernel 或输出线程；缺少同请求对照标无法归因。若生成正常而SSE后置路径迟滞，核对#63370语义轨迹与tail计数，区分减少regex和全路径复杂度；不要直接换卡、调扩缩容或打开候选功能。'},
    ],
    links:[
      {stage:'原理',title:'#79179：GPU 不忙时，结构化输出如何反复消耗 EngineCore CPU',href:'/radar/vllm-muse-reasoning-tail-token-cpu-gate/#report-mechanism',task:'切换 prompt/draft/两种 profile，区分 token 工作量、尾部筛选、完整 turn 与 grammar latch。'},
      {stage:'公开案例',title:'真实 CPU AST 24 工作量、26 语义场景和分段角色反例',href:'/radar/vllm-muse-reasoning-tail-token-cpu-gate/#report-evidence',task:'查看 200k×8 的 1600100→168 计数，及9-piece assistant的合成 bound差异；不要当真实GPU性能或真实词表回归。'},
      {stage:'动手验证',title:'真实 tokenizer、schema 和匹配负载的验收矩阵',href:'/radar/vllm-muse-reasoning-tail-token-cpu-gate/#report-experiments',task:'独立控制 prompt 长度、draft 实际接受、grammar 语义、缓存形态与 CPU/GPU 时间线，配对最终业务 SLO。'},
      {stage:'补充反例',title:'CPU KV 同步读回也会拖慢其他请求的 ITL',href:'/radar/vllm-cpu-kv-sync-budget-mixed-load-slo/#report-mechanism',task:'分开 parser 热点和缓存读回等待；即便首字改善，也必须验其他请求的输出间隔。'},
      {stage:'源码复验',title:'#63370：DSML长参数减少regex但tail游标未推进',href:'/radar/sglang-deepseek-streaming-invoke-tail-cursor/#report-mechanism',task:'切换参数长度、V32/V4.1、chunk与逐事件语义，比较实际head与本地cursor假设；单独核对API层CPU和SSE完整终态。'},
    ],
    quiz:{context:'教学状态：同镜像长 schema 请求 TPOT 抖动、GPU利用率低；选定CPU fixture显示候选 detokenize 工作量 1600100→168，实际模型与grammar后端未测，而固定官方真实tokenizer的强制非canonical 9-piece assistant、无前置assistant时grammar bound出现差异。',question:'哪条结论目前成立？',choices:[
      {label:'CPU工作量下降约9524倍，已经证明生产TPOT会按相同比例下降。',feedback:'工作量比不是速率比；真实 tokenizer、CPU/设备关键路径与端到端 SLO 都要验证。'},
      {label:'先用实际请求和同 step profiler确认热点，复核真实词表/grammar语义，再做配对服务试验。',feedback:'正确。前者验证根因，词表和完整stream验证正确性；作者微基准和本站合成反例都不能代替真实部署证据。'},
      {label:'直接升级候选；只要 HTTP 200 与 GPU 更忙，就说明结构化输出无回归。',feedback:'HTTP 200 及 GPU 忙不能证明 tool/JSON、reasoning边界或业务终态正确。'},
    ],correct:1},
    boundary:'#79179 仍开放；本站固定源码及真实官方tokenizer（两FP8发布相同SHA）受控非canonical 9-piece assistant、无前置assistant时复现bound差异，未观察模型generation；grammar observer为合成。作者242.24→0.0587ms是单个CPU微基准，4×4090只有旧服务15.4 tok/s观察；H20/910和候选端到端未测。另有#63370独立CPU parser开放候选，224真实方法逐chunk差分、46计算量状态；head累计tail近平方，本地游标假设未合入且未测全parser/服务。',
  },


  {
    id:'lpm-fresh-head-load',short:'LPM 排队负载突然跳高',symptom:'SGLang 等待队列刚跨过快路径阈值，num_waiting_uncached_tokens 激增；GPU Prefill 算量、实际剩余输入和请求到达率却未同步增长，路由可能因此偏斜。',question:'这是队列真实需求增长、prefix cache 命中变化，还是 LPM 排序与负载采样采用了不同的估算口径？',
    first:'固定实际镜像和 LPM 参数，先核对 load endpoint 的字段定义、采样时点与消费者。按 rank、request ID、排队代际追踪最近一次排序后的队首 prefix match、其余请求估算及 storage/bootstrap/chunk 队列。不能把此字段直接当 GPU 实际算量或显存。',
    evidence:[
      {name:'门槛与估算口径',look:'同一批合成或脱敏请求，队列长度从128到129时分别记录 prefix_indices、命中率、调度排名前后与 get_load 的 freshness；核对快路径开关、LPM 与其他策略、callback 是否实际可用。'},
      {name:'真实执行与路由',look:'同请求/同采样窗口记录真正 Prefill 计算的 token 数、cache hit、排队/TTFT、GPU kernel、到达率、被选 rank 与替代 rank；查消费者是否读取该字段及自己的负载快照代际。'},
      {name:'时序与负控',look:'保持 cache 及输入不变，跨阈值、全命中/零命中、tail stale、storage/bootstrap/chunk、缺 callback、非 LPM；比较 rank 后 queue 变动的合成反例与真实 scheduler 时序，不能直接宣布生产 race。'},
    ],
    branches:[
      {condition:'字段在跨门槛时跳变，但实际计算 token 未同幅增加；候选镜像能复现新旧估算差异',next:'复核 #63345 固定版本及 load 实际取样调用链，确认 router/扩缩容消费者和真实调度。先隔离修正指标口径，再匹配负载验各 rank goodput 与 p95 TTFT，不能仅凭字段变小宣称优化。'},
      {condition:'真实 Prefill 工作量、缓存未命中或到达率确实上升；或并无可对齐的采样证据',next:'沿真实请求的冷缓存、热点 rank、队列与 admission 追查；若已发生 KV 路由事件漏批，再核对缓存快照代际。缺证据时保留归因未知。'},
    ],
    links:[
      {stage:'原理',title:'#63345：128 到129条请求的负载估算跳变',href:'/radar/sglang-lpm-fresh-head-load-snapshot-contract/#report-mechanism',task:'切换请求数、LPM命中率、快路径与 callback，观察真实源码提取出的估算变化。'},
      {stage:'公开案例',title:'固定 AST CPU 192 组合与6个边界反例',href:'/radar/sglang-lpm-fresh-head-load-snapshot-contract/#report-evidence',task:'核对 131201→129 与 tail stale 样例，理解这只是字段估算变量，不是 GPU 实测。'},
      {stage:'动手验证',title:'负载指标到路由与服务结果的验收矩阵',href:'/radar/sglang-lpm-fresh-head-load-snapshot-contract/#report-experiments',task:'同负载重复跨门槛，关联 load 快照、实际调度、路由落点及完整请求 SLO；逐项排除采样时序。'},
      {stage:'补充反例',title:'Router KV事件漏批：cursor追平不等于缓存树一致',href:'/radar/sglang-router-kv-snapshot-gap-repair-cursor-contract/#report-mechanism',task:'区分 engine 负载估算和 router KV 身份这两个独立失真来源。'},
    ],
    quiz:{context:'教学状态：合成 LPM 129 请求，每条1025 tokens、prefix match 1024。固定源码 fixture 的等待负载读数旧131201、新129；实际GPU、路由消费者未测。',question:'哪条结论有证据？',choices:[
      {label:'生产 GPU 算量减少约1017倍，可以立刻缩容。',feedback:'读数比不是 GPU 算量比；真实执行、路由和 SLO 仍未验证。'},
      {label:'字段估算有可复现的门槛跳变；先对齐采样、实际计算和消费者，验证影响再决策。',feedback:'正确。先验证观测口径和影响链路，才能判断容量或稳定性收益。'},
      {label:'改变队列的合成反例说明生产 scheduler 一定存在 race。',feedback:'该反例故意破坏快照假设，真实调度时序尚未验证。'},
    ],correct:1},
    boundary:'#63345 开放 PR；本站选取固定提交原始 Python AST，以合成 ranker、cache/request 和 storage 复核。不是完整 engine、真实 Radix cache 或线上 replay；未证明 H20/910、router 或吞吐/延迟收益。',
  },


  {
    id:'pd-ready-result-post-gap',short:'P 算完后 KV post 仍很晚',symptom:'P/D 服务中 Prefill A 的GPU采样已经结束，但它的KV发送迟迟未提交；下一批B可能已经launch，D端仍在等首token。',question:'是结果退休排在下一批 forward 后、host copy尚未全rank就绪，还是已经post后的网络传输/Decode问题？',
    first:'先把同request/attempt、P和D对应rank的采样结束、host copy ready、A入FIFO/退休、B launch、KV post/ACK、D接管及stream终态串起来。跨机时钟须有对齐依据；作者单一host Nsight时间线不能直接用作所有节点的统一时钟。若没看到post，先别把问题归因RDMA。',
    evidence:[
      {name:'Post 前等待',look:'同一请求所有TP rank的copy event、MIN vote、pending FIFO队首、A continuing chunk、DP/CP/spec/dLLM、B launch和处理A的时刻。确认实际镜像版本、overlap及WAR barrier路径，有无真实CPU等待。'},
      {name:'Post 后与 Decode',look:'按rank记录post→ACK、ACK→释放、D端buffer接收与接管、首token和完整输出。区分网络变慢、旧结果未退休、D端Event.synchronize卡住；P侧ACK并不证明D完全生成。'},
      {name:'独立验收负控',look:'同版本、网络插件、输入长度与并发，比较旧/仅P禁Overlap/候选；TP MIN有peer pending、continuing chunk等不早退；混合长度、513-token串行、取消和warmup分别回放，完整成功、p95 TTFT/TPOT、goodput及B发射延迟。'},
    ],
    branches:[
      {condition:'对齐证据表明上一批全rank copy已完成，但实际post排在下一批长forward之后，post→ACK小',next:'在隔离同镜像核对 #63346 选batch后提前退休的适用矩阵。实际CPU vote成本、B发射延迟、每个结果只处理一次和服务SLO共同验收；不能根据作者burst首响应一项直接上线。'},
      {condition:'copy未完成/peer未就绪，或post→ACK时间大，或D端Event.synchronize停滞，或时间戳不能对齐',next:'分别进入结果就绪、传输或Decode终态诊断，保持生产不变。作者513-token串行stall没有第二个batch触发候选分支，尚无共同根因；不要把所有P/D故障归给同一PR。'},
    ],
    links:[
      {stage:'原理',title:'#63346：P/D ready-first 结果退休与 TP MIN vote',href:'/radar/sglang-pd-prefill-ready-result-before-launch/#report-mechanism',task:'切换peer pending、continuing chunk、DP/CP与WAR fence，观察旧/新事件顺序。'},
      {stage:'公开案例',title:'作者 GB300 的 burst 首响应与分阶段 Nsight',href:'/radar/sglang-pd-prefill-ready-result-before-launch/#report-evidence',task:'分开比较 min TTFT、p50、吞吐与采样→post，不把多个阶段中位数相加。'},
      {stage:'动手验证',title:'跨rank readiness、完整业务终态与回滚矩阵',href:'/radar/sglang-pd-prefill-ready-result-before-launch/#report-experiments',task:'在匹配负载和真实设备复核只退休一次，保持513-token stall独立，记录B发射延迟。'},
      {stage:'补充反例',title:'D端接管后仍可能因 metadata/SWA 清理产生 step wall 抖动',href:'/field-guide/#pd-commit-swa-step-wall',task:'区分P侧尚未post和D已接管后的调度耗时，不混用两阶段证据。'},
    ],
    quiz:{context:'作者GB300 C32 burst 最快首响应240.6→149.2ms；吞吐均220.4 tok/s/GPU。Nsight末采样→首KV post 121.37→6.16ms，post→ACK没有缩短。另有新的513-token串行Decode stall尚无根因。',question:'什么结论符合现有证据？',choices:[
      {label:'新的RDMA实现更快，所有请求TTFT均减少91ms。',feedback:'post→ACK未改善；91ms是burst最小TTFT差，不是每个请求，也未证明网络变快。'},
      {label:'作者工作负载的主要改善出现在KV post之前；需真实目标卡和完整SLO、独立stall回放再决策。',feedback:'正确。先把时间线和分支适用性复现，完整输出、混合负载、B发射和恢复都要验。'},
      {label:'513-token stall必然由该候选引入，回滚肯定能解决。',feedback:'作者旧/新probe协议不同，且串行case没有下一批触发早处理；因果和回滚收益均未知。'},
    ],correct:1},
    boundary:'#63346 开放PR，作者GB300+NCCL RMA plugin特定服务实验；本站256个单步loop AST合成copy/peer/队列及5边界，无GPU/collective/网络。不能推断H20/910、生产根因、吞吐收益或513-token stall已修复。',
  },


  {
    id:'engram-prefill-scratch-oom',short:'长 Prefill Engram 临时显存溢出',symptom:'模型已Ready，resident Engram表与KV缓存看似仍有余量，长输入或多个长请求同批执行Prefill时在_owned_rows去量化或gate的FP32中间量OOM。',question:'是常驻权重/KV不够、DP全局lookup scratch瞬时峰值，还是本rank gate投影、图/allocator workspace叠加耗尽显存？',
    first:'固定模型版本、精确卡SKU与镜像，先按首个OOM的rank和栈拆阶段。记录OOM前后每rank新token数、global_dp_buffer_len、hash列和宽度、gate hc_mult/hidden size、quant dtype与真实lookup backend，关联allocated/reserved曲线、常驻权重/KV与执行时间。同一sku不同core数不直接混测。',
    evidence:[
      {name:'独立字节预算',look:'lookup 全局行数×hash列×宽度×dtype字节；gate 本地行数×hc_mult×hidden size×dtype字节；记最终BF16输出、FP32多份临时、cat、graph workspace与allocator保留。单张量尺寸不等整体峰值。'},
      {name:'真实负载与首个栈',look:'同一rank/step分辨_owned_rows lookup还是 gate、KV 分配或图捕获；分别记录长短prompt、cache hit后实际新token、DP全局行和本rank、allocator峰值与释放时点。不是仅看request最长上下文。'},
      {name:'精度、容量与服务',look:'相同镜像/sku/resident table及warmup，对比旧/仅gate/双分块的allocator allocated/reserved；跨65536和16384及尾1行，真实owner/collective与全宽BF16校验、完整生成/取消/重试，匹配负载p95 TTFT/TPOT/goodput。'},
    ],
    branches:[
      {condition:'栈位于Engram lookup/gate且观察到与全局/本地token行数一致的临时峰值',next:'在隔离真实目标NPU复核 #63338 的适用分支与真实allocator曲线，区分减少单个scratch和总峰值；保持最终BF16、真实EP batch、collective与语义，独立测是否解决目标负载OOM。'},
      {condition:'首个OOM来自KV分配/启动或常驻权重、workspace/其他竞争，或峰值不能对齐',next:'先过对应KV生命周期、启动故障域或图buffer证据，不应直接调低cache、序列长度、DP或切换量化。缺同rank/step栈及内存构成，归因未知。'},
    ],
    links:[
      {stage:'原理',title:'#63338：全局 lookup 与本地 gate 的两类 scratch 阈值',href:'/radar/sglang-npu-engram-bounded-scratch-long-prefill/#report-mechanism',task:'切换DP、lookup/gate行数、设备标签及尾1行，观察独立临时字节与保留BF16。'},
      {stage:'公开案例',title:'作者950DT isolated allocator与本站低维BF16数学',href:'/radar/sglang-npu-engram-bounded-scratch-long-prefill/#report-evidence',task:'区分单个FP32张量6→1.5GiB与实际作者峰值，查看CPU低维数学与合成lookup的限制。'},
      {stage:'动手验证',title:'实际整机峰值、模型精度与完整负载验收矩阵',href:'/radar/sglang-npu-engram-bounded-scratch-long-prefill/#report-experiments',task:'保持硬件精确SKU、真实cache与global行数，分开旧/仅gate/双分块，观察容量和业务结果。'},
      {stage:'补充反例',title:'运行中 Decode KV 回收也是不同的 OOM 根因',href:'/field-guide/#running-kv-reclaim',task:'对照KV对象的生命周期；不要把所有运行中OOM归因临时张量。'},
    ],
    quiz:{context:'作者DP8×32768新token，24 hash列×256宽。单FP32 lookup旧6GiB、候选每片1.5GiB，最终3GiB BF16仍保留。作者集成其他PR；本站只有固定AST、合成lookup及CPU低维gate数学。',question:'哪条结论有证据？',choices:[
      {label:'整个服务显存峰值降低75%，可以直接提高线上context。',feedback:'75%是单个FP32临时量的相对缩小，不是allocator峰值；常驻、其他临时和业务SLO仍需验。'},
      {label:'形状算术证明候选限制了单个临时张量；实际设备峰值/精度/吞吐需要独立匹配实验。',feedback:'正确。保持最终输出、真实collective和批次，再测allocated/reserved、完整业务及回滚。'},
      {label:'作者多PR吞吐提升就是Engram单patch收益，H20/910也适用。',feedback:'作者后续tiled/single两臂Engram相同，不能归因该patch；不同SKU和硬件须重新验证。'},
    ],correct:1},
    boundary:'#63338 开放草稿PR；作者950DT 32-core，不外推其他SKU。本站42 lookup合成spy及40真实CPU低维BF16 gate；无实际NPU、真实模型权重、通信和显存峰值。现有证据不代表线上准出。',
  },


  {
    id:'hyv4-projected-mla-init',short:'HYV4 启动 q_b_proj 缺失',symptom:'Ascend HYV4/Sparse MLA 模型启动报 KeyError q_b_proj，或修复启动后 graph、KV页、ShardQ结果异常；需检查投影模块所有权和backend选择。',question:'是checkpoint权重模块缺失、模型自己投影却误选了共享SFA，还是构建Context的backend cache身份、真实KV布局或图回放问题？',
    first:'先记录真实checkpoint架构、vLLM/vLLM-Ascend镜像SHA、CANN/torch-npu、精确910B2/B3、TP/iHC/ShardQ/PCP/DCP、dtype与KV dtype；检查实际backend类和Q/RoPE/gate/O projection在哪一层拥有。不能仅把缺模块改为可选就宣称完整推理正常。',
    evidence:[
      {name:'投影所有权与选择器',look:'检查模型类/实际backend、use_mla/use_sparse/use_compress、BF16与fp8_ds_mla、PCP/DCP/hisparse、fallback；模型拥有Q时确认projected forward_mqa契约，真实权重模块名和初始化栈。'},
      {name:'构建作用域和请求状态',look:'同进程模型构建是否有顺序/嵌套/异常/交错，backend cache键和实际命中身份；不能把ContextVar当全局cache隔离。检查656B单latent row、page stride与负slot，实际graph capture的req_id地址和请求/slot/page table在replay时的变化。'},
      {name:'完整权重与服务',look:'作者910B2 dummy/单dense真权重不等于78层或910B3；真实目标镜像跑完整MoE权重、同prompt eager/graph、变block table、长混合负载、tool/stream终态、p95 TTFT/TPOT、goodput，失败恢复与独立回滚。'},
    ],
    branches:[
      {condition:'真实初始化栈和backend表明共享SFA错误地要求模型内部投影，候选适用条件已证实',next:'在隔离实际镜像复核 #29531 专用backend及完整模型权重注册；先通过KV页/graph/多并发上下文的正确性，再验完整服务，不能只以KeyError消失作为准出。'},
      {condition:'backend选择已正确但KV或graph结果不一致，或者同键构建身份异常，或证据无法对齐',next:'分别查scope/cache key真实命中、完整权重和KV/graph状态。本站人工双Context交错能复现同key错误结果，尚无生产并发构建证据；不要据此声称所有部署必有race。'},
    ],
    links:[
      {stage:'原理',title:'#29531：HYV4 model-owned projection 与 selector 作用域',href:'/radar/ascend-hyv4-projected-mla-selector-cache-scope/#report-mechanism',task:'切换dtype/PCP/DCP与受控Context交错，查看选择器、656B页和graph guard。'},
      {stage:'公开案例',title:'作者910B2 reduced-model验证与本站固定CPU证据',href:'/radar/ascend-hyv4-projected-mla-selector-cache-scope/#report-evidence',task:'区分dummy启动、单层真实权重、完整78层，以及同键人工cache反例。'},
      {stage:'动手验证',title:'真实backend身份、cache bytes、ACL replay与完整服务矩阵',href:'/radar/ascend-hyv4-projected-mla-selector-cache-scope/#report-experiments',task:'独立检查拓扑、同键并发构建、page边界、稳定req ID、完整MoE模型及SLO。'},
      {stage:'补充反例',title:'其他启动故障域：不是所有KeyError/OOM都是backend选择',href:'/field-guide/#startup-fault-domain',task:'保持最先失败的rank与真实栈，排除权重/通信或设备失败，避免盲目修改参数。'},
    ],
    quiz:{context:'作者2×910B2上两层dummy eager/ACL Graph从KeyError到PASS，单层真权重生成ID 16/16；本站真实cache函数的人工同键Context交错出现错误backend命中，完整78层与真实并发构建未实测。',question:'哪条结论目前成立？',choices:[
      {label:'q_b_proj报错消失后已经可以推全生产，所有HYV4卡型和Graph都支持。',feedback:'仅有dummy/单层证据；实际目标SKU与完整MoE、KV/graph及服务终态未验。'},
      {label:'候选明确了投影所有权和作用域；先在真实目标镜像复核完整权重、backend身份和服务结果。',feedback:'正确。顺序scope恢复与真实同进程构建隔离要独立验证，完整权重与SLO另有准出门。'},
      {label:'人工Context交错已证明生产环境发生了并发模型加载race。',feedback:'真实cache键反例来自受控交错，不运行真实模型或线程；实际生产并发构建是否发生仍未知。'},
    ],correct:1},
    boundary:'#29531 开放PR，作者910B2 dummy/单dense真实权重，未验证原910B3及完整78层MoE。本站选定真实AST与CPU codec/page/MQA/capture guard，mock platform/metadata和受控Context，无NPU、实际ACL Graph、生产race证据。',
  },


  {
    id:'a5-core-wheel-topology',short:'950DT 28核算子回退或 EP 不一致',symptom:'950DT 9572、9582、9592 混合部署，服务Ready但MegaMHC、MegaMoE、FlashMLA Wo或Engram host offload未激活，或者EP rank拒绝组内grid。',question:'是具体卡的Cube core数、实际加载的wheel能力、EP组32-block/28-native grid不一致，还是DeepEP L0/CLOS物理域或JIT形态问题？',
    first:'按实际rank采集SKU、Cube core count、OS架构、CANN/torch-npu/镜像及wheel来源、真实module flags、EP组成员和物理拓扑；不要只看卡名或同为A5。逐条读回MegaMHC、MegaMoE、FlashMLA Wo与Engram host offload实际选择，区分native和标准/UVA回退。',
    evidence:[
      {name:'设备与wheel身份',look:'9572 28 core、9582 32、9592 36；明确实际加载DeepGEMM及_C与experimental supported flags、profile和版本pins。core未知/Wo属性失败时guard可能允许，不能当实测支持。不要从SKU猜HBM规格。'},
      {name:'EP all-rank与DeepEP物理域',look:'真实各rank core count和CPU group allgather/组生命周期；28/32或28/36不能混，32/36共享grid，unknown被过滤但有warning。L0 capability仅绕过CLOS预查；实际同节点、host storage、scaleout=1、scaleup=world和offload落点仍须核验。'},
      {name:'冷启与完整服务',look:'真实A4W4 max_tokens边界（0/33/64/128），dry-run恢复、同步与CPU barrier、冷/热编译日志；实际GPU/NPU backend与fallback记录、完整业务输出、p95 TTFT/TPOT和goodput，取消/故障恢复及独立回滚。'},
    ],
    branches:[
      {condition:'有同rank证据表明28与32/36混EP，或28所需wheel flag未导出，或实际域不满足',next:'标记未通过该native能力门，不强行启用。隔离真实目标SKU、wheel与同构组，并核实标准/UVA回退是否符合业务SLO；不以服务HTTP200替代原始能力证明。'},
      {condition:'所有能力门显示允许但实际backend不明确、unknown rank、冷启卡住或服务结果不完整',next:'沿真实operator/JIT/native消费与EP group生命周期查证；L0 flag不等于域明确，cold JIT零miss不等于所有负载，仍需真实请求与rank日志。缺证据时保持未知，不推全。'},
    ],
    links:[
      {stage:'原理',title:'#29530：950DT 28/32/36 core 与 wheel、拓扑 guard',href:'/radar/ascend-950dt-28-core-wheel-topology-capability/#report-mechanism',task:'切换真实core标签的合成EP组和wheel flag，核对两类grid和L0域。'},
      {stage:'公开案例',title:'作者8×9572与本站292固定AST边界',href:'/radar/ascend-950dt-28-core-wheel-topology-capability/#report-evidence',task:'区分作者实际服务与合成CPU gates，注意无稳态吞吐和未发布wheel pins。'},
      {stage:'动手验证',title:'目标SKU与wheel身份、冷启及真实SLO实验矩阵',href:'/radar/ascend-950dt-28-core-wheel-topology-capability/#report-experiments',task:'实际能力回读、mixed/unknown、JIT错误恢复、真实host offload与完整业务。'},
      {stage:'补充反例',title:'六类加速卡SKU证据：精确型号不可混用',href:'/radar/accelerator-sku-evidence-h20-910c-950pr-dt/#report-evidence',task:'按公开精确SKU证据核对规格；不能以核数或型号名称代替真实HBM容量/带宽。'},
    ],
    quiz:{context:'作者8×9572真实单流/6并发通过。固定AST两rank28+32拒绝，28+unknown允许但warn，支持L0 flag且域不满足仍回退。新wheel pins仍待定。',question:'哪条是可验证的运维判断？',choices:[
      {label:'既然所有卡为950DT，混EP没问题，服务Ready就是算子native运行。',feedback:'混28/32 grid被拒绝；Ready可能由标准/UVA路径提供，不能当native已启用。'},
      {label:'每rank验证核数、实际wheel flags、EP grid和物理域，确认真实backend、运行结果和回滚再准出。',feedback:'正确。未知状态要单独留证，真实SKU/wheel/拓扑与完整请求均有独立门。'},
      {label:'有L0 flag就可跨物理域使用Engram host storage，不再需要域检查。',feedback:'只跳过layer1 CLOS预检查，单物理域仍是硬条件，域不足必须回退。'},
    ],correct:1},
    boundary:'#29530 开放草稿，作者9572 8卡特定镜像/硬件，p6/deep-gemm-pod p4 wheel pins待定。本站实际AST 292个合成core/wheel/EP/域/kernel spy，未执行NPU、真实通信或完整模型；无通用吞吐/SLO证明。',
  },


  {
    id:'abort-sibling-rid-identity',short:'取消一个请求误伤另一个请求',symptom:'请求job_1 timeout/取消后，无关job_10也中断、被标记abort或返回503；同一批量/会话下其他请求出现意外stream终态。',question:'是合法group取消、字符串前缀误匹配、手工ID恰好与派生子ID碰撞，还是P/D、request lifecycle的后续收尾问题？',
    first:'先从同一时间线脱敏关联request ID、真实parent/session/attempt、发起worker、exact/group/abort_all、timeout reason和各rank接收时刻；分清job_1是否实际属于job、job_10是谁的后代。确认当前镜像的AbortReq.matches与tokenizer广播实现，不把任意字符串前缀当成业务身份。',
    evidence:[
      {name:'取消预期集合与真实命中',look:'逐请求对齐真实父ID/attempt和用户目标集合，检查startswith旧规则或候选最后下划线parent+ASCII decimal；padded/unpadded、Unicode、nested、人工合法子ID形状、空ID入口、exact及abort_all。只有期望目标与实际命中集合相同才算通过。'},
      {name:'Phase与资源收尾',look:'waiting/Prefill sender/Decode checkpoint、chunked下次schedule与自身reason、running request_finish和实际KV释放；多tokenizer未派发/已派发/已abort/paused、SHM budget和Consumed ACK。不能把mark完成当请求退场、KV释放或完整stream。'},
      {name:'业务完整与恢复',look:'同镜像、同arrival/timeout、旧与候选真实并发回放，保留自身abort reason与无关请求完整stream/成功率、goodput、p95 TTFT/TPOT；确认重复ID、过期exact、重试attempt、P/D和多worker正确收尾。实际资源恢复与回滚需独立验证。'},
    ],
    branches:[
      {condition:'请求真实父ID无关，却在group abort串联中出现旧startswith误匹配（如job_1误命中job_10）',next:'隔离目标版本复核 #63358 固定候选语法；确认客户端是否依赖旧任意前缀行为，验证全部受影响ID、合法子代和无关请求终态，资源退场与灰度回滚独立验收。'},
      {condition:'ID确实符合group合法子语法、用户指定同形ID或phase收尾失败，或证据无法对齐',next:'检查真实parent/attempt契约与明确用户意图；形状匹配不证明实际归属。如命中正确但KV/SHM/网络收尾不完整，沿P/D取消、健康和资源链路验证，不宣称matcher能修复所有取消故障。'},
    ],
    links:[
      {stage:'原理',title:'#63358：统一 scheduler 与 tokenizer group matcher',href:'/radar/sglang-group-abort-rid-boundary-contract/#report-mechanism',task:'切换group/exact/all与25种ID，观察job_1与job_10、合法直接子代、非ASCII和嵌套。'},
      {stage:'公开案例',title:'600种matcher与阶段收尾CPU复核',href:'/radar/sglang-group-abort-rid-boundary-contract/#report-evidence',task:'区分作者Mac CPU既有5项失败、本站实际函数spy和真实多worker/GPU缺口。'},
      {stage:'动手验证',title:'身份、生命周期、资源及端到端SLO矩阵',href:'/radar/sglang-group-abort-rid-boundary-contract/#report-experiments',task:'固定匹配负载重放相邻ID及真实parent、超时先后、取消后完整stream和资源结算。'},
      {stage:'补充反例',title:'P/D取消风暴与健康探针阻塞是不同阶段故障',href:'/field-guide/#pd-cancellation-health-stall',task:'匹配正确也可能卡在P/D传输、健康检查和重启策略，独立查各rank证据。'},
    ],
    quiz:{context:'候选固定AST中group=job_1匹配job_1_01、不匹配job_10；group=job则匹配job_10。实际客户端也可能手工指定恰好名为job_1_01的独立请求；作者未做GPU/E2E。',question:'应该如何判断取消是否准确？',choices:[
      {label:'只要字符串前缀相同都是子请求，job_10理应被job_1取消。',feedback:'job_10的最后一个下划线parent是job，而非job_1；字符串前缀不是实际身份。'},
      {label:'先核对真实parent/attempt和预期集合，复核匹配及每个请求生命周期，确认无关请求完整终态。',feedback:'正确。固定CPU matcher验证规则，不证明真实业务身份、KV退场、IPC或完整服务。'},
      {label:'新matcher已消除一切ID碰撞，测试HTTP200即可上线。',feedback:'合法同形的手工ID仍无法区分；HTTP200不证明stream完整或实际资源释放。'},
    ],correct:1},
    boundary:'#63358 开放草稿；作者Mac CPU 210 tests+188 subtests通过、5既有失败、2跳过；本站600 matcher+8展开+72 scheduler+120广播执行实际函数但用合成phase/IPC/SHM/retirer spy；GPU、网络、真实引擎、H20/910生产服务未测。',
  },


  {
    id:'glm54-fp8-scale-quality-gate',short:'FP8模型正常生成但效果回归',symptom:'模型Ready、HTTP200、输出token仍正常，但更新镜像或量化格式后任务准确率下降，吞吐甚至看起来更好。',question:'是真实模型/采样变化，还是量化scale几何、元数据归一化、后端选择或权重转换发生了静默语义变化？',
    first:'先固定模型权重revision、实际镜像和目标精确GPU、请求模板/采样/重放集；采集原始quantization_config、引擎resolved格式及weight_block_size、实际激活后端。先看质量结果，再比较满足质量与SLO的goodput，不把HTTP200、tok/s或后端可用当准确性证据。',
    evidence:[
      {name:'权重与真实格式',look:'核验固定checkpoint及config hash、实际张量scale dtype/shape/block；raw mxfp8与resolved fp8可能不是同一标签，1×32与128×128均可标E4M3但不是同一scale契约。确认配置与真实张量相符。'},
      {name:'后端与转换路径',look:'收集各TP/EP rank实际选中的MoE后端、硬件能力、显式/auto选择；用真实scale检查FP32至UE8M0转换是否丢mantissa、tile是否重复而非恢复信息；复查候选gate与禁用/回退原因。'},
      {name:'质量、服务及独立回滚',look:'同真实目标SKU、镜像、模型、采样、输入集、并发及结束条件做旧/候选A/B，记录完整输出、正确性、错误、TTFT/TPOT、goodput与输出长度分布；灰度与回滚独立验证，不能将作者4×B300结果外推H20/910。'},
    ],
    branches:[
      {condition:'实际checkpoint是128×128 FP8，但错误选择仅接受1×32 scale契约的MegaMoE路径',next:'对照#79191候选选择器和真实scale字节，隔离复核auto/explicit行为与默认MoE回退；在目标设备独立重现质量、性能、资源和回滚，不用CPU门控证明GPU正确。'},
      {condition:'格式与后端契约一致，或缺实际张量/选路证据',next:'保持未知，核对权重版本、转换/加载、采样模板与完整输出；逐步隔离变量并重跑有负例的质量回归集。单一GSM8K也不能代替线上任务验收。'},
    ],
    links:[
      {stage:'原理',title:'#79191：raw/normalized格式与scale几何准入',href:'/radar/vllm-glm54-fp8-megamoe-scale-format-gate/#report-mechanism',task:'切换FP8 1×32、128×128、缺block与auto/explicit，观察FP32 scale尾数丢失。'},
      {stage:'公开案例',title:'4×B300作者质量报告与445个CPU复验',href:'/radar/vllm-glm54-fp8-megamoe-scale-format-gate/#report-evidence',task:'区分GSM8K 68.1→92.9%、输出长度/速度变化与实际CPU选择器验证。'},
      {stage:'动手验证',title:'真实量化格式与目标设备的质量准出矩阵',href:'/radar/vllm-glm54-fp8-megamoe-scale-format-gate/#report-experiments',task:'做真实checkpoint、rank后端、固定质量集、完整stream和SLO及回退测试。'},
      {stage:'补充反例',title:'Padding TP共享专家也能产生静默数值偏差',href:'/field-guide/#padded-shared-expert-parity',task:'对比另一类不一定crash的数值错配，不能只依赖Ready与吞吐观察。'},
    ],
    quiz:{context:'作者4×B300 DP4 EP TP1相同serve flags，FP8模型MegaMoE旧路径GSM8K准确率68.1%，候选默认MoE回退92.9%，输出token/s下降且总输出长度不同。CPU复验仅覆盖固定选择器与scale。',question:'此时能否将候选直接晋级目标生产服务？',choices:[
      {label:'旧路径tok/s高，优先保持旧路径，不必看准确率。',feedback:'错误答案的输出token并不等于合格goodput；质量违约应独立阻断。'},
      {label:'核对目标权重scale格式、实际激活后端与SKU，在同负载上验质量、完整服务、性能及灰度回滚。',feedback:'正确。作者B300测评支持该案例，CPU测试只验证选择和数学，不证明目标生产服务。'},
      {label:'FP8都是E4M3，候选在B300通过即可用于H20和910。',feedback:'E4M3标签不保证scale几何或后端一致，B300与H20/910不能直接外推。'},
    ],correct:1},
    boundary:'#79191开放候选，作者4×B300单模型GSM8K与CPU UT，本站445个实际选择器/转换/CPU scale与tile复验；没有完整目标模型、H20/910或生产流量实测，也不保证所有质量任务改善。',
  },


  {
    id:'cpu-offload-prefix-self-eviction',short:'CPU KV 满载但连续前缀命中很低',symptom:'长请求或多轮对话将CPU KV offload写满，后续同prompt却在早期chunk miss，物理缓存利用率高但CPU copy重复、TTFT无改善。',question:'是正常容量不足/共享前缀分布、缓存身份不一致、最后tier自身驱逐造成前缀洞，还是临时pin/retry/secondary tier读回问题？',
    first:'按固定模型、引擎版本、cache group、block/chunk/slot映射和真实CPU-only或多层拓扑，分开记录物理resident、每请求首miss前连续可达chunk、实际load/store/evict字节。先证明被逐出的是同一请求已经拥有的早位置，而非其它请求或不同cache key。',
    evidence:[
      {name:'真实层级及物理归属',look:'核对当前镜像与CPU offload backend、最后tier/secondary连接、KV group/slot粒度、prefill切块；同token前缀实际key和冷热。共享块出现并不必然表示连续可用。'},
      {name:'前缀可达与策略选型',look:'以request与chunk position对齐store、evict victim、lookup首miss与后续仍驻留key、实际LRU/ARC T1/T2/lease；核对evict_before是否沿原策略遇自身key即停，不把停止写入理解为永久pin。'},
      {name:'生命周期与服务收益',look:'同镜像/真实arrival/长短混合，分别CPU-only与multi-tier负控、跨请求热点、临时pin/retry、preempt/恢复；对齐完整请求、连续命中与CPU copy、实际TTFT/TPOT/goodput及灰度回滚。'},
    ],
    branches:[
      {condition:'最后tier无secondary；同请求后续store驱逐自己早位置，导致lookup首miss后可见尾块不可达',next:'复查#79190的固定候选策略，隔离验证evict_before、cut_store、stores_ended、preempt及暂时pin重试。别跳过自身key驱逐其它请求热块；对齐全局session命中和实际copy。'},
      {condition:'真实多层、不同key或暂时pin、缺乏逐位置证据',next:'优先核对缓存身份、secondary实际读回与真实ready/transfer；多层可能仍保存CPU被逐块。不能将单层候选推广到L3或把写停止应用到所有store。'},
    ],
    links:[
      {stage:'原理',title:'#79190：最后tier自身驱逐与evict_before',href:'/radar/vllm-cpu-kv-offload-self-eviction-prefix/#report-mechanism',task:'播放前缀洞，切换LRU/ARC、slot目标、保护与停止key，观察正常顺序及部分回收。'},
      {stage:'公开案例',title:'作者64-chunk CPU模拟与本站2200真实策略/裁剪状态',href:'/radar/vllm-cpu-kv-offload-self-eviction-prefix/#report-evidence',task:'区分连续前缀、copy chunks、实际CPU策略和缺失的GPU全链。'},
      {stage:'动手验证',title:'多层负控、暂时pin与preempt生命周期',href:'/radar/vllm-cpu-kv-offload-self-eviction-prefix/#report-experiments',task:'在真实目标负载比较CPU-only和多层，固定首次缺口位置并核对完整服务。'},
      {stage:'补充反例',title:'跨请求物理KV所有权及重复块',href:'/field-guide/#kv-identity',task:'排除cache身份、块映射或并发重复分配导致的假命中，不混为自身驱逐。'},
    ],
    quiz:{context:'作者64-chunk最后层CPU tier，128 chunk长prompt一次prefill旧连续命中0、候选64；作者模拟模型未跑GPU。CPU里有后续chunk并可能被其他请求复用。',question:'应该怎么验收候选？',choices:[
      {label:'CPU cache达到100%就表明长prompt命中正常。',feedback:'物理驻留与连续可达前缀不是同一分母；首miss后尾块未必能用于同prompt。'},
      {label:'按层级、位置及真实victim确认首miss原因，验证暂时pin、preempt、跨请求热点与完整服务，然后独立灰度回滚。',feedback:'正确。固定policy CPU代码及作者模拟不是目标GPU实际负载，必须分开验收。'},
      {label:'所有L2/L3都禁掉后续store，保证当前请求不再被逐。',feedback:'secondary tier可能仍有被CPU驱逐的块，不能泛化单层候选；也不是永久pin。'},
    ],correct:1},
    boundary:'#79190开放候选，作者真实scheduler/connector/manager配模拟model、3166 CPU测试；本站2160固定LRU/ARC+40真实_cut_store合成状态，无完整manager/GPU/H20/910或生产负载。',
  },


  {
    id:'spec-draft-target-pairing-modality',short:'投机草稿加载成功但效果异常或跨模态不可用',symptom:'更换draft量化或模型版本，服务正常启动、接受率下降、实际draft未启用，文本表现与视觉/全双工请求不一致。',question:'实际目标和draft tokenizer、hidden/tap/Markov/conf格式是否匹配？真实请求模态是否在草稿支持范围内？还是已匹配但验证成本过高？',
    first:'先固定target、draft及视觉projector各自revision/权重OID、实际加载器、架构、词表与完整tokenizer序列/checksum、tap/张量形状、实际启用日志；核对text/vision/duplex路由及训练block上限，不能从目标支持某模态推断草稿也支持。',
    evidence:[
      {name:'Artifact与真实配对',look:'实际目标/草稿/视觉投影GGUF或HF权重身份、token/merge/type/chat template/特殊ID、hidden/taps和Markov/conf头形状；元数据相同是必要证据但不证明全量tensor或运行时路径。'},
      {name:'模态与真实启用',look:'引擎commit/loader实际识别、投机算法、目标层与草稿block上限；文本/图像/tool/duplex完整请求的真实路径，不支持模式拒绝或独立无草稿回退；VL-only草稿不适用于Duplex。'},
      {name:'质量、验证成本及独立回滚',look:'同target/模板/采样/真实负载/SKU，比较无draft与适配draft各量化；输出正确性/分布、完整stream、实际accept length、draft/verify wall、p95 TTFT/TPOT、SLO goodput，灰度/回滚独立证明。文件大小不是VRAM。'},
    ],
    branches:[
      {condition:'词表、tap、Markov/conf或视觉projector不一致，或请求进入草稿明确不支持的模态',next:'先隔离错配，验证精确artifact与路由、加载及回退，不能单靠下降draft token上限掩盖身份问题；不支持的Duplex独立不启用VL-only草稿。'},
      {condition:'固定身份、模态与实际backend均已对齐，但accept length/性能波动',next:'进一步拆解实际draft/verify/调度与正确性；同负载比较每轮提交token率，不把模型卡accept length算成量化后真实加速。'},
    ],
    links:[
      {stage:'原理',title:'MiniCPM-o 5.5 DSpark真实GGUF配对实验',href:'/radar/minicpm-o55-dspark-gguf-target-pairing/#report-mechanism',task:'观察目标40层、5个tap、草稿5层、Markov/conf及模态禁入。'},
      {stage:'公开案例',title:'三GGUF文件头与共同tokenizer10字段逐项证据',href:'/radar/minicpm-o55-dspark-gguf-target-pairing/#report-evidence',task:'比对token/merge完整序列hash、真实张量描述及模型卡accept length的边界。'},
      {stage:'动手验证',title:'真实配对、模态负例、SLO和灰度矩阵',href:'/radar/minicpm-o55-dspark-gguf-target-pairing/#report-experiments',task:'核对目标引擎和SKU，区分Q4/Q8草稿、BF16和实际验证成本，固定同请求。'},
      {stage:'补充反例',title:'MTP draft权重缺失时目标仍能正常生成',href:'/field-guide/#mtp-draft-weight-ready',task:'排除草稿实际头权重漏载、版本不一致或错误loader，而非只看Ready。'},
    ],
    quiz:{context:'MiniCPM-o 5.5目标Q4_K_M与Q8_0草稿10项共同tokenizer字段相同，实际tap/头形状匹配，但VL-only草稿明确不支持Duplex；作者accept length表没有匹配每个量化的实测。',question:'是否可以认定目标所有模态均支持该量化草稿？',choices:[
      {label:'词表相同即可给所有模态启用draft。',feedback:'词表相同不等于模态、权重、实际执行路径或全双工状态契约一致。'},
      {label:'固定配对与实际加载，按文本/视觉/Duplex分别验；Duplex不用VL-only草稿，真实正确性及收益独立准出。',feedback:'正确。实际文件头是强身份依据，但不证明整个运行时或GPU支持。'},
      {label:'文件更小、block15，所以每轮至少提交15 token且一定更快。',feedback:'block15是上限，不是接受长度或实际收益；draft与verify耗时均需实测。'},
    ],correct:1},
    boundary:'OpenBMB公开固定GGUF三文件HTTP206完整header/描述，10共同tokenizer字段一致；无完整权重加载、真实GPU或H20/910服务实测。原始BF16模型卡SGLang-Omni/vLLM示例不是GGUF适配证据。',
  },


  {
    id:'pd-state-component-registration',short:'P/D最后状态chunk失败，NIXL注册看似成功',symptom:'hybrid P/D主KV传输/注册成功，但最后state chunk报组件索引长度、Mamba/SWA缺失或布局错误，Decode迟迟不能接管。',question:'D是否少了P所需的outer state component？还是相同数量但state顺序/entry/stride/TP不符，或prepared/generic真实传输失败？',
    first:'按固定P/D镜像、模型、rank、实际pool、wire版本、TP/PP/DCP和transport，逐rank核对有序state_types与registration.keys.state的outer count、inner entry/层/stride/registered flags；将REGISTER、import、prepare、最后chunk、ACK与Decode首token分别对齐。普通KV连接正常不能替代state证据。',
    evidence:[
      {name:'真实角色组件与几何',look:'每rank有序SWA/Mamba等state_types、实际D outer/inner groups、layer IDs、dtype/byte stride、state注册标志与indices；区分plain/unified marker+geometry、DSA format与TP slicing。数量足够不证明同一语义。'},
      {name:'阶段与实际拒绝边界',look:'REGISTER返回错误/peer元数据、真实remote import和prepare是否发生；最后chunk的实际state send、ACK及Decode接管。缺outer group应在相容的新门拒绝；旧prepared/generic可能有其它state检查，不能混淆。'},
      {name:'恢复与完整服务',look:'真实目标镜像与SKU，D缺组件/顺序错/stride/TP/inner占位、多余合法组、同peer修复重登与其它peer健康；验证网络/设备state与完整输出、TTFT/TPOT及goodput、旧资源回收和灰度回滚。'},
    ],
    branches:[
      {condition:'plain peer明确D outer group少于P state_types，且最后状态交接缺组',next:'对照#63359的早拒绝门，核验真实角色启动配置与有序组件，验证候选拒绝出现在import前且修复同peer重登；不得直接把所有状态/layout问题视为已解决。'},
      {condition:'count足够，或unified已先拒绝、state stride/order/TP/inner不符，或没有逐rank证据',next:'查真实marker、byte geometry、layer/indices/registered、prepared和generic state transfer路径及 ACK；按目标硬件实际验证，不凭outer数判断能传。'},
    ],
    links:[
      {stage:'原理',title:'#63359：缺少状态组件提前拒绝REGISTER',href:'/radar/sglang-nixl-pd-state-component-registration-gate/#report-mechanism',task:'切换outer count、plain/unified、stride、次序与TP，观察import/reject边界。'},
      {stage:'公开案例',title:'1920固定NIXL方法控制状态与下游计数',href:'/radar/sglang-nixl-pd-state-component-registration-gate/#report-evidence',task:'对比120个import差异和统一内存旧门，并区分真实方法/transport spy/作者CPU测试。'},
      {stage:'动手验证',title:'P/D逐rank组件、重登与完整state证据矩阵',href:'/radar/sglang-nixl-pd-state-component-registration-gate/#report-experiments',task:'真引擎验证角色配置、缺组、相同数量错布局、次序、重登、ACK、终态和回滚。'},
      {stage:'补充反例',title:'P/D拓扑：KV层覆盖与布局错误是另一道门',href:'/field-guide/#pd-topology-coverage',task:'排除普通KV region/层span、Index-K、TP/PP映射问题，不替代state组件证据。'},
    ],
    quiz:{context:'实际固定plain注册：P2组件SWA+Mamba，D1组件旧import spy、候选missing mamba拒绝；若D2且state stride错误，新增plain count仍可返回None，而unified旧geometry可拒绝。作者和本站均未跑GPU。',question:'此时能否仅核对P/D组件数量就准出？',choices:[
      {label:'D数量不少于P即可认为真实state layout兼容。',feedback:'数量够不等于顺序、dtype/stride、TP、inner entries和实际网络状态正确。'},
      {label:'先核对组件身份/字节布局、真实拒绝阶段、实际state与ACK/完整请求，再独立验重登和灰度回滚。',feedback:'正确。候选只是提前拒绝明确缺组的peer；真实设备与服务证据仍需收集。'},
      {label:'只看主KV Ready/HTTP200，最后state失败属于其它请求。',feedback:'主KV传输与最后state交接不同，需按同请求及rank时间线核对。'},
    ],correct:1},
    boundary:'#63359开放候选；作者Mac CPU206+574 subtest pass、11 skip、2既有bootstrap timeout。本站1920真实固定注册控制方法+8 retry+20 Neuron计数，transport/prepare等为spy，无完整NIXL网络、GPU/H20/910或生产数据。',
  },


  {
    id:'pd-decode-local-poll-admission',short:'P侧ACK已完成但D迟迟未入Waiting Queue',symptom:'P/D链路数据及ACK已结束，D侧出现短时admission gap，Decode单轮执行时间可能正常，TTFT仍抖动或错过下一批选择。',question:'是否本地metadata未落地、TP peers的poll状态共识迟缓、队列顺序/长度不一致，还是D预算/调度/网络本身卡住？',
    first:'同request/attempt及各rank依次对齐ACK、metadata gate、local poll、MIN返回、waiting queue entry、batch selection、首token；取各阶段最晚rank时间。固定P/D镜像、真实host/TP拓扑、scheduler SHM配置、pending队列相同长度及有序请求身份。先核实CPU共识是否在关键路径，避免从TTFT或GPU忙度猜结论。',
    evidence:[
      {name:'状态与队列身份',look:'实际同rank有序pending request/attempt、每个poll值、metadata bootstrap_room和fake例外；所有rank同序同轮，等长不等于同一请求；空/非空或异长不可以静默处理。'},
      {name:'本机collective与时序',look:'真实kind=pd exchange启用/回退、host/TP、SHM flag/sleep/namespace、32/33/512/513分段、tag与padding、Gloo次数和CPU时间。区分P侧ACK→D poll、MIN→waiting、waiting→batch selection及首token。'},
      {name:'服务量化与独立恢复',look:'真实目标镜像、GPU、同模型/负载/缓存与并发，记录poll/admission p95、ACK到准入、TTFT/TPOT、完整请求及SLO goodput；队列异序/异长、tag wrap/跨机及异常超时、灰度回滚独立验收。'},
    ],
    branches:[
      {condition:'ACK及metadata已齐，多个D rank在MIN共识或等待其下一轮poll，CPU区间占主要admission gap',next:'隔离核对#63362本机SHM优化的实际启用、每rank队列契约和fallback；同真实负载比较poll和ACK→admission，保留完整终态及SLO。'},
      {condition:'metadata未齐、网络尚未完成、或post-MIN预算/调度等待才是瓶颈，或队列不一致',next:'先沿对应阶段排查；SHM不能补全状态、修复请求身份或解决GPU预算，异长/异序需独立根因和恢复；勿将作者GB300局部79%收益外推总TTFT。'},
    ],
    links:[
      {stage:'原理',title:'#63362：metadata gate 后本机TP SHM MIN',href:'/radar/sglang-pd-decode-shm-poll-admission-contract/#report-mechanism',task:'观察4rank等待、32/33/512/513、fallback、同序条件和tag回绕。'},
      {stage:'公开案例',title:'GB300真实admission配对与本地控制函数复验',href:'/radar/sglang-pd-decode-shm-poll-admission-contract/#report-evidence',task:'核对作者poll1.217→0.257ms、吞吐变化在噪声及本站合成4线程tag测试边界。'},
      {stage:'动手验证',title:'逐rank队列身份、metadata、真实时序与SLO',href:'/radar/sglang-pd-decode-shm-poll-admission-contract/#report-experiments',task:'控制跨机fallback与空/异长，追踪request、rank和完整服务输出。'},
      {stage:'补充反例',title:'P结果已就绪却还未提交KV是另一个阶段',href:'/field-guide/#pd-ready-result-post-gap',task:'把P侧结果退休/post前等待和D侧ACK后共识分开，避免错误归因。'},
    ],
    quiz:{context:'作者GB300 C32 poll→admission中位1.217→0.257ms，ACK→admission3.58→2.86ms，TTFT1745.1→1726.1ms，吞吐222.1→222.9tok/s/GPU变化在噪声。固定代码空队列直接return，非空异长报错。',question:'应如何验收D侧局部readiness优化？',choices:[
      {label:'poll快79%，因此预计全局TTFT与吞吐改善79%。',feedback:'局部控制段不是完整关键路径；实际作者TTFT仅约1.1%改善，吞吐未证实。'},
      {label:'确认每rank有序请求/metadata状态与实际共识、准入间隔，验证真实同负载的完整服务与回滚。',feedback:'正确。真实请求身份、相同poll顺序、空/非空与fallback都需要验；CPU/作者局部数据不能代替生产。'},
      {label:'只要队列长度一样，就能保证每个请求的状态一致。',feedback:'按位置MIN要求同一请求的跨rank顺序一致；同长度不能证明身份相同。'},
    ],correct:1},
    boundary:'#63362开放候选；作者GB300两host P/D matched out-of-tree backend，局部admission改善，吞吐+0.4%处于噪声。本站360控制组、32资格、6异长、真实tag方法4线程10步，无实际Gloo/OS跨进程SHM/GPU或H20/910。',
  },


  {
    id:'pd-rebootstrap-cache-accounting',short:'P/D回撤恢复后Prompt Cache命中异常',symptom:'同请求发生retract/rebootstrap后，usage里的cached_tokens突然归0或大于原输入token数，L1/L2/L3命中指标变化而实际服务cache复用可能未变。',question:'原始prompt命中被恢复attempt的计算复用覆写？首次P/D重复计量？还是监控聚合、真实cache identity或miss变化？',
    first:'按固定模型/镜像及同request/attempt，核对原prompt长度、首P reported total/device/host/storage、首D prebuilt追加、retract时输出长度与already_computed/reset、恢复P输入的prompt+output[:-1]与fresh counts、D resume commit、最终usage及指标分母。先证实统计漂移而非物理缓存性能变化。',
    evidence:[
      {name:'原始计数和分母',look:'同请求首P cache metadata的total/三级、原始prompt长度、首次D额外reuse/pre_len/ already_computed，最终原始usage对齐；区别恢复时的计算prefix长度与真实L1/L2/L3命中。'},
      {name:'回撤与真实handoff',look:'retract次数、retracted_stain、已有output ids、恢复prefill token序列和fresh hit、bootstrap_room identity、resume commit是否保留首次五字段；区分合法fake、room错配、MM/spec与实际模态支持。'},
      {name:'完整服务与独立收益',look:'真实目标版本/卡型、flush/多轮回撤/长输出、真实分层缓存和指标聚合分母；完整输出、正确性、恢复时间、TTFT/TPOT/goodput和实际计算/I/O。计数修复不等于节省卡或TPS提升，灰度回滚独立。'},
    ],
    branches:[
      {condition:'同一request旧original prompt count被rebootstrap fresh metadata覆写，尤其flush归0或超过原prompt',next:'复查#63357固定source首handoff与resume分支、reset和prebuilt计数；以同请求恢复复验原始usage，同时另记录实际recompute cache reuse。'},
      {condition:'首metadata本身非法，或没有回撤、真实物理miss/身份或聚合异常',next:'核对真实first count、cache key/state、层级资源/eviction与指标分母；该resume修复不做全局metadata范围校验，也不代表真实缓存性能改善。'},
    ],
    links:[
      {stage:'原理',title:'#63357：原始prompt缓存计数 vs rebootstrap新hit',href:'/radar/sglang-pd-rebootstrap-prompt-cache-accounting/#report-mechanism',task:'选择first/resume、flush/expanded、输出长度、room与spec/fake，观察五字段和输出。'},
      {stage:'公开案例',title:'固定真实方法1152组，384有效resume保持原计数',href:'/radar/sglang-pd-rebootstrap-prompt-cache-accounting/#report-evidence',task:'复验12/67与82/67分母、首次D-side追加分层、非法首次metadata不在修复范围。'},
      {stage:'动手验证',title:'真实首次、reset、resume与分层用量验收',href:'/radar/sglang-pd-rebootstrap-prompt-cache-accounting/#report-experiments',task:'固定真实模型和KV pool/流量，完整请求、真实cache I/O及usage指标分开对照。'},
      {stage:'补充反例',title:'CPU KV物理驻留不等于连续可达前缀',href:'/field-guide/#cpu-offload-prefix-self-eviction',task:'排除真实prefix miss与统计歧义，不把reported hit偏差直接当缓存性能。'},
    ],
    quiz:{context:'原prompt67、首次cached12(6/4/2)，已生成16后rebootstrap P输入82且fresh全命中。旧reported82/67，候选仍12/67。作者与本站均为CPU控制证据。',question:'此时如何理解cache命中率变化？',choices:[
      {label:'真实缓存命中从122%下降到17.91%，说明优化降低性能。',feedback:'原始prompt usage分母是67，恢复计算的82是另一轮prefix复用；reported计数修复不代表性能下降。'},
      {label:'单独测原始prompt用量和恢复计算实际复用，核对三级、room/attempt及完整业务，再判断真实缓存与SLO收益。',feedback:'正确。候选修复这一种覆写来源，首metadata或其它聚合错误仍需单独排查。'},
      {label:'只要候选usage不超过prompt，即证明全部KV物理数据正确和TPS提升。',feedback:'使用量统计与实际数据正确性/性能是独立验收，不能相互替代。'},
    ],correct:1},
    boundary:'#63357开放draft，作者CPU151 tests+480 subtests；本站1152真实控制/计数状态与6 Neuron wrapper，metadata/commit/transport用spy，无实际L1/L2/L3、GPU/H20/910或生产流量。',
  },


  {
    id:'pd-proxy-bootstrap-readiness',short:'P 健康但 P/D Proxy 503',symptom:'Mooncake P端health=200，代理仍503或Ready后首个路由因rank缺失失败，尚未证实KV交接。',
    question:'探针之后的bootstrap query失败、注册表为空/不完整，还是真实数据面和业务终态异常？',
    first:'固定代理/引擎版本与P实例清单、bootstrap地址、期望DP rank集合；按同启动世代关联P health、bootstrap query HTTP/JSON、实际rank→engine_id映射、后台任务退场、proxy ready和真实首请求。不要把探针通过等同跨机KV可用。',
    evidence:[
      {name:'控制面状态',look:'P health和/query分别的状态、连接/解析异常、重试间隔与请求/总启动时限及后台任务异常；是否多个P顺序注册。'},
      {name:'注册身份和真实路由',look:'期望实例与rank集合、实际DP size、engine_id/世代，路由选择的rank有无有效映射；空表、稀疏rank、坏字段、零P独立负控。'},
      {name:'真实请求和回退',look:'固定目标设备/连接器，真实KV传输启动/完成、有效首token与完整输出，失败率/p95 TTFT/TPOT、恢复、取消和灰度回滚。'},
    ],
    branches:[
      {condition:'P探针通过，但query瞬时503、连接失败、空表或解析失败，代理未Ready或无slot假Ready',next:'核对实际例程#79209的health+query重试范围，用有界恢复和持续失败反例；若真实配置/结构错误不要无限重试。'},
      {condition:'注册非空但rank不完整，或真实配对后仍有故障',next:'按期望rank集合/世代/engine身份检查路由。稀疏map可假Ready；数据面真正发起后才比较KV失败、完整业务和SLO；没有证据不判RDMA。'},
    ],
    links:[
      {stage:'原理',title:'Mooncake示例代理的 health→query→ready',href:'/radar/vllm-mooncake-proxy-bootstrap-ready-registration/#report-mechanism',task:'在动画中切换503、空map、稀疏rank、多个P与持续失败，区分重试、注册和真实路由。'},
      {stage:'公开案例',title:'118次实际注册函数与ASGI健康端点',href:'/radar/vllm-mooncake-proxy-bootstrap-ready-registration/#report-evidence',task:'对照6→36/54非空连续映射及6个稀疏假Ready，作者CPU测试与本站mock各自边界。'},
      {stage:'动手验证',title:'四阶段注册和上线成功门禁',href:'/radar/vllm-mooncake-proxy-bootstrap-ready-registration/#report-acceptance',task:'真实环境独立验证时限、完整映射、实际P/D请求和回退，证明稳定性而非仅HTTP。'},
      {stage:'补充反例',title:'SGLang按room动态查询DP rank的不同问题',href:'/field-guide/#pd-ipv6-bootstrap-control',task:'区分vLLM例程多个P注册表与SGLang单room动态DP注册条件，后者不能机械套用非空检查。'},
    ],
    quiz:{context:'示例代理 P health200、bootstrap 返回{1:{engine_id:p1}}，dp_size=len(map)=1，proxy Ready200。轮询按range(dp_size)产生rank0；没有实际KV发起。',question:'当前该如何判定？',choices:[
      {label:'Ready200，所以P/D可以正常接流量。',feedback:'rank0没有engine映射，ready事件不足以证明真实路由。'},
      {label:'观察到注册/路由边界违约：核对期望rank集、engine身份和启动世代，再独立验真实请求。',feedback:'正确。不能把非空表误当作完整注册，也不能从未发起传输推断RDMA。'},
      {label:'直接扩大RDMA重试和超时即可。',feedback:'注册结构问题不由数据面超时解决；先定位控制面。'},
    ],correct:1},
    boundary:'#79209 OPEN示例代理，54+5对源码/mock/ASGI实验、虚拟sleep及实际cycle；未测真实引擎、Mooncake KV、GPU/H20/910、K8s或AIGW；不建议直接修改生产。',
  },


  {
    id:'hicache-writeback-registration-boundary',short:'HiCache 写回 CUDA 参数错误',symptom:'HiCache staged write-back D2H 返回 CUDA invalid argument，单个KV页合法但连续合并可能跨Host registration。',
    question:'cache页或视图错位、CUDA注册区/合并run跨界，还是另一个真实CUDA错误？',
    first:'固定 SGLang commit、CUDA/PyTorch、设备和page_first/page_unified、真实page_size/stride/dtype、staging容量、Host allocator及registration chunk/hugepage；使用相对offset记录owning range、各K/V view与实际目的页和合并run的半开字节区间，不凭错误字符串直接认定根因。',
    evidence:[
      {name:'注册和页几何',look:'每个内部registration边界、copy unit=page_size×stride×element_size、OS/hugepage对齐和最后区长度；ranges源属、分配器契约与元数据是否完整。'},
      {name:'实际 D2H 与数据完整性',look:'同一写回的src/dst页、batch切点、JIT连续run、K/V view各offset，每条copy是否整个落在某一个registered range；合成控制与真实GPU CUDA异常、payload/guard/readback分开验证。'},
      {name:'服务和回退',look:'固定真实模型和负载的写回失败/时延、缓存实际IO、完整输出、TTFT/TPOT/goodput、取消回收，正式镜像/设备及灰度回滚。'},
    ],
    branches:[
      {condition:'两页各自合法，但连续合并run跨独立注册区；或内部注册边界仅对齐copy unit而非OS页',next:'隔离复查#63413 LCM和每view cuts并集，按capacity切分；先做真实GPU跨区及不同stream/guard负控，检查range元数据和最后区；不通过移除检查或盲调chunk limit掩盖。'},
      {condition:'实际run未跨区、合法元数据仍报错，或缺range/非等长内部chunk/越界',next:'先重建实际所有者/合法索引和完整CUDA错误链；缺元数据不能推断安全。若划区正确，改查其它kernel、shape、stream、设备内存生命周期，不将所有invalid argument归给同一PR。'},
    ],
    links:[
      {stage:'原理',title:'HiCache staged write-back 注册与K/V视图切点',href:'/radar/sglang-hicache-staged-writeback-registration-boundary/#report-mechanism',task:'切换页大小、stride、注册chunk、capacity与K/V偏移，直接比较连续copy是否落在一个区。'},
      {stage:'公开案例',title:'作者H200实际字节校验与本地430+组CPU控制',href:'/radar/sglang-hicache-staged-writeback-registration-boundary/#report-evidence',task:'区分作者H200 CUDA回归与本站实际注册/NumPy planner、独立oracle，保留缺range及非法索引负控。'},
      {stage:'动手验证',title:'实际注册、D2H跨度、字节与服务准出',href:'/radar/sglang-hicache-staged-writeback-registration-boundary/#report-acceptance',task:'独立采集真实比特及guard、完整输出、多负载SLO、发布与回滚，不能用CPU合成覆盖H20实际验证。'},
      {stage:'补充反例',title:'CPU KV物理驻留不等于连续可达前缀',href:'/field-guide/#cpu-offload-prefix-self-eviction',task:'写回合法、物理驻留和连续可达是三个不同判据，不等价命中或实际TPS。'},
    ],
    quiz:{context:'注册R0=[0,16)，R1=[16,32)，每cache page=8B。相邻目的页p1=[8,16)、p2=[16,24) 均合法，staging capacity=2，JIT将连续目的页合并为[8,24)。',question:'应先核验哪件事？',choices:[
      {label:'两个page都合法，所以合并copy必然合法。',feedback:'[8,24)不完全落入R0或R1；单页合法不足。'},
      {label:'检查每条合并run覆盖一个真实registered range，在边界切批，同时检查K/V view偏移与实际payload。',feedback:'正确。逻辑切点是必要的控制证据；真实cuda copy、guard与服务仍独立验收。'},
      {label:'把注册chunk无限扩大即可保证全部CUDA错误消失。',feedback:'无法保证分配器、OS/hugepage、索引及其它CUDA边界；不能盲改生产参数。'},
    ],correct:1},
    boundary:'#63413 OPEN候选；作者H200单GPU回归及单区微基准，本站48对注册与432对合法batch CPU抽取、无实际CUDA/Host pin/H20/910及生产流量；不得宣告生产已修。',
  },

  {
    "id": "ascend-rc2-ready-contract",
    "short": "Ascend rc2：变长累积、空输出、首请求500",
    "symptom": "Ascend升级候选Ready后，变长请求使MRoPE缓冲增长，A2/A3 MegaMoE dense drafter出现空答案/尾延迟，W4A8 grouped wo_a首请求失败。",
    "question": "三条独立的故障路径，是MRoPE分配寿命、DP同步mask契约，还是NZ/ND storage形状与地址？",
    "first": "固定vLLM-Ascend具体tag、镜像、CANN base及ops build、torch_npu、实际A2/A3/A5卡以及模型backend；按一个症状选最小复现，避免将预发布候选视为全量适配。",
    "evidence": [
      {
        "name": "变长内存",
        "look": "记录相同cache/table/axis/dtype下连续不同T、_rope_buffers、allocated/reserved和真实graph地址；超cap或异常T必须明确终止。"
      },
      {
        "name": "DP和mask",
        "look": "核对实际A2/A3 MegaMoE、fused MC2、dense drafter、DP ready、global_bs、x_active_mask及完整答复，不把guard返回值当真实性能。"
      },
      {
        "name": "首请求配重",
        "look": "实际2D/3D grouped wo_a、NZ/ND、weight_nz_mode、首请求及热更地址分别核对，确认真实NPU FRACTAL_NZ。"
      }
    ],
    "branches": [
      {
        "condition": "连续变长请求累计内存或超容量触发",
        "next": "隔离复查#28269与rc2固定容量，比较旧不同T buffer和候选复用；在目标卡长时重放、graph与空间重新验收。"
      },
      {
        "condition": "A2/A3空答或W4A8首请求报错",
        "next": "分别追#28061 DP-Sync与#28575 grouped storage，区分候选控制逻辑、实际目标卡算子和完整SLO；一个修复不覆盖另一个。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "rc2三类Ready后失败的交互回放",
        "href": "/radar/vllm-ascend-v035rc2-stability-upgrade-gates/#report-mechanism",
        "task": "切换真实CPU MRoPE序列、DP guard与grouped NZ分支。"
      },
      {
        "stage": "公开案例",
        "title": "作者A2/A3证据与rc2控制实验",
        "href": "/radar/vllm-ascend-v035rc2-stability-upgrade-gates/#report-evidence",
        "task": "区分作者原分支实测与当前固定tag CPU状态。"
      },
      {
        "stage": "动手验证",
        "title": "rc2四项准出证据",
        "href": "/radar/vllm-ascend-v035rc2-stability-upgrade-gates/#report-acceptance",
        "task": "列出版本、资源寿命、真实语义及回退条件。"
      },
      {
        "stage": "补充反例",
        "title": "Ascend rc1故障恢复边界",
        "href": "/radar/vllm-ascend-v035rc1-recovery-boundaries/#report-acceptance",
        "task": "对齐恢复/终态/资源结算，不以进程Ready代替。"
      }
    ],
    "quiz": {
      "context": "培训回放：三轴BF16容量8，旧T1..8保留8 buffer/1728B，rc2新1/384B。另有A2/A3 DP guard固定分支和grouped wo_a CPU控制证据，未实际跑NPU。",
      "question": "可以据此直接晋级生产候选吗？",
      "choices": [
        {
          "label": "可以，CPU三个分支通过就是生产兼容。",
          "feedback": "不同证据层：真实NPU/ACLGraph/MegaMoE通信、NZ packing及端到端请求未验。"
        },
        {
          "label": "分三类复验真实目标卡、匹配负载、完整输出与回滚，再独立评审。",
          "feedback": "正确。版本配套、内存寿命、通信和权重布局分别核对。"
        },
        {
          "label": "只需扩大显存，三类错误都能解决。",
          "feedback": "DP同步mask和NZ/ND layout不是显存容量同一原因。"
        }
      ],
      "correct": 1
    },
    "boundary": "rc2预发布，固定源码CPU控制与作者A2/A3局部测量不证明H20/910或目标生产SLO。"
  },
  {
    "id": "agent-guard-decision-contract",
    "short": "Agent 安全服务缺可靠概率或调用膨胀",
    "symptom": "Agent安全判断HTTP200但只有A/B文字；triad、多策略、长轨迹或双序导致实际guard调用远超任务数，甚至等待超时。",
    "question": "是远端概率证据不足，还是每块策略扇出、重复Prefill和串行请求导致整条决策变慢？",
    "first": "按任务、轨迹chunk、策略ID、顺序seat与模型revision关联，先核对原始FP32 head与A/B tokenizer映射、实际logprobs、缺证据状态和外层审批门；避免记录私有轨迹。",
    "evidence": [
      {
        "name": "概率契约",
        "look": "LocalHF原始FP32 head、thinking关闭，远端A/B logprobs是否齐全；精确、近似和硬文本不是同一证据。"
      },
      {
        "name": "载荷与聚合",
        "look": "实际forward数量、policy和chunk覆盖、dual_order正负映射、max风险与真实prefix命中、网关/引擎队列，保留未知和失败数。"
      },
      {
        "name": "完整业务门",
        "look": "模型verdict、必需策略是否已完成、外层权限和deadline；安全判断不替代工具授权，异常/超时不默认允许。"
      }
    ],
    "branches": [
      {
        "condition": "HTTP200但缺可靠A/B概率或有无效seat",
        "next": "隔离复核真实token IDs、接口和head数值，保留未知/拒绝；不以硬文本fallback代替完整风险证据。"
      },
      {
        "condition": "概率齐备但任务级延迟扩大",
        "next": "按同样策略集比较真实单/双序、分块、串行与合批、冷暖前缀；以完成率和任务级尾延迟评估，不把单次P50直接外推。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "SingGuard-RSI-4B的A/B读出与扇出",
        "href": "/radar/singguard-rsi-binary-decision-serving-gates/#report-mechanism",
        "task": "播放策略/分块/双序，从一条用户任务跟进所有seat。"
      },
      {
        "stage": "公开案例",
        "title": "作者96GB卡单策略及CPU协议复验",
        "href": "/radar/singguard-rsi-binary-decision-serving-gates/#report-evidence",
        "task": "分离作者单策略P50、实际CPU编译和真实目标引擎。"
      },
      {
        "stage": "动手验证",
        "title": "服务验收：数值、载荷、状态和授权",
        "href": "/radar/singguard-rsi-binary-decision-serving-gates/#report-experiments",
        "task": "构建真实A/B两侧、缺失、策略计数、冷暖、超时的成对结果。"
      },
      {
        "stage": "补充反例",
        "title": "真实Agent流量中的共享状态",
        "href": "/radar/agent-trace-replay-workload-fidelity-llmd/#report-mechanism",
        "task": "区分真实会话共享前缀和伪负载，不把字符串共同前缀当命中。"
      }
    ],
    "quiz": {
      "context": "合成轨迹7块，每块3条二元策略、双序，实际编译42 seat。一条远端响应仅返回文字，默认禁fallback。",
      "question": "当前可依据42条HTTP状态和安全文字放行工具吗？",
      "choices": [
        {
          "label": "42次都是HTTP200就算完整安全判断。",
          "feedback": "HTTP状态不能替代真实概率、所有必需策略和业务授权。"
        },
        {
          "label": "把单侧或缺失概率全部设为safe就能降低延迟。",
          "feedback": "缺证据必须明确记录未知或拒绝，不能改写判定以省时。"
        },
        {
          "label": "核对每个seat概率和执行授权，缺证据保留未知；任务级SLO另计。",
          "feedback": "正确。42是编译次数，不是实测耗时或授权。"
        }
      ],
      "correct": 2
    },
    "boundary": "SingGuard专用安全检查wrapper的合成CPU概率和作者单GPU单策略结果，不是目标设备风险校准或生产通过；不等同推理RSI。"
  },
  {
    "id": "cpu-kv-slot-lease-accounting",
    "short": "CPU KV key消失但slot/pending或lease未清",
    "symptom": "CPU offload查询miss后free槽位没有恢复、write pending持续偏高，或明明租约成员为空但MAX_LEASES名额不足。",
    "question": "是仍在写的物理slot必须延迟持有、完整slot归还缺失，还是逻辑租约对象续期未清？",
    "first": "固定实际镜像、offload spec及per-group layout、chunk→slots映射、writer任务/attempt与租约配置。区别key是否可查、slot是否可写、租约是否有成员三个问题；当前tiering多slot能力未启用不能当生产缺陷。",
    "evidence": [
      {
        "name": "可见性与写入生命周期",
        "look": "核对metadata removal、pending write、writer drain或安全终态、同key新chunk与原slot所有权；数据不可见不等于旧writer终止。"
      },
      {
        "name": "物理slot守恒",
        "look": "逐chunk完整slot tuple、_chunk_slots、_deferred_release_chunk_ids、free/pending；归还前后与实际mmap/NIXL写入独立验证。"
      },
      {
        "name": "租约与missing key",
        "look": "核对每个lease成员、resident/missing、MAX_LEASES、refresh剪枝与expiry heap；有missing key不是空租约。"
      }
    ],
    "branches": [
      {
        "condition": "writer终态后仍有孤儿slot或pending残留",
        "next": "复查#79240候选多slot归还契约；先确认实际per-group layout能力，保留writer安全门、单/多slot与重复释放负例，不用CPU计数代替真实设备。"
      },
      {
        "condition": "lease成员空但新租约额度仍不足",
        "next": "对照#79217的refresh prune三个空条件；保留有成员或可准入新key的租约，单独验证expiry sweep、真实工作负载与灰度回退。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "物理slot与逻辑lease交互回放",
        "href": "/radar/vllm-cpu-kv-deferred-slot-empty-lease-lifecycle/#report-mechanism",
        "task": "手动走写入、defer、writer终态与租约refresh、L3准入、expiry。"
      },
      {
        "stage": "公开案例",
        "title": "28对slot与48对lease固定方法",
        "href": "/radar/vllm-cpu-kv-deferred-slot-empty-lease-lifecycle/#report-evidence",
        "task": "辨别旧物理pending残留与逻辑空对象，区分latent和生产。"
      },
      {
        "stage": "动手验证",
        "title": "真实资源守恒与独立验收",
        "href": "/radar/vllm-cpu-kv-deferred-slot-empty-lease-lifecycle/#report-experiments",
        "task": "真实异步writer/非pending、超额度、并发、重复释放和完整服务。"
      },
      {
        "stage": "补充反例",
        "title": "CPU KV物理驻留并非连续前缀可达",
        "href": "/radar/vllm-cpu-kv-offload-self-eviction-prefix/#report-mechanism",
        "task": "区分容量可复用、逻辑key、prefix连续可达三个维度。"
      }
    ],
    "quiz": {
      "context": "教学：8个物理slot中2-slot chunk失败，defer后key不可查，free仍6、pending2，writer还未确认终止；另有空lease占用名额。",
      "question": "此时可以为了降低pending先把两个slot归还吗？",
      "choices": [
        {
          "label": "可以，既然key miss就不会再写。",
          "feedback": "旧writer可能继续写，key可见性和物理安全不同。"
        },
        {
          "label": "应等待writer安全终态后完整归还全部slot；空租约另验成员与新key。",
          "feedback": "正确。不能用逻辑配额替代物理释放，也不能把缺失但有成员的租约当空。"
        },
        {
          "label": "只清理全部lease就能确认物理slot释放。",
          "feedback": "MAX_LEASES对象数不等于物理slot数量。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79240和#79217仍开放；per-group layout在当前tiering spec明确False。本站CPU AST+合成policy，非真实writer/mmap/NIXL或目标生产。"
  },
  {
    "id": "nixl-prepare-sampling-population",
    "short": "NIXL传输慢：Prepare未观测或分母错位",
    "symptom": "P/D的NIXL Xfer变慢，host descriptor准备耗时不明；或新prepare histogram count与native post/xfer完成数不同。",
    "question": "是descriptor前置工作、成功make_prepped_xfer、submit/Post或完成观察；还是不同采样窗口/失败/遥测缺失造成口径差异？",
    "first": "固定vLLM/NIXL/UCX真实版本、Pull D或Push P发起侧、engine/rank/attempt与handle；同窗口同标签核对相邻scrape delta。先区分业务请求数、成功准备handle数和有native完成遥测数。",
    "evidence": [
      {
        "name": "Host准备计时",
        "look": "descriptor参数求值在make_prepped_xfer之前；真实函数开始/返回handle、CPU/锁与准备失败，不能把全部host排队算入prepare。"
      },
      {
        "name": "独立样本和窗口",
        "look": "nixl_prepare_time_seconds、Post/Xfer、失败和telemetry缺失；成功prepare单独上报，Post已经包含于Xfer，mixed READ可能多handle。"
      },
      {
        "name": "匹配服务与链路",
        "look": "固定模型、输入、descriptor数量、真实KV layout、transport和冷暖/并发，沿P结束、D准入、首有用输出定位；不直接加减不同histogram分位数。"
      }
    ],
    "branches": [
      {
        "condition": "准备均值或尾部升高，而native Xfer变化小",
        "next": "进一步隔离host descriptor构建/参数求值、make_prepped_xfer路径和CPU竞争；准备计时对成功样本，不把作者1K/32K差异当单一因果。"
      },
      {
        "condition": "prepare正常但Xfer慢，或计数分母不一致",
        "next": "保留真实提交失败、native telemetry缺失与跨窗口完成，排查post/链路/接收/准入；验证不同版本的上报方向与完整业务SLO。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "Prepare / Post / Xfer独立采样动画",
        "href": "/radar/vllm-nixl-prepare-post-xfer-sampling-contract/#report-mechanism",
        "task": "切换准备/完成窗口，观察独立计数、失败和遥测缺失。"
      },
      {
        "stage": "公开案例",
        "title": "H20两主机作者窗口和实际CPU复验",
        "href": "/radar/vllm-nixl-prepare-post-xfer-sampling-contract/#report-evidence",
        "task": "按1K与32K、Pull D与Push P、每handle分母核对实际源数据。"
      },
      {
        "stage": "动手验证",
        "title": "独立采样和真实链路验收",
        "href": "/radar/vllm-nixl-prepare-post-xfer-sampling-contract/#report-experiments",
        "task": "复验新读旧、准备失败/提交失败/缺完成遥测及同负载SLO。"
      },
      {
        "stage": "补充反例",
        "title": "实际ACK到D侧准入的独立时间边界",
        "href": "/radar/sglang-pd-decode-shm-poll-admission-contract/#report-evidence",
        "task": "ACK完成不等于D已入批，不用局部时间替代完整TTFT。"
      }
    ],
    "quiz": {
      "context": "教学：两handle准备100/300us，当前窗口prepare2、Xfer0；下一窗口一条提交失败、一条完成。",
      "question": "现阶段仅用prepare均值+Post P90+Xfer P90便能得到请求尾延迟吗？",
      "choices": [
        {
          "label": "可以，三个计时相加就是P90。",
          "feedback": "Post已经含于Xfer，prepare与完成样本人群/窗口不同。"
        },
        {
          "label": "不能。分别核对分母和时间窗，再对真实同请求Trace；缺遥测不等于失败。",
          "feedback": "正确。成功prepare可独立观察，业务SLO需要同请求完整证据。"
        },
        {
          "label": "Xfer0说明当前准备耗时必须是0ms。",
          "feedback": "零完成样本不代表没有准备工作，缺样本不是0时延。"
        }
      ],
      "correct": 1
    },
    "boundary": "#78983 OPEN，作者两台H20特定Qwen3-32B窗口；本站24对CPU真实方法、合成时钟与指标spy，Rust静态桶，非目标RDMA/生产加速。"
  },
  {
    "id": "post-warmup-freeze-gc",
    "short": "Ready 但GC未确认冻结",
    "symptom": "启动后出现 freeze_gc 连接异常，Ready日志却正常打印",
    "question": "是端口尚未绑定的短竞态、持久 TLS/HTTP 错误，还是实际冻结成功却缺少子进程证据？",
    "first": "固定实际引擎/启动世代，按真实时钟关联启动回调、HTTP bind、freeze请求结果及 scheduler/detokenizer状态；不记录认证密钥。",
    "evidence": [
      {
        "name": "初始化状态",
        "look": "端口监听、回调完成、请求发起及异常类别、实际耗时和probe。"
      },
      {
        "name": "冻结真正结果",
        "look": "HTTP成功不代替各worker GC证据；ConnectTimeout和SSLError也属ConnectionError。"
      },
      {
        "name": "业务完成",
        "look": "首个与稳态请求完整输出、启动预算、TTFT/TPOT，故障回滚。"
      }
    ],
    "branches": [
      {
        "condition": "连接竞态随后成功",
        "next": "区分实际失败次数及耗时；核对冻结结果和后续Ready，不能仅凭19次sleep 9.5秒断言整个流程的时长。"
      },
      {
        "condition": "HTTP/持久TLS/仍告警",
        "next": "区分鉴权、证书、服务地址、请求异常；隔离新镜像或回退，不能把正常Ready日志作为冻结成功。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "启动状态与首请求边界",
        "href": "/field-guide/#ready-first-request",
        "task": "区分进程启动、探针就绪、初始化完成和完整业务验证。"
      },
      {
        "stage": "公开案例",
        "title": "SGLang #63276固定源码与异常复验",
        "href": "/radar/sglang-ascend-post-warmup-gc-gdn-state-dtype/#report-evidence",
        "task": "作者仅A3启动声明，本站60组真实Python请求分支，无真实网络。"
      },
      {
        "stage": "动手验证",
        "title": "连接重试时间线：HTTP、TLS与恢复",
        "href": "/radar/sglang-ascend-post-warmup-gc-gdn-state-dtype/#agg-title",
        "task": "切换连接失败、ReadTimeout、TLS异常；观察每次重试与日志的差异。"
      },
      {
        "stage": "补充反例",
        "title": "GDN state dtype不是启动竞态",
        "href": "/radar/sglang-ascend-post-warmup-gc-gdn-state-dtype/#report-production",
        "task": "同报告另一独立候选，核对实际状态dtype、数值与业务完成。"
      }
    ],
    "quiz": {
      "context": "教学：第20次连接仍失败，warning后照常打印Ready。",
      "question": "这能证明什么？",
      "choices": [
        {
          "label": "Ready意味着GC冻结成功。",
          "feedback": "日志不包含冻结成功事实。"
        },
        {
          "label": "冻结未确认；应按实际异常和各子进程状态取证。",
          "feedback": "正确：不能从Ready推断freeze成功，9.5秒仅为sleep。"
        },
        {
          "label": "说明模型一定不能生成。",
          "feedback": "这条控制路径不直接证明模型输出失败。"
        }
      ],
      "correct": 1
    },
    "boundary": "#63276 Draft OPEN，作者A3声明；本站合成HTTP60组，不执行真实网络、鉴权、生产探针。"
  },
  {
    "id": "kv-bf16-silent-quality",
    "short": "KV dtype 静默错答",
    "symptom": "模型Ready、HTTP200、TPS正常，但准确率或输出语义突然严重劣化",
    "question": "是resolved FP16 model / BF16 target KV 不匹配，其他kernel/量化兼容性，还是权重或请求语义问题？",
    "first": "固定实际镜像、权重revision、resolved model和KV dtype、attention backend、target与draft独立配置；先保留同采样/同请求的合法匹配对照，出现严重错误时阻止切流。",
    "evidence": [
      {
        "name": "实际配置",
        "look": "不是原始CLI；解析后的model dtype、KV pool真实dtype、backend、显式/auto、独立draft。"
      },
      {
        "name": "正确性与负控",
        "look": "同输入/采样/权重，合法和非法配置；完整输出、精度集、长上下文、cache hit/miss。"
      },
      {
        "name": "上线与恢复",
        "look": "真实目标SKU、实际版本/插件hook、回滚、完整stream、p95 TTFT/TPOT/goodput。"
      }
    ],
    "branches": [
      {
        "condition": "resolved target BF16 KV与FP16/FP32 model",
        "next": "对照#63448的启动早拒绝候选，回到合法已验证配置；不要以dummy启动或HTTP200替代真实模型验证。"
      },
      {
        "condition": "配置匹配但输出不对",
        "next": "检查其他backend/量化、draft、权重/输入和KV身份，按成对实验排除，不能归因所有静默错答。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "KV ownership与计算身份",
        "href": "/field-guide/#kv-identity",
        "task": "区分缓存命中、计算身份和格式正确性。"
      },
      {
        "stage": "公开案例",
        "title": "作者A100 GSM8K-200 96.5%→2%负例",
        "href": "/radar/sglang-target-kv-bf16-model-dtype-silent-corruption-gate/#report-evidence",
        "task": "明确特定Muse模型、worktree、FlashInfer和三臂，不外推所有硬件。"
      },
      {
        "stage": "动手验证",
        "title": "实际CPU bit-view与dtype门",
        "href": "/radar/sglang-target-kv-bf16-model-dtype-silent-corruption-gate/#kbg-title",
        "task": "选择FP16 model / BF16 KV，再切换BF16和auto；看同16位bits重解释不同。"
      },
      {
        "stage": "补充反例",
        "title": "GDN状态计算与持久化dtype",
        "href": "/radar/sglang-ascend-post-warmup-gc-gdn-state-dtype/#report-mechanism",
        "task": "两种dtype风险不同；计算状态可转换不等价任意KV池兼容。"
      }
    ],
    "quiz": {
      "context": "教学：FP16 + BF16 KV，HTTP200但GSM8K前200题仅4题正确；合法配置192题正确。",
      "question": "什么是合理的上线选择？",
      "choices": [
        {
          "label": "TPS正常，继续切流。",
          "feedback": "吞吐不能代替生成正确性。"
        },
        {
          "label": "任何BF16 KV都禁止。",
          "feedback": "候选只拒绝非BF16 model配BF16 target KV。"
        },
        {
          "label": "阻止不合法组合切流，核实实际配置和合法负控，再做完整模型质量验证。",
          "feedback": "正确，区分启动门与独立业务正确性。"
        }
      ],
      "correct": 2
    },
    "boundary": "#63448 OPEN，作者A100特定worktree；本站27真实hook与12 CPU bit示例，非GPU FlashInfer错误复现。"
  },
  {
    "id": "spec-triton-graph-headroom",
    "short": "投机解码 CUDA Graph OOM",
    "symptom": "模型权重、KV pool看似已装下，但启用投机解码后捕图OOM或默认并发异常",
    "question": "是model/KV常驻容量不足、deterministic Triton high split partial、verify/extend死缓存，还是瞬时capture峰值超过non-static余量？",
    "first": "锁定首次OOM的rank和阶段、实际引擎版本、model context/TP/attnDP、spec steps/topk/draft_tokens/RS、backend、graph max_bs和真实设备余量；不先盲目调低mem_fraction。",
    "evidence": [
      {
        "name": "形状与估算",
        "look": "真实context、split tile / num splits、target/draft geometry、SWA、TBO/adaptive，逐rank bytes。"
      },
      {
        "name": "捕图实际峰值",
        "look": "target prefill/verify、draft prefill/decode/extend，allocated/reserved、最终可见余量，明确capture与persistent区别。"
      },
      {
        "name": "默认与业务",
        "look": "显式并发、PD prefill、autoKV和48 floor旁路；实际正确性、完整输出及SLO、回滚。"
      }
    ],
    "branches": [
      {
        "condition": "OOM发生在verify或draft extend、检测死decode partial",
        "next": "对照#63432，核实actual shape、runs_decode、prefix索引、顺序共享证据；比较同配置实际峰值。"
      },
      {
        "condition": "原始cap不足48或存在旁路",
        "next": "候选默认仍可能48或跳过；需要隔离真机捕图、负载/并发验收，不能把22%经验值当硬显存保证。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "实际设备和可见HBM核验",
        "href": "/radar/accelerator-sku-evidence-h20-910c-950pr-dt/#report-production",
        "task": "先核实际设备/rank、HBM和运行时池口径，再算预算。"
      },
      {
        "stage": "公开案例",
        "title": "作者10.5GiB静态buffer与H100专项",
        "href": "/radar/sglang-spec-triton-graph-buffer-headroom-default-cap/#report-evidence",
        "task": "作者earlier CI成功，当前head base CI cancelled；分别看形状数学与实际GPU捕图。"
      },
      {
        "stage": "动手验证",
        "title": "改变TP、ctx和fraction：真实固定源码预算",
        "href": "/radar/sglang-spec-triton-graph-buffer-headroom-default-cap/#sth-title",
        "task": "选择TP1大ctx、0.9或特殊tiny headroom，核对raw cap与48 floor。"
      },
      {
        "stage": "补充反例",
        "title": "Engram长Prefill临时显存OOM",
        "href": "/field-guide/#engram-prefill-scratch-oom",
        "task": "区别临时FP32量、常驻cache与CUDA Graph捕图，不能以单个tensor推断整机峰值。"
      }
    ],
    "quiz": {
      "context": "教学：VRAM cap算出0，默认函数返回48。",
      "question": "是否可以认定48一定能稳定捕图？",
      "choices": [
        {
          "label": "可以，因为算法已经把显存算过了。",
          "feedback": "48下限可能超过启发式预算。"
        },
        {
          "label": "不能，核对实际覆盖路径和逐rank捕图峰值，再验业务。",
          "feedback": "正确，默认值不是硬安全容量。"
        },
        {
          "label": "只要把mem_fraction_static提高即可。",
          "feedback": "会进一步缩小non-static余量，必须按实际负载验证。"
        }
      ],
      "correct": 1
    },
    "boundary": "#63432 OPEN，作者earlier H100验收和proxy记录；本站209 CPU数学，不运行GPU或承诺H20/910效果。"
  },
  {
    "id": "moriio-write-terminal-peer",
    "short": "MoRIIO WRITE失败后D侧deferred",
    "symptom": "空闲后一条WRITE出错，后续走Prefill的请求全在Decode deferred，直连D仍可用",
    "question": "是P错误通知缺失、仍有WR访问目的块，还是旧peer的QP、MR/session在反复复用？",
    "first": "固定实际P/D引擎与MoRI版本、同request/attempt/transfer id及目标rank、writer数；同步P端WRITE status/底层WR终态、D端请求状态与目的块owner，不能按超时直接回收。",
    "evidence": [
      {
        "name": "跨层终态",
        "look": "MoRI实际版本（#907）、全部WR终态，明确pending与Failed区别，留后续late-write证据。"
      },
      {
        "name": "完成与通知",
        "look": "writer PP/TP sender、expected writers、write_failed是否实际到达及D侧聚合、source ACK和目的块owner。"
      },
      {
        "name": "会话与恢复",
        "look": "真实peer base及DP/TP变种、MR/QP、六张cache、deregister及新握手、其它peer、完整请求/SLO。"
      }
    ],
    "branches": [
      {
        "condition": "pending或旧MoRI只报告首个WR失败",
        "next": "禁止根据timeout或旧Failed直接让D复用。核验真实WR停止栅栏，v1.2.6 #907只是公开版本能力；确认实际镜像和混版本。"
      },
      {
        "condition": "确证WR停止，但D deferred且peer无法恢复",
        "next": "查实际write_failed投递与全部writer齐套；核对精确peer缓存回收、v1.2.6 #1157底层reset及新MR/QP，保留健康peer负控和灰度回滚。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "P/D实际数据和控制交接",
        "href": "/field-guide/#pd-handoff",
        "task": "区分KV数据就绪、控制消息、D准入。"
      },
      {
        "stage": "公开案例",
        "title": "作者MI300X/Pollara故障与MoRI正式版本",
        "href": "/radar/vllm-moriio-write-terminal-failure-peer-recovery/#report-evidence",
        "task": "核对空闲后故障、旧1.2.4、作者尚待完整soak。"
      },
      {
        "stage": "动手验证",
        "title": "writer聚合、终态与peer缓存实验",
        "href": "/radar/vllm-moriio-write-terminal-failure-peer-recovery/#mwr-title",
        "task": "选择pending与failed，观察writer失败仍等全部报告；测试端口前缀碰撞。"
      },
      {
        "stage": "补充反例",
        "title": "RDMA提交失败与credit退场",
        "href": "/field-guide/#rdma-wr-credit-drain",
        "task": "不要将上层状态计数直接等价底层WR终止。"
      }
    ],
    "quiz": {
      "context": "教学：一条status Failed、另一条pending。D块已分配，P准备发write_failed后释放目的块。",
      "question": "下一步？",
      "choices": [
        {
          "label": "发送失败并立即释放D块。",
          "feedback": "pending仍可能late write，旧MoRI Failed也可能提前。"
        },
        {
          "label": "先证明全部WR不会再访问目的块，并核对底层版本；再按writer聚合通知。",
          "feedback": "正确。不能跳过真实投递及所有writer应答。"
        },
        {
          "label": "重启EPP就一定恢复。",
          "feedback": "作者故障中EPP/Envoy重启无效，需定位P侧peer与D状态。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79250 Draft OPEN，作者MI300X/Pollara/mori1.2.4，完整3轮恢复/900s soak未结；本站190CPU控制对照，无真实RDMA。官方v1.2.6 #907/#1157分别核验。"
  },
  {
    "id": "dbo-first-error-handoff",
    "short": "DBO microbatch 异常后 join挂死",
    "symptom": "启用双微批重叠，一个worker报OOM或expert compute异常，兄弟等待Event，caller join不返回",
    "question": "是本地DBO接棒/启动barrier没有解除，还是已提交的跨rank collective/设备等待？",
    "first": "固定实际引擎、microbatch/schedule、DP/EP/TP拓扑、首异常rank和线程栈；沿Event.wait、Barrier、finish join、已发collective与远端错误定位。先保留第一个异常而非只统计后续timeout。",
    "evidence": [
      {
        "name": "本地控制",
        "look": "首异常ubatch、共享first-error、等待Event/Barrier、线程退出、context注册与_pending_finish清理。"
      },
      {
        "name": "跨rank与资源",
        "look": "同一collective及所有参与rank，GPU/通信实际已发任务与超时、资源清理。"
      },
      {
        "name": "端到端及复用",
        "look": "客户端完整失败或结果、SLO、同runner下一轮、worker存活与回滚；本地退出不能代替远端。"
      }
    ],
    "branches": [
      {
        "condition": "兄弟在CPU Event.wait，caller join无进展",
        "next": "核对#77825共享abort、首错保护和startup barrier break；隔离实际模型前后yield失败及cleanup注入，检查同runner复用。"
      },
      {
        "condition": "本地线程退出但其它rank仍在通信",
        "next": "定位已发collective与transport timeout；候选仅本地CPU handoff，不能用本地错误回传判断全局安全停止。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "EP热rank及同步故障域",
        "href": "/field-guide/#wide-ep-hot-rank",
        "task": "分开微批控制、GPU计算和跨rank通信等待。"
      },
      {
        "stage": "公开案例",
        "title": "作者不同head的H20-3e/H200故障复现",
        "href": "/radar/vllm-dbo-microbatch-first-error-handoff-abort/#report-evidence",
        "task": "当前CPU验证与旧head真机97测试分开；旧peer约101s仍超时。"
      },
      {
        "stage": "动手验证",
        "title": "真实线程Event回放及同runner复用",
        "href": "/radar/vllm-dbo-microbatch-first-error-handoff-abort/#dba-title",
        "task": "切换微批0/1、startup、cleanup和yield次数，观察原cause以及复用。"
      },
      {
        "stage": "补充反例",
        "title": "传输终态与peer恢复",
        "href": "/radar/vllm-moriio-write-terminal-failure-peer-recovery/#report-mechanism",
        "task": "本地控制释放和实际跨机传输停止是不同契约。"
      }
    ],
    "quiz": {
      "context": "教学：本地first error已报告，远端rank仍在等待一个已发collective。",
      "question": "可以认定服务已经完成无损恢复？",
      "choices": [
        {
          "label": "可以，本地join返回等于整个DP/EP都结束。",
          "feedback": "本地线程和远端已发通信独立。"
        },
        {
          "label": "否，继续确认真实通信终态、资源清理、下一个完整请求和回滚。",
          "feedback": "正确。first error和端到端恢复各验。"
        },
        {
          "label": "只要增加重试就能证明安全。",
          "feedback": "重试不保证原有通信停止或资源无残留。"
        }
      ],
      "correct": 1
    },
    "boundary": "#77825 OPEN，当前head作者CPU；本站70真实thread/合成GPU。旧H20-3e/H200结果不能视为当前版本或目标H20/910生产证明。"
  },
  {
    "id": "kv-preemption-spill-reuse",
    "short": "CPU KV抢占写回：少量复用等大job",
    "symptom": "抢占后TPOT抖动，下一步仅复用少量GPU block，却被大量CPU offload写回阻塞",
    "question": "是空闲块不足，还是复用的块落入未完成大job、必须等待前序copy？",
    "first": "固定实际引擎、模型和流量，记录victim block/owner、free queue、manager准入subset、下一step复用集合及每job提交完成；不能用KV命中率推断等待。",
    "evidence": [
      {
        "name": "复用集合",
        "look": "Core实际下一step分配、同step被覆写的urgent集合、null占位与hybrid groups。"
      },
      {
        "name": "写回与fence",
        "look": "prepare_store是否只调用一次、每job src/dst及fence、copy完成、真实带宽与等待。"
      },
      {
        "name": "输出与业务",
        "look": "完整回读/重算和前缀状态，重抢占负载下TTFT/TPOT/goodput、CPU metadata及回滚。"
      }
    ],
    "branches": [
      {
        "condition": "仅少量复用，等待却覆盖整次spill",
        "next": "对照#79251 urgent先独立，其他按末token位置及8/16/32分job；核实ordinary None与empty set路径区别。"
      },
      {
        "condition": "job已缩小，但完整输出或服务SLO仍异常",
        "next": "验证真实GPU copy fence、CPU manager接受子集、状态回读和提交开销；不能把模拟块数当实测加速。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "CPU KV槽位租约与可用容量",
        "href": "/field-guide/#cpu-kv-slot-lease-accounting",
        "task": "区分可分配容量、pending与等待。"
      },
      {
        "stage": "公开案例",
        "title": "作者真实scheduler/manager、模拟copy结果",
        "href": "/radar/vllm-cpu-kv-preemption-spill-reuse-order-jobs/#report-evidence",
        "task": "核对454/429/379→0的假设，非GPU实测。"
      },
      {
        "stage": "动手验证",
        "title": "抢占分job与下一step复用",
        "href": "/radar/vllm-cpu-kv-preemption-spill-reuse-order-jobs/#ksr-title",
        "task": "切换urgent、group、block数，观察哪些数据真正需要等。"
      },
      {
        "stage": "补充反例",
        "title": "CPU KV满载首miss与自驱逐",
        "href": "/field-guide/#cpu-offload-prefix-self-eviction",
        "task": "写回减少等待不等价于前缀可达或正确性。"
      }
    ],
    "quiz": {
      "context": "教学：480块victim，下一step只复用4块，作者模拟copy下等待下降至0。",
      "question": "能直接据此报线上TPOT提升？",
      "choices": [
        {
          "label": "可以，等待块数下降就等于线上TPOT下降。",
          "feedback": "模拟copy没有实际GPU fence和CPU排队。"
        },
        {
          "label": "不能；先验证实际复用和copy终态，再对照完整输出及真实SLO。",
          "feedback": "正确。只减少本次等待，不代表总copy字节或服务吞吐改善。"
        },
        {
          "label": "可以取消所有fence。",
          "feedback": "真实copy未完成时释放或覆写可能破坏KV。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79251 Draft；本站384组真实base/head Python方法，合成block表和subset。作者真实CPU scheduler/manager模拟copy；H20/910与实际SLO待验。"
  },
  {
    "id": "gdn-kkt-numerical-gates",
    "short": "GDN kernel：输出可重复却可能错",
    "symptom": "同配置重复请求出现logprobs数值漂移、EOS异常或NaN；也可能每次输出相同却偏离参考",
    "question": "实际执行了哪个kernel？是重复性、数值参考还是完整服务终态失败？",
    "first": "先固定实际镜像/tag/patch、GPU/driver/Triton、模型、backend、autotune配置、输入和缓存初态；从同输入同配置重复，到独立reference，再到真实co-batch/完整stream。",
    "evidence": [
      {
        "name": "运行身份",
        "look": "实际GDN路径、tag与候选，BK/K/warps及shape；区分已合并beta后移与OPEN剪枝。"
      },
      {
        "name": "重复与参考",
        "look": "同条件多次；明确独立reference、误差容限、state；不同batch形态另测。"
      },
      {
        "name": "业务准出",
        "look": "复用既有质量suite，真实完整请求、TTFT/TPOT、灰度回滚；不以kernel基准代替服务。"
      }
    ],
    "branches": [
      {
        "condition": "同条件结果不一致或出现NaN",
        "next": "复核实际kernel配置与版本；H20旧#65385、H100 #67812和OPEN #65927不可混为同一版本。"
      },
      {
        "condition": "结果逐bit相同但偏离独立reference",
        "next": "仍不准出；检查精度、运算顺序与state，真实batch负控；中间差异也要看业务终态，不必反向推断必错。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "KV dtype静默精度回归",
        "href": "/field-guide/#kv-bf16-silent-quality",
        "task": "Ready、重复、数值正确性各有不同证据。"
      },
      {
        "stage": "公开案例",
        "title": "H20/H100作者数值结果和tag边界",
        "href": "/radar/vllm-gdn-kkt-repeatability-reference-serving-three-gates/#report-evidence",
        "task": "对照不同作者/版本设备，不把小样本质量差当收益。"
      },
      {
        "stage": "动手验证",
        "title": "独立参考与FP32舍入反例",
        "href": "/radar/vllm-gdn-kkt-repeatability-reference-serving-three-gates/#gkd-title",
        "task": "选择不同运算顺序，确定重复性不等于参考正确。"
      },
      {
        "stage": "补充反例",
        "title": "FP8缩放与业务质量验收",
        "href": "/field-guide/#glm54-fp8-scale-quality-gate",
        "task": "在相同实际路径上绑定参考与业务终态。"
      }
    ],
    "quiz": {
      "context": "教学：同一FP32加法顺序重复5次都得到0，独立数学reference为2^-24。",
      "question": "如何准出？",
      "choices": [
        {
          "label": "通过，因为五次逐bit相同。",
          "feedback": "重复一致只证明固定条件稳定。"
        },
        {
          "label": "不能通过reference门，定位误差；同时独立确认实际kernel路径和完整服务。",
          "feedback": "正确。先约定容差，不能由重复性替代reference与业务验证。"
        },
        {
          "label": "只看kernel吞吐提升就够了。",
          "feedback": "吞吐不能证明输出正确或真实服务稳定。"
        }
      ],
      "correct": 1
    },
    "boundary": "#67812已合并beta后移、v0.36.0保留27配置；#65927 OPEN Hopper候选15；H20旧issue和H100作者实验分开。本站六排列真实CPU FP32，非GPU kernel测量。"
  },
  {
    "id": "mooncake-two-plane-recovery",
    "short": "Mooncake Master健康、get持续失败",
    "symptom": "缓存池master仍返回命中，但get/put超时，引擎重复重算或请求超时",
    "question": "控制面正常是否掩盖真正peer数据面故障？熔断后重算与恢复是否真的稳定？",
    "first": "固定实际引擎、Mooncake SDK、direct/lookup RPC、load policy、peer与同request/attempt；分别收集exists和实际get/put错误码、RPC耗时、重算以及完整终态。",
    "evidence": [
      {
        "name": "实际故障平面",
        "look": "master RPC与storage peer真实字节，-800/-901、key miss、容量和错误分类分开。"
      },
      {
        "name": "熔断与恢复",
        "look": "每进程breaker状态、pending plane、session start、真实byte probe、cleanup、其它peer。"
      },
      {
        "name": "业务与降级",
        "look": "首个故障请求/后续分别，完整输出，prefill重算压力、TTFT/TPOT/goodput与回滚。"
      }
    ],
    "branches": [
      {
        "condition": "exists正常而peer持续-800",
        "next": "核验#26147当前pending恢复集合与真实byte probe；session成功不能清除transfer问题。"
      },
      {
        "condition": "快速失败后读回恢复，但服务P95仍高",
        "next": "核对重算带来的真实prefill和资源队列，首请求与后续分开；同路径完整终态与灰度回滚。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "缓存故障域与重算边界",
        "href": "/field-guide/#cache-failure-domain",
        "task": "先定位控制和数据，分开实际cache hit与可读性。"
      },
      {
        "stage": "公开案例",
        "title": "作者910B4早期故障注入",
        "href": "/radar/ascend-mooncake-two-plane-circuit-breaker-recovery/#report-evidence",
        "task": "首个请求仍13.110s；后续0.31s只是作者单并发。"
      },
      {
        "stage": "动手验证",
        "title": "两平面真实CPU源码事件回放",
        "href": "/radar/ascend-mooncake-two-plane-circuit-breaker-recovery/#mcb-title",
        "task": "让metadata恢复、session正常，观察仍pending transfer。"
      },
      {
        "stage": "补充反例",
        "title": "真实WRITE终态和peer恢复",
        "href": "/field-guide/#moriio-write-terminal-peer",
        "task": "cleanup与资源终态不能被上层状态替代。"
      }
    ],
    "quiz": {
      "context": "教学：冷却后master probe成功，layerwise session start也成功，真实byte transfer仍未成功。",
      "question": "现在可认为KV Pool恢复？",
      "choices": [
        {
          "label": "可以，session成功就是可读。",
          "feedback": "session建立没有证明字节真实传输。"
        },
        {
          "label": "不可；先证明pending transfer恢复及真实完整请求。",
          "feedback": "正确。还需区分各进程及实际重算压力。"
        },
        {
          "label": "只需要更低timeout，无需核对数据面。",
          "feedback": "timeout是单次等待限制，不解决数据内容和恢复。"
        }
      ],
      "correct": 1
    },
    "boundary": "#26147 OPEN，作者较早910B4 b656cb8单卡、TP1 colocated，当前head真机、P/D、多peer、A3/A5待；本站36组CPU真实状态机，无RDMA/NPU。"
  },
  {
    "id": "kvpool-resolved-dtype-signature",
    "short": "KV同宽却错误命中",
    "symptom": "同模型同前缀，在共享KV Pool不同卡/精度时命中对象长度相同，但输出/indexer异常",
    "question": "实际resolved dtype、scale、flag和group布局是否相等？同key是否因缺失签名而碰巧相同？",
    "first": "固定真实writer/reader模型权重、完整cache spec及scale、PP/TP/PCP/DCP、实际CP/PP/hybrid key；对照remote hit及禁cache重算。",
    "evidence": [
      {
        "name": "有效数据身份",
        "look": "真实resolved dtype/dtypes而非auto字面、scale_dim/scale_dtype/flags、全局group。"
      },
      {
        "name": "布局与命中",
        "look": "三条真实layout摘要、每PP scheduler/worker投影、完整key和旧版兼容；缺global时标未知。"
      },
      {
        "name": "数值与业务",
        "look": "真实远端读回/重算、正确性、cache冷启动/命中变化及完整SLO。"
      }
    ],
    "branches": [
      {
        "condition": "FP8与INT8同宽、原版本digest相同",
        "next": "核对#28486是否真正应用及命中CP/PP/hybrid路径，禁止错布局复用。"
      },
      {
        "condition": "候选hash相同但global spec缺失",
        "next": "实际legacy owner组可能省略，auto无法fallback；同key不证明兼容，需实际配置及数据验证。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "完整KV缓存身份",
        "href": "/field-guide/#kv-identity",
        "task": "模型、prefix、数据格式和分片均独立。"
      },
      {
        "stage": "公开案例",
        "title": "作者910B4小模型与spec测试",
        "href": "/radar/ascend-kvpool-resolved-dtype-layout-identity/#report-evidence",
        "task": "远程hit128/188，非真正跨卡大模型复验。"
      },
      {
        "stage": "动手验证",
        "title": "三条实际digest与缺失签名",
        "href": "/radar/ascend-kvpool-resolved-dtype-layout-identity/#ald-title",
        "task": "选择global vs legacy、auto vs显式、fp8/int8。"
      },
      {
        "stage": "补充反例",
        "title": "KV dtype静默正确性",
        "href": "/field-guide/#kv-bf16-silent-quality",
        "task": "长度相同/Ready不证明数值正确。"
      }
    ],
    "quiz": {
      "context": "教学：两个部署同为auto，FP8与INT8都是2048B，缺global且legacy全部组省略后key相同。",
      "question": "怎样判定？",
      "choices": [
        {
          "label": "同key同大小，直接复用。",
          "feedback": "长度和key不足以证明数据语义一致。"
        },
        {
          "label": "缺证据；补全真实resolved dtype和group，并用远端回读/重算检验。",
          "feedback": "正确。合成legacy反例不证明实际部署可达，也不能判定安全。"
        },
        {
          "label": "把原始auto hash进去就能隔离。",
          "feedback": "同原始配置不能区分不同实际dtype。"
        }
      ],
      "correct": 1
    },
    "boundary": "#28486 OPEN，作者910B4 小模型、早期CI与合成spec边界；本站144组固定源码哈希，不证明真实跨卡服务。"
  },
  {
    "id": "tool-history-template-revision",
    "short": "工具历史模板热修复",
    "symptom": "模型权重没变，工具调用历史中的bool/null或结构化响应却有异常",
    "question": "出错的是历史渲染、模型新生成、输出parser/schema还是业务终态？制品与内嵌模板版本是否一致？",
    "first": "固定权重/容器、内嵌和外置chat_template、tokenizer、parser、客户端schema；保留同一工具历史及真实输出stream。先隔离输入prompt，再核对解析与终态，不以HTTP200当正确。",
    "evidence": [
      {
        "name": "制品身份",
        "look": "safetensors/容器OID、模板SHA；GGUF头部和相对tensor offset，样本不代全量。"
      },
      {
        "name": "输入历史",
        "look": "typed arguments、role/包装、实际prompt/token IDs、缓存身份；bool/null及字面字符串。"
      },
      {
        "name": "输出与准出",
        "look": "独立生成、解析/schema与工具执行、完整stream、实际SLO和灰度。"
      }
    ],
    "branches": [
      {
        "condition": "旧None在nullable schema保持字符串",
        "next": "核对Dory新模板tojson与固定解析器；boolean旧大写可能仍可coerce，不能泛化。"
      },
      {
        "condition": "GGUF文件hash改了、tensor描述符和少量样本相同",
        "next": "确认内嵌/外置模板实际选用和完整内容校验，少量样本不能证明全张量不变。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "工具解析边界与完整终态",
        "href": "/field-guide/#tool-parser-name-grammar",
        "task": "分开语法、schema和业务。"
      },
      {
        "stage": "公开案例",
        "title": "Dory两次制品修订及真实GGUF头",
        "href": "/radar/dory2-tool-history-template-argument-type-contract/#dgh-title",
        "task": "固定头和相对offset，样本覆盖0.0582%/0.1032%。"
      },
      {
        "stage": "动手验证",
        "title": "真实Jinja+schema函数对照",
        "href": "/radar/dory2-tool-history-template-argument-type-contract/#dta-title",
        "task": "区别bool旧仍可解析、旧None、字面字符串null。"
      },
      {
        "stage": "补充反例",
        "title": "同一版本缓存身份",
        "href": "/field-guide/#kv-identity",
        "task": "模板或tokenizer变化需实际输入token与缓存身份校验。"
      }
    ],
    "quiz": {
      "context": "教学：safetensors权重OID未变，外置template变化；GGUF blob−64B且头和三处样本匹配。",
      "question": "是否可以跳过服务回归？",
      "choices": [
        {
          "label": "可以，模型没换。",
          "feedback": "历史prompt、tokenizer/parser及工具行为可能变。"
        },
        {
          "label": "不可以，按真实制品/template与schema核验完整请求。",
          "feedback": "正确。GGUF少量样本不证明全量张量，真实服务另验。"
        },
        {
          "label": "仅检查工具参数可被JSON解析即可。",
          "feedback": "JSON可解析不等于schema或业务正确。"
        }
      ],
      "correct": 1
    },
    "boundary": "固定NVIDIA模型仓库与推荐vLLM fork；96 Jinja/CPU控制、GGUF全头和少量数据样本，未运行真实模型/stream/H20/910。"
  },
  {
    "id": "ascend-310p-async-sampling-staging",
    "short": "Chunked Prefill提前错发首字",
    "symptom": "长prompt异步chunked prefill下首字早出、与完整prompt greedy结果不一致",
    "question": "非末chunk的采样门本应0，是否在异步消费前被后续step覆盖？",
    "first": "固定实际卡/runner路径、镜像版本、async/chunk配置、完整prompt与同采样，先校验完整上下文的首个有效token和输出终态；对照chunk+sync、nonchunk+async。",
    "evidence": [
      {
        "name": "真实gate与槽位",
        "look": "同request/step seq_len/prefill_len、num_sampled/rejected、staging槽和引用。"
      },
      {
        "name": "异步时序",
        "look": "H2D/D2H、copy_event、在途批次上限和池wrap；不要把相同门值当安全。"
      },
      {
        "name": "业务与准出",
        "look": "同完整prompt的greedy参考、SSE终态、长短负载、实际SLO、抢占/MTP及回滚。"
      }
    ],
    "branches": [
      {
        "condition": "错误首token出现在非末chunk",
        "next": "核对310P普通sample #28246单槽覆写，控制门计算与后续读回分开。"
      },
      {
        "condition": "当前候选池深≥配置，但仍有错答",
        "next": "核实实际in-flight及真实DMA/fence，MTP/rejection branch独立；不得用CPU控制替代真机。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "TTFT计时与首个有用输出",
        "href": "/field-guide/#ttft-clock-evidence",
        "task": "低TTFT不等于正确输出。"
      },
      {
        "stage": "公开案例",
        "title": "作者310P3错首token与匹配控制",
        "href": "/radar/ascend-310p-async-prefill-sampling-staging-first-token/#report-evidence",
        "task": "4.2s错误，19.2s正确；512输出token吞吐另测。"
      },
      {
        "stage": "动手验证",
        "title": "实际sample与pending槽位",
        "href": "/radar/ascend-310p-async-prefill-sampling-staging-first-token/#ass-title",
        "task": "改变pool和在途步数，观察错误发出/抑制。"
      },
      {
        "stage": "补充反例",
        "title": "GDN 数值重复性与参考",
        "href": "/field-guide/#gdn-kkt-numerical-gates",
        "task": "完整业务正确性不以单一指标代替。"
      }
    ],
    "quiz": {
      "context": "教学：旧async+chunk首token4.2s来自部分prompt；修复后19.2s才返回完整prompt正确首字。",
      "question": "评价该变化？",
      "choices": [
        {
          "label": "TTFT变大，必须回滚。",
          "feedback": "原首token错，不能拿错误低延迟作同一成功口径。"
        },
        {
          "label": "先验证完整正确性和合格SLO，再做匹配性能比较。",
          "feedback": "正确；另核对真实异步传输、in-flight和设备路径。"
        },
        {
          "label": "设置更大pool即可保证任何场景正确。",
          "feedback": "轮转依赖真实生命周期和在途上限，未跑MTP/抢占。"
        }
      ],
      "correct": 1
    },
    "boundary": "#28246 OPEN，作者310P3专属路径；本站96组CPU同步视图alias与截断，不是NPU/DMA，A2/A3/910与MTP/preemption待验。"
  },
  {
    "id": "nixl-file-span-restore",
    "short": "NIXL FILE缓存短读",
    "symptom": "HiCache L3 lookup命中，恢复后同prompt输出或投机接受率异常，主KV正常但sidecar短",
    "question": "文件存在、长度足够、恢复完整三层证据是否混用？MHA和sidecar各需要什么组件？",
    "first": "固定实际NIXL/SGLang版本、FILE provider、O_DIRECT及真实页格式，逐组件记录path身份、size和请求span；隔离冷重算对照。",
    "evidence": [
      {
        "name": "真实布局与文件",
        "look": "实际MHA K/V或MLA、Indexer/Mamba组件各span与实际长度，是否空、截断或同长度污染。"
      },
      {
        "name": "实际READ",
        "look": "lookup、transfer status、完整逻辑前缀、v2每transfer终态和真实metric，错误后未触及页。"
      },
      {
        "name": "完整业务",
        "look": "同prompt/seed冷热参考，输出与接受率、SSE结束、实际SLO和回滚。"
      }
    ],
    "branches": [
      {
        "condition": "非空短V仍lookup命中",
        "next": "#55296候选读取前检查span，v1向下取到完整K/V页；不能跳过坏页。"
      },
      {
        "condition": "主KV完整但sidecar短",
        "next": "v2按单transfer检查全部组件，不等全多transfer原子；real FILE/NIXL和重算需目标实测。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "缓存身份与故障域",
        "href": "/field-guide/#cache-failure-domain",
        "task": "分开元数据、真实数据读、业务终态。"
      },
      {
        "stage": "公开案例",
        "title": "B200 GLM-5.3 NIXL历史问题与候选",
        "href": "/radar/sglang-nixl-file-short-read-logical-prefix-restore/#report-evidence",
        "task": "作者曾有168007空Indexer文件，EAGLE接受2.24→1.24。"
      },
      {
        "stage": "动手验证",
        "title": "NIXL短读的实际source控制",
        "href": "/radar/sglang-nixl-file-short-read-logical-prefix-restore/#nfs-title",
        "task": "改第二页V长度，观察命中3页但只恢复首个完整页。"
      },
      {
        "stage": "补充反例",
        "title": "P/D state组件注册",
        "href": "/field-guide/#pd-state-component-registration",
        "task": "独立核对state各组件，而非只看KV主数据。"
      }
    ],
    "quiz": {
      "context": "教学：3页MHA的第二页V少1B，lookup仍为3，旧transfer报成功。",
      "question": "可以把三页全部标为恢复成功？",
      "choices": [
        {
          "label": "可以，所有文件存在。",
          "feedback": "正长度不代表span足量。"
        },
        {
          "label": "不可以，v1只保留完整连续前缀；业务重算与实际完整状态另验。",
          "feedback": "正确。长度检查不是内容checksum，v2单transfer还必须全部通过。"
        },
        {
          "label": "只恢复最后一个有效页即可。",
          "feedback": "KV前缀连续性要求不能跨越坏页。"
        }
      ],
      "correct": 1
    },
    "boundary": "#55296 OPEN；315组固定source与POSIX stub，没有真实NIXL/RDMA/GPU或并发文件覆盖；作者12真实FILE CPU回归和历史B200分开。"
  },
  {
    "id": "parser-invocation-error-coverage",
    "short": "工具解析 error 为零",
    "symptom": "HTTP和stream看似成功，但结构化工具调用错误或回退文本；parser no_tool_call增加，error为0/缺失",
    "question": "错误是否被具体parser内部捕获？counter按choice/delta而不是请求，正式版本是否注册error？",
    "first": "锁定实际模型/服务镜像、parser、tool_choice、schema、stream模式。分开正常无工具、格式错误、外抛异常、内部捕获与最终响应证据。",
    "evidence": [
      {
        "name": "实际版本与覆盖",
        "look": "vLLM正式0.36指标语义、selector实际parser、error系列是否缺失；混合版本分层。"
      },
      {
        "name": "调用边界",
        "look": "解析invoke按choice/delta；内部日志/异常传递和返回False/None，正常文本及已知负控。"
      },
      {
        "name": "业务终态",
        "look": "最终完整JSON/schema、finish/stream关闭、实际工具执行或预期无工具；独立请求分母。"
      }
    ],
    "branches": [
      {
        "condition": "no_tool_call增加但error series缺失",
        "next": "v0.36正式源码把异常归no_tool_call；不要把缺series填0视作无异常。"
      },
      {
        "condition": "新error为0但用户仍错",
        "next": "真实Hermes内部catch后返回False；#79262关闭未合并。按每parser真实日志与业务回放，不能只更换指标。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "工具语法/名称与业务语义",
        "href": "/field-guide/#tool-parser-name-grammar",
        "task": "工具JSON合法不一定语义合法。"
      },
      {
        "stage": "公开案例",
        "title": "真实源码、review与Hermes负控",
        "href": "/radar/vllm-parser-error-observability-no-tool-call-coverage/#report-evidence",
        "task": "拒绝未完整传播的error标签，正式版和候选明确分开。"
      },
      {
        "stage": "动手验证",
        "title": "真实Prometheus计数器",
        "href": "/radar/vllm-parser-error-observability-no-tool-call-coverage/#pec-title",
        "task": "切换外抛、内部吞异常、未启用parser与delta次数。"
      },
      {
        "stage": "补充反例",
        "title": "流终态",
        "href": "/field-guide/#stream-final-contract",
        "task": "HTTP200/首delta不等于完整请求成功。"
      }
    ],
    "quiz": {
      "context": "教学：工具JSON坏了，Hermes记录内部日志后返回False；候选error依然0。",
      "question": "是否可以评价请求成功？",
      "choices": [
        {
          "label": "可以，error=0。",
          "feedback": "内部捕获路径不进入外抛计数。"
        },
        {
          "label": "不能；还要真实parser覆盖、独立日志、完整schema及请求终态。",
          "feedback": "正确。调用次数分母与请求分母不同。"
        },
        {
          "label": "用no_tool_call当错误率即可。",
          "feedback": "正常无工具也会进入同counter。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79262 CLOSED/unmerged；实际v0.36.0、108组真实registry及12组Hermes非流式方法+stub；真实生产parser与网络stream未验。"
  },
  {
    "id": "hybrid-cow-source-ownership",
    "short": "共享前缀 CoW 复制量异常",
    "symptom": "prefix hit较高但共享前缀读者TTFT慢、worker copy_多；Mamba reverse CoW目的不在当前表",
    "question": "source可否重新证明owner，还是未知dest使整批回退？一轮旧证据是否误用于新请求？",
    "first": "确认实际Ascend V2、native scheduler、prefix cache、单pool、PP1无KV transfer；记录同请求step的computed、grant、scratch列、真实CoW pair、布局、copy路径与完整输出。",
    "evidence": [
      {
        "name": "source证据",
        "look": "新入队未完成prefill、同请求精确computed续跑、无生成/抢占/重入；只保留一次。"
      },
      {
        "name": "混合布局",
        "look": "dest与source owner一致、依赖/重复dest/越界、shape/stride、page独立及提交次数；未知full。"
      },
      {
        "name": "性能与输出",
        "look": "实际device copy时间、同序及自然到达不同对照，首token/完整输出/GSM8K/TTFT/TPOT/goodput。"
      }
    ],
    "branches": [
      {
        "condition": "一个reverse dest不见于调度表",
        "next": "核对源是否来自前一步精确续跑，候选混合plan仍重新证明页独立；不应推断未知group。"
      },
      {
        "condition": "copy_提交减少，但SLO不稳",
        "next": "同调度/负载、设备copy持续时间、目标路径与自然到达输出变异；非匹配平均数不能证明收益。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "KV recurrent命中边界",
        "href": "/field-guide/#kv-recurrent-hit-boundary",
        "task": "区分状态归属、逻辑命中与完成。"
      },
      {
        "stage": "公开案例",
        "title": "作者A3独立计时与固定顺序诊断",
        "href": "/radar/ascend-shared-prefix-hybrid-cow-source-ownership-copy-plan/#report-evidence",
        "task": "392 pairs中full202→24；48/48固定顺序，非自然到达。"
      },
      {
        "stage": "动手验证",
        "title": "一次性源证据与mixed计划",
        "href": "/radar/ascend-shared-prefix-hybrid-cow-source-ownership-copy-plan/#hco-title",
        "task": "改变续跑边界和布局，未知full或拒绝计划。"
      },
      {
        "stage": "补充反例",
        "title": "KV身份与布局",
        "href": "/field-guide/#kv-identity",
        "task": "实际数据布局和有效模型版本均要核对。"
      }
    ],
    "quiz": {
      "context": "教学：前一轮新prefill存了source owner，但下一轮没有该请求；再下一轮同ID继续。",
      "question": "可沿用旧source归属缩小copy吗？",
      "choices": [
        {
          "label": "可以，只要请求ID相同。",
          "feedback": "证据只对应紧邻的exact computed边界。"
        },
        {
          "label": "不可以，空步即消费旧证据；没有当前归属时保留full或上游fallback。",
          "feedback": "正确。仍需混合layout证明和正确性。"
        },
        {
          "label": "只要prefix hit不变就可以。",
          "feedback": "prefix hit不证明物理copy归属和内容。"
        }
      ],
      "correct": 1
    },
    "boundary": "#29521 OPEN，作者A3 TP2/EP2/PP1特定旧commit；503固定源码metadata stub，不执行真实NPU/torch复制。目标卡、PD/PP2未验。"
  },
  {
    "id": "mamba-continuation-page-cut",
    "short": "Mamba 续跑页边界",
    "symptom": "内存压力下Mamba长prompt截短，缓存命中后输出可能异常，或续跑等待",
    "question": "内存fit后绝对结束位置与checkpoint/key是否一致？零进展是真预算不足还是对齐条件？",
    "first": "固定模型/镜像、实际tree page、extra-buffer/DCP/disabled、policy/QSA/LCM；记录绝对prefix、requested、fit、实际chunk end和checkpoint/key。",
    "evidence": [
      {
        "name": "真实路径",
        "look": "非DCP extra buffer/启用tree、实际page、grid、QSA ratio和block scheduling/final。"
      },
      {
        "name": "续跑及状态",
        "look": "实际memory fit、正长度absolute end或0等待、key/state深度与重算。"
      },
      {
        "name": "完整服务",
        "look": "压力下多step进展、完整输出与SLO，取消/重启和回滚。"
      }
    ],
    "branches": [
      {
        "condition": "正长度但绝对end非整页",
        "next": "核对#63486候选生效条件；真实state/key核对，不能拿算术推断输出正确。"
      },
      {
        "condition": "候选对齐后0或非alignment倍数",
        "next": "验证真实可达性、下一轮预算与QSA启动/写入边界；持续等待另验。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "Mamba recurrent hit边界",
        "href": "/field-guide/#kv-recurrent-hit-boundary",
        "task": "先区分逻辑位置与实际状态。"
      },
      {
        "stage": "公开案例",
        "title": "草稿和真实函数控制",
        "href": "/radar/sglang-mamba-continuation-absolute-page-qsa-alignment/#report-evidence",
        "task": "4022源码条件＋72 checkpoint裁剪反例，未跑真实模型。"
      },
      {
        "stage": "动手验证",
        "title": "绝对页与QSA LCM",
        "href": "/radar/sglang-mamba-continuation-absolute-page-qsa-alignment/#mcp-title",
        "task": "修改prefix、grid、fit，比较12→5/等待。"
      },
      {
        "stage": "补充反例",
        "title": "等待头部checkpoint保护",
        "href": "/field-guide/#kv-preemption-spill-reuse",
        "task": "进展和状态归属独立。"
      }
    ],
    "quiz": {
      "context": "教学：page8、prefix11、fit12、align4，候选返回5令end16，但5%4≠0。",
      "question": "可否据此证明真实QSA故障？",
      "choices": [
        {
          "label": "可以，任意组合都会在生产出现。",
          "feedback": "任意合成条件不证明真实调度可达。"
        },
        {
          "label": "不能；核实际路径不变量、状态key和持续进展。",
          "feedback": "正确。绝对页对齐不等价完整状态或QSA写入。"
        },
        {
          "label": "候选对齐就可以认为状态正确。",
          "feedback": "不足grid时未必产生checkpoint。"
        }
      ],
      "correct": 1
    },
    "boundary": "#63486 DRAFT，作者未硬件/模型验证；实际CPU源码＋配置/预算stub。真实NPU/GPU、DCP与生产待验。"
  },
  {
    "id": "spec-prefill-threshold-width",
    "short": "MTP 宽度被 Prefill cap 截断",
    "symptom": "Ascend Recompute/DyntraLB固定MTP小threshold触发assert或不等宽草稿声明，running draft被截短",
    "question": "长prefill阈值是否误用于固定spec decode？最终width与draft slots是否一致？",
    "first": "先核实际scheduler变体、镜像/版本、num_spec_tokens、动态spec、threshold、真budget与Mamba/encoder；同时收集padding前后、helper后width与draft声明。",
    "evidence": [
      {
        "name": "实际调度变体",
        "look": "Recompute/DyntraLB vs 默认上游；K、dynamic spec、threshold0/小值、真budget。"
      },
      {
        "name": "每步契约",
        "look": "waiting 1+K padding、cap前后、helper后、running drafts及最终slots。"
      },
      {
        "name": "业务和性能",
        "look": "真NPU/graph/runner、完整输出与请求终态，长短混合公平性、SLO与回滚。"
      }
    ],
    "branches": [
      {
        "condition": "K3 threshold2，width2却声明3",
        "next": "旧rc1 Recompute断言；DyntraLB静默，检查候选#28160是否适用且已合并。"
      },
      {
        "condition": "实际helper或预算限制",
        "next": "候选waiting非完整padding回退1；running真实budget仍可剪草稿；不是无条件补齐。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "投机型号与target配对",
        "href": "/field-guide/#spec-draft-target-pairing-modality",
        "task": "先确认实际spec形态及完整输出。"
      },
      {
        "stage": "公开案例",
        "title": "正式rc1与当前候选",
        "href": "/radar/ascend-spec-decode-long-prefill-threshold-width-invariant/#report-evidence",
        "task": "作者291CPU pass5skip，真实NPU未验。"
      },
      {
        "stage": "动手验证",
        "title": "阈值、预算和slot契约",
        "href": "/radar/ascend-spec-decode-long-prefill-threshold-width-invariant/#stw-title",
        "task": "切换两个scheduler和helper，观察宽度与声明。"
      },
      {
        "stage": "补充反例",
        "title": "310P异步采样门",
        "href": "/field-guide/#ascend-310p-async-sampling-staging",
        "task": "正确性优先于错误的早出token。"
      }
    ],
    "quiz": {
      "context": "教学：waiting K3、threshold2、预算8；候选后置encoder又把4缩到2。",
      "question": "正确回退？",
      "choices": [
        {
          "label": "强行恢复4。",
          "feedback": "真实后置约束不能盲目覆盖。"
        },
        {
          "label": "撤销padding、调度普通1 token；零长度等待。",
          "feedback": "正确。真正budget限制仍独立。"
        },
        {
          "label": "保留2并声明3draft。",
          "feedback": "width与draft声明不一致。"
        }
      ],
      "correct": 1
    },
    "boundary": "#28160 OPEN，仅Recompute/DyntraLB，正式rc1旧路径；1148组实际AST+stub，默认上游#74164/真实NPU待。"
  },
  {
    "id": "worker-scheduler-prefix-sync",
    "short": "Worker 与 Scheduler Prefix Cache 不一致",
    "symptom": "batch invariance下worker日志已禁用prefix，但mp重复请求cached_tokens增加、输出漂移",
    "question": "实际配置是worker/core/scheduler三个值还是CLI单个值？是否因进程副本不一致？",
    "first": "固定镜像、executor uni/mp、真实attention backend、batch invariance和hybrid；回读每worker实际配置、core同步、scheduler enable_caching及同prompt完整输出。",
    "evidence": [
      {
        "name": "真实路径",
        "look": "TRITON_MLA/FLASHINFER guard vs其它backend，uni/mp及hybrid报错。"
      },
      {
        "name": "配置一致性",
        "look": "加载后flag、RPC查询/禁用、core和scheduler实际值，frontend副本不混。"
      },
      {
        "name": "完整请求与性能",
        "look": "冷热同prompt token/logprob、缓存命中、SLO与显式no-prefix控制。"
      }
    ],
    "branches": [
      {
        "condition": "worker off而core on",
        "next": "核对#73250实际候选和版本，mp子进程可复制配置；不能以worker日志当全局生效。"
      },
      {
        "condition": "禁cache后TTFT变慢",
        "next": "同正确输出比较；作者L4显式no-prefix baseline接近候选，勿用错误命中作为收益。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "完整KV身份",
        "href": "/field-guide/#kv-identity",
        "task": "命中是机制不是业务正确性。"
      },
      {
        "stage": "公开案例",
        "title": "L4真实重复输出和性能对照",
        "href": "/radar/vllm-prefix-cache-worker-scheduler-batch-invariance-sync/#report-evidence",
        "task": "旧cached576而6/8 token不一致，候选0且8/8一致。"
      },
      {
        "stage": "动手验证",
        "title": "uni/mp与实际flag回读",
        "href": "/radar/vllm-prefix-cache-worker-scheduler-batch-invariance-sync/#pcs-title",
        "task": "选择worker/backend及hybrid，观察core和scheduler。"
      },
      {
        "stage": "补充反例",
        "title": "数值重复性三道门",
        "href": "/field-guide/#gdn-kkt-numerical-gates",
        "task": "独立校验正确性与速度。"
      }
    ],
    "quiz": {
      "context": "教学：mp worker guard关prefix，core保持on；重复prompt token变化，旧命中性能更好。",
      "question": "应该怎么评估？",
      "choices": [
        {
          "label": "以旧缓存命中为成功，保留。",
          "feedback": "旧输出不符合目标，不是同一业务成功。"
        },
        {
          "label": "验证所有配置及同正确输出的显式no-prefix基线。",
          "feedback": "正确。实际backend支持另验。"
        },
        {
          "label": "所有MLA一律关闭prefix。",
          "feedback": "该分支有特定条件，不能泛化其他backend。"
        }
      ],
      "correct": 1
    },
    "boundary": "#73250 OPEN，真实较早L4和MI355X，160配置/RPC stub；正式v0.36未同步，生产其他backend/实际TP PP待。"
  },
  {
    "id": "direct-dcp-timeout-epoch",
    "short": "Direct DCP 冷启动超时",
    "symptom": "DCP rank JIT进度不齐，CUDA719、peer wait、模型不Ready或外层RPC先超时",
    "question": "固定spin是否真的等于时间？GPU报告、Host退出、外层RPC超时与完整服务恢复有何区别？",
    "first": "确认实际Direct A2A/Q/KV gather、TP/DCP、backend和cold/warm JIT；记录每rank epoch/到达、GPU wait start/截止、RPC start/截止及真正worker终态。",
    "evidence": [
      {
        "name": "真实路径",
        "look": "镜像、Direct三类路径、topology，cold与warm编译、实际timeout priority。"
      },
      {
        "name": "实际超时/退出",
        "look": "peer/epoch、pinned word、native monitor、RPC与所有worker退出或资源终态。"
      },
      {
        "name": "业务恢复",
        "look": "重启后Ready/完整请求、冷暖对照、fallback正确性及SLO。"
      }
    ],
    "branches": [
      {
        "condition": "cold rank差异大，旧trap719",
        "next": "核对#77616是否真在当前版本，100M spins未换算实际秒数。"
      },
      {
        "condition": "新deadline到但outer RPC更早超时",
        "next": "确认RPC起点与GPU wait起点不同，恢复和日志完整性必须独立。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "启动故障域",
        "href": "/field-guide/#startup-fault-domain",
        "task": "按模型启动、真实rank与服务就绪区分。"
      },
      {
        "stage": "公开案例",
        "title": "原B300与作者B200/h100",
        "href": "/radar/vllm-direct-dcp-timeout-epoch-host-fatal-monitor/#report-evidence",
        "task": "cold568s rank skew，早期B200实测62.316s等待。"
      },
      {
        "stage": "动手验证",
        "title": "实际wait方法体与timeout优先级",
        "href": "/radar/vllm-direct-dcp-timeout-epoch-host-fatal-monitor/#ddt-title",
        "task": "虚拟tick、epoch、错误字、到达和等待并行。"
      },
      {
        "stage": "补充反例",
        "title": "TP关停 RPC drain",
        "href": "/field-guide/#tp-shutdown-rpc-drain",
        "task": "所有worker和外部请求终态独立。"
      }
    ],
    "quiz": {
      "context": "教学：Direct timeout600s，outer RPC300s，GPU开始等待前还执行了模型。",
      "question": "会先得到哪种错误？",
      "choices": [
        {
          "label": "一定先得到Direct missing peer。",
          "feedback": "外层预算可能先耗尽。"
        },
        {
          "label": "比较两个实际时钟；RPC可能先结束，仍需真正worker退出和恢复证据。",
          "feedback": "正确。不能只看timeout常量。"
        },
        {
          "label": "GPU报告后可继续读未发布peer数据。",
          "feedback": "候选继续等待，native monitor异步退出。"
        }
      ],
      "correct": 1
    },
    "boundary": "#77616 OPEN，作者较早B200/H100，原8B300 cold未复验；270组CPU源码控制，不执行CUDA、CuTe或monitor。"
  },
  {
    "id": "mooncake-push-zero-component",
    "short": "P/D Mooncake 空组件 WRITE",
    "symptom": "MLA零宽RoPE或侧数据为空，Push生成0-byte WRITE或单侧长度不匹配",
    "question": "两端0是否合法空组件？单侧0和不同TP切片长度应如何处理？",
    "first": "固定P/D模型/版本、Mooncake Push路径、组件len/stride/shape与head切片、实际blockIDs地址；分别记录event、WRITE数组ret、完整DONE。",
    "evidence": [
      {
        "name": "实际组件身份",
        "look": "P/D双方原始len/shape、heads、stride，whole/NHD/sliced与跨TP。"
      },
      {
        "name": "真正WRITE/event",
        "look": "双0跳过；单0拒绝；slice后等长，uint64地址，真实event同步及ret。"
      },
      {
        "name": "请求终态",
        "look": "有效字节guard、目标实际读回/冷算、完整DONE/请求，SLO与灰度回滚。"
      }
    ],
    "branches": [
      {
        "condition": "双方0，旧仍emit零字节",
        "next": "#29374候选在slice前跳过；全空仍event同步，不需要伪空WRITE。"
      },
      {
        "condition": "单方0或按head slice不等长",
        "next": "明确协议/布局错误，不应静默跳过；实际transport失败分类与回收。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "P/D state组件注册",
        "href": "/field-guide/#pd-state-component-registration",
        "task": "主KV正常不证明侧数据完整。"
      },
      {
        "stage": "公开案例",
        "title": "作者TCP及真实NumPy控制",
        "href": "/radar/ascend-mooncake-push-empty-component-zero-byte-write/#report-evidence",
        "task": "真实TCP接受0 entry，删除后实际204800B保持。"
      },
      {
        "stage": "动手验证",
        "title": "真实数组、event、0条目",
        "href": "/radar/ascend-mooncake-push-empty-component-zero-byte-write/#mec-title",
        "task": "切换whole/slice、两端0、单侧0及transport stub。"
      },
      {
        "stage": "补充反例",
        "title": "真实WRITE与peer终态",
        "href": "/field-guide/#moriio-write-terminal-peer",
        "task": "ret0不替代整个请求成功。"
      }
    ],
    "quiz": {
      "context": "教学：P/D同RoPE均为0；主KV仍有数据。另一层P侧0而D非0。",
      "question": "如何决策？",
      "choices": [
        {
          "label": "两层一律skip。",
          "feedback": "单侧缺失是协议/布局不一致。"
        },
        {
          "label": "双方0可skip；单侧0拒绝；全空仍同步event。",
          "feedback": "正确。真正有效slice长度和请求终态另验。"
        },
        {
          "label": "只要TCP ret0就没问题。",
          "feedback": "其他transport可能拒绝0 entry。"
        }
      ],
      "correct": 1
    },
    "boundary": "#29374 OPEN；1444固定NumPy源码stub，作者早期真实TCP accepted zero，当前NPU/HIXL/HCCL E2E未验。"
  },
  {
    "id": "kvpp-layout-contiguous-broadcast",
    "short": "KVPP 层广播布局准入",
    "symptom": "KVPP启动报 unified KV cache allocation, block-outermost布局或候选冲突",
    "question": "KVPP rank数、最终layout和按层广播的真实contiguous byte range 是否一致？预设是否绕过协商？",
    "first": "先固定vLLM/Ascend版本、TP/PP/KVPP size、每rank backend候选、preselected/env及最终layout。不要先更改layout。",
    "evidence": [
      {
        "name": "候选协商",
        "look": "多rank过滤B外层，保留顺序；env 与预设优先级、跨rank交集、真实spec限制。"
      },
      {
        "name": "物理布局",
        "look": "最终placement校验、每层descriptor offset/stride/span、owner身份和actual broadcast；不是toy数组。"
      },
      {
        "name": "完整服务",
        "look": "真实NPU two-card输出和长上下文并发、完整stream、显存/SLO与回滚。"
      }
    ],
    "branches": [
      {
        "condition": "size>1且最终B outer",
        "next": "候选#28699应早拒绝；原有模型/allocator若确需B outer参考关闭KVPP，不能盲改。"
      },
      {
        "condition": "L outer通过guard但仍启动失败",
        "next": "检查实际backend支持、HNC/DCP/extensible约束与物理allocator；LHBNC仅通过此guard。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "全局KV身份与布局",
        "href": "/field-guide/#kv-identity",
        "task": "KV物理布局不是单纯容量参数。"
      },
      {
        "stage": "公开案例",
        "title": "固定worker/core源函数控制",
        "href": "/radar/ascend-kvpp-layer-outermost-layout-negotiation/#report-evidence",
        "task": "两套29,400组，真实NPU未证。"
      },
      {
        "stage": "动手验证",
        "title": "层广播物理连续性",
        "href": "/radar/ascend-kvpp-layer-outermost-layout-negotiation/#kpl-title",
        "task": "选择BHLNC或LBNHC，观察误覆盖元素。"
      },
      {
        "stage": "补充反例",
        "title": "PP activation wire",
        "href": "/field-guide/#pp-activation-wire-contract",
        "task": "不要把KV按层分布等同模型PP。"
      }
    ],
    "quiz": {
      "context": "KVPP size2，preset BLHNC、env LBNHC，backend候选支持两种。",
      "question": "是否可以只看env LBNHC认为准入？",
      "choices": [
        {
          "label": "可以，env是最后配置。",
          "feedback": "预先选择layout优先于env，且core resolver可旁路。"
        },
        {
          "label": "不行，回读最终preset并检查placement二次guard。",
          "feedback": "正确。真实allocator与通信另外验证。"
        },
        {
          "label": "只要每rank有一个L outer就强制切换。",
          "feedback": "不能强制覆盖显式配置和实际backend约束。"
        }
      ],
      "correct": 1
    },
    "boundary": "#28699 OPEN，多rankworker和最终placement源码，release/main独立resolver与stub；NPU/HCCL、业务未运行。"
  },
  {
    "id": "lora-pointer-metadata-lifetime",
    "short": "LoRA pointer metadata 生命周期",
    "symptom": "LoRA adapter reload/sleep-wake、同地址新shape或B offset返回旧stride，或单slice对象未释放",
    "question": "真实同一个worker epoch中，缓存key是否仍代表布局/offset，并可通过正常模型workflow触发？",
    "first": "固定vLLM版本、LoRA backend/FP8、实际helper及多slice/单slice；先记录同worker epoch地址、shape/stride/offset和adapter generation。不要按关闭PR直接修生产。",
    "evidence": [
      {
        "name": "路径与身份",
        "look": "Triton LoRA helper真实可达；同地址序列不同layout/B offset，正常workflow是否实际发生。"
      },
      {
        "name": "地址和释放",
        "look": "读实际LUT vs tensor stride/offset；weakref/owner及释放，区分allocator reserved/allocated和真实强引用。"
      },
      {
        "name": "真实模型和版本",
        "look": "同模型adapter与输入完整生成、reload/sleep wake对照、实际SLO；候选状态和发布版本。"
      }
    ],
    "branches": [
      {
        "condition": "helper结论不一致，但真实模型未触发",
        "next": "标helper风险而非线上事故；#79281已关闭未合入，作者61,376次lookup未触发。"
      },
      {
        "condition": "正常服务真的出现同key新metadata/输出错",
        "next": "先保留证据、隔离变更、恢复已知版本，联系引擎团队评估修复；以后新PR单独回归。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "版本隔离与权重身份",
        "href": "/field-guide/#version-fence",
        "task": "核对adapter generation和实际worker。"
      },
      {
        "stage": "公开案例",
        "title": "CPU实际源码+作者正常workflow",
        "href": "/radar/vllm-lora-pointer-cache-layout-offset-lifetime/#report-evidence",
        "task": "三个版本各1216反例，不是生产故障率。"
      },
      {
        "stage": "动手验证",
        "title": "指针/offset/弱引用",
        "href": "/radar/vllm-lora-pointer-cache-layout-offset-lifetime/#lpl-title",
        "task": "切换三类输入、反转地址负控，查看真实metadata。"
      },
      {
        "stage": "补充反例",
        "title": "图缓冲生命周期",
        "href": "/field-guide/#graph-buffer-lifetime",
        "task": "内存引用与正常引擎生命周期独立。"
      }
    ],
    "quiz": {
      "context": "helper同指针新stride返回旧值，但作者正常模型61,376次lookup从未观察布局变化，PR已关闭。",
      "question": "应该如何下结论？",
      "choices": [
        {
          "label": "故障已在生产复现，应直接部署关闭候选。",
          "feedback": "没有真实服务触发和主线合入证据。"
        },
        {
          "label": "真实helper反例存在；保持风险观察，独立验证业务可达性。",
          "feedback": "正确。无触发不证明永远安全，关闭不等于不存在。"
        },
        {
          "label": "关闭说明helper反例一定是假的。",
          "feedback": "真实CPU和作者H100 helper反例仍独立成立。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79211 OPEN、#79281 CLOSED未合入；真实CPU PyTorch2.8三套源函数，H2D stub；GPU/Triton与实际模型未本地运行。"
  },
  {
    "id": "offload-layer-dtype-namespace",
    "short": "Offload 每层 dtype 命名空间",
    "symptom": "scheduler/worker或PP各stage出现不同FileMapper路径，DirectFS或P2P命中异常；混合dtype可能身份碰撞",
    "question": "mutable knob与实际每层spec是否一致？offload global selected group和完整hash字段是否可追踪？",
    "first": "固定vLLM tag与依赖、模型revision、每层实际encoding/torch storage/width/quant mode、selected group及完整FileMapper字段。",
    "evidence": [
      {
        "name": "真实每层spec",
        "look": "MLA/attention、skip、SWA、indexer、Mamba状态，显式名称与真实encoding同一。"
      },
      {
        "name": "命名空间身份",
        "look": "每rank、每stage的global selected group、dtype identity、topology/layout/group字段、真实base_path。"
      },
      {
        "name": "物理读回",
        "look": "真实FS/P2P写读完成与有效cache字节、冷算输出、冷暖SLO和回滚。"
      }
    ],
    "branches": [
      {
        "condition": "同global layout因knob/stage分裂",
        "next": "核对#78784和依赖#79184是否实际合入；不手动迁移旧文件制造命中。"
      },
      {
        "condition": "dtype相同但物理width/布局不同",
        "next": "显式标签优先可能残余，完整mapper字段、字节和模型身份另行验；不能仅比较hash。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "KV身份与真实布局",
        "href": "/field-guide/#kv-identity",
        "task": "编码、物理layout、版本和请求身份共同决定可用性。"
      },
      {
        "stage": "公开案例",
        "title": "四套实际赋值及FileMapper控制",
        "href": "/radar/vllm-kv-offload-layer-dtype-namespace-identity/#report-evidence",
        "task": "432组合每版本，真实FS/P2P未验。"
      },
      {
        "stage": "动手验证",
        "title": "每层dtype与namespace",
        "href": "/radar/vllm-kv-offload-layer-dtype-namespace-identity/#odn-title",
        "task": "切换PP视角、knob、同异布局与残余反例。"
      },
      {
        "stage": "补充反例",
        "title": "Ascend共享KV dtype签名",
        "href": "/field-guide/#kvpool-resolved-dtype-signature",
        "task": "区分字节同宽与真实编码。"
      }
    ],
    "quiz": {
      "context": "显式dtype名称相同，两个stub state宽度132/68，固定其他字段得到同hash。",
      "question": "能否证明KV可以互读？",
      "choices": [
        {
          "label": "可以，hash相等就是身份全量相等。",
          "feedback": "dtype有意保留同名fallback；不是完整物理证明。"
        },
        {
          "label": "不能，验证真实encoding、layout、字节及完整身份。",
          "feedback": "正确。构造残余不证明真实模型可达。"
        },
        {
          "label": "直接清除全部旧缓存并重启。",
          "feedback": "先查明身份与兼容，不盲删。"
        }
      ],
      "correct": 1
    },
    "boundary": "#78784及依赖#79184均OPEN；四套actual hash/assignment CPU stub，真实FS/P2P/模型业务未测。"
  },
  {
    "id": "lora-overlap-distributed-admission",
    "short": "LoRA overlap 多rank batch一致性",
    "symptom": "开启overlap loading后TP进程仍活但请求hang/health503，PP stage shape不匹配退出",
    "question": "各rank是否在同一pass决定同样的adapter请求？局部copy event不同是否导致batch分歧？",
    "first": "固定版本、TP/PP、实际LoRA overlap开关、capacity/pinned/adapter大小，采集每rank loader请求、admit/defer、copy ready、batch token/shape。",
    "evidence": [
      {
        "name": "真实准入",
        "look": "rank相同请求/顺序/capacity；局部event状态与实际admit区别。"
      },
      {
        "name": "真实执行",
        "look": "选中batch后upload、load/scheduling stream依赖；resident finished或queue仍引用时slot保护。"
      },
      {
        "name": "恢复与任务",
        "look": "目标模型多adapter正常负载，TP/PP/TP×PP/P-D分别跑，完整输出、终态、SLO与回滚。"
      }
    ],
    "branches": [
      {
        "condition": "A先ready准入而B延后",
        "next": "核对#63556候选真实版本；暂以禁用overlap为作者旧正控，评估回滚，不将TP超时当速度值。"
      },
      {
        "condition": "已选batch一致仍失败",
        "next": "检查实际权重ready、graph/slot与PP activation，确认finished row旧引用。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "并行通信和请求身份",
        "href": "/field-guide/#pp-activation-wire-contract",
        "task": "形状与rank决策是collective/PP匹配前提。"
      },
      {
        "stage": "公开案例",
        "title": "A40和L40S真实故障/CPU控制",
        "href": "/radar/sglang-lora-overlap-admission-tp-pp-stream-fence/#report-evidence",
        "task": "作者TP call322与PP call1738分歧。"
      },
      {
        "stage": "动手验证",
        "title": "capacity准入与stream fence",
        "href": "/radar/sglang-lora-overlap-admission-tp-pp-stream-fence/#sla-title",
        "task": "选择相反copy状态及跳过候选，观察实际控制。"
      },
      {
        "stage": "补充反例",
        "title": "LoRA pointer 生命周期",
        "href": "/field-guide/#lora-pointer-metadata-lifetime",
        "task": "不同故障：metadata错误不等于rank admission不一致。"
      }
    ],
    "quiz": {
      "context": "TP2同batch，rank A copy未完成、B完成，但两者都有容量。",
      "question": "如何设计准入？",
      "choices": [
        {
          "label": "各自按copy ready，先到先执行。",
          "feedback": "可能让batch/collective顺序分歧。"
        },
        {
          "label": "容量一致选择，batch确定之后提交缺权重，forward依赖load stream。",
          "feedback": "正确。真实跨rank调度一致性与GPU输出单独核验。"
        },
        {
          "label": "所有rank每次扫描都提交copy。",
          "feedback": "后续被跳过的候选也可能逐出slot。"
        }
      ],
      "correct": 1
    },
    "boundary": "#63556 OPEN，作者2 A40实际模型及L40S issue；192组CPU源函数stub，完整P/D/TP×PP和H20/NPU未验证。"
  },
  {
    "id": "mamba-draft-checkpoint-rollback",
    "short": "Mamba/GDN 草稿 checkpoint 回滚",
    "symptom": "Standalone AR draft_model 后续轮acceptance突降，greedy输出仍然正确，prefix/graph路径可能另有问题",
    "question": "试探拒绝token是否污染SSM/conv state？req slot和当前block映射正确吗？",
    "first": "确认真实draft_model（不是MTP/Eagle）、draft MambaSpec、实际target/draft架构与K；采集每轮accepted/rejected、req-state index、block group与checkpoint时点。",
    "evidence": [
      {
        "name": "真实状态",
        "look": "first chunk清除flag、continuation仅有valid checkpoint；保存step0后、unrolled前。"
      },
      {
        "name": "实际输入",
        "look": "上一corr已消耗时跳过，拒绝padding删除，位置、seq_len、qsl、last idx和block映射。"
      },
      {
        "name": "完整业务",
        "look": "输出正确性、accepted token/轮次分母、GPU copy/同步、graph/prefix/async/SLO与回滚。"
      }
    ],
    "branches": [
      {
        "condition": "拒绝尾部后state未restore",
        "next": "核对#79324候选是否实际生效，compact而非重喂上轮corr；acceptance不能作吞吐倍数。"
      },
      {
        "condition": "flag为true但某group block曾缺失",
        "next": "核对该状态是否真的保存、真实scheduler可达性；不能凭boolean恢复旧state。"
      }
    ],
    "links": [
      {
        "stage": "原理",
        "title": "Mamba recurrent state边界",
        "href": "/field-guide/#kv-recurrent-hit-boundary",
        "task": "按确认状态而非token位置覆盖。"
      },
      {
        "stage": "公开案例",
        "title": "B300接受率和真实CPU张量控制",
        "href": "/radar/vllm-standalone-ar-mamba-draft-checkpoint-rollback/#report-evidence",
        "task": "作者0.57/3→3/3，实际SLO未证；CPU sentinel残余。"
      },
      {
        "stage": "动手验证",
        "title": "compact、restore及first chunk",
        "href": "/radar/vllm-standalone-ar-mamba-draft-checkpoint-rollback/#mdc-title",
        "task": "切换reject count、block invalid/remap，观察state与有效token。"
      },
      {
        "stage": "补充反例",
        "title": "投机宽度与预算",
        "href": "/field-guide/#spec-prefill-threshold-width",
        "task": "draft声明、接受与state推进独立。"
      }
    ],
    "quiz": {
      "context": "q_len4/rej2/continuation，旧输入10,11,12,13，10已消费，新correction93。",
      "question": "正确的step0 token序列？",
      "choices": [
        {
          "label": "10,11,93,0,0",
          "feedback": "旧kernel标量序列包含重复corr和reject pad。"
        },
        {
          "label": "11,93",
          "feedback": "正确；状态先恢复，再推进已确认token。"
        },
        {
          "label": "12,13,93",
          "feedback": "12/13是拒绝尾部，不能推进recurrent state。"
        }
      ],
      "correct": 1
    },
    "boundary": "#79324 OPEN；作者B300 self-draft与tiny回归，376实际CPU controls含4 artificial sentinel残余；GPU和目标生产未测。"
  },
];

export function judgeFieldQuiz(quiz: FieldPath['quiz'], choice: number | null) {
  if (choice===null || !Number.isInteger(choice) || choice<0 || choice>=quiz.choices.length) {
    return {state:'unanswered',feedback:'请先选一个判断。'};
  }
  return {state:choice===quiz.correct?'correct':'incorrect',feedback:quiz.choices[choice].feedback};
}
