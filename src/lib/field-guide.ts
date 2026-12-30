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
    id:'ttft',short:'首字变慢',symptom:'TTFT 变高，GPU 却不忙',question:'等待是在网关、Prefill 调度、缓存读回，还是返回链路？',
    first:'先固定一个请求 ID 与一个客户端时钟；把服务端各阶段用同一关联键对齐，不能直接拼接不同机器的未校准时间戳。',
    evidence:[
      {name:'客户端',look:'发出请求、首个有用输出、最终终止；心跳或空 chunk 不作为首个有用输出。'},
      {name:'路由与准入',look:'网关等待、选中实例、请求分发 / 引擎接收入队；并发和输入长度分布是否改变。'},
      {name:'引擎与缓存',look:'首次入批、Prefill 完成、远端 KV 读回完成、首个有效 token 返回。命中率之外看读回字节与等待；DEP混部用同一层的rank局部计算/collective等待来解释同步，而非全局GPU均值。'},
    ],
    branches:[
      {condition:'引擎接收之前的耗时拉长',next:'先查网关准入、路由或预处理的 Trace。仅有客户端 TTFT 不能给队列定因。'},
      {condition:'已接收但尚未生成首个输出',next:'分开看引擎排队、Prefill、KV 读回和流式交付；GPU 平均利用率低不等于没有阻塞。'},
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
      {name:'分片归属',look:'TP/DCP 等布局、组内逻辑身份与 rank 映射、各目标分片是否齐套；不能按物理设备号猜所属条带。'},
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
      {stage:'源码复验',title:'多模态 UUID：相同标识不等于相同输入',href:'/radar/vllm-multimodal-uuid-content-bound-cache-identity/#report-mechanism',task:'切换同 UUID 不同合成内容、缺媒体与开关，区分开放候选内容绑定、实际租户隔离和完整输出。'},
      {stage:'机制复验',title:'Quicksave：Dense KV 与 Recurrent checkpoint',href:'/radar/impala-quicksave-hybrid-checkpoint-branch-cache/#report-mechanism',task:'逐项关闭身份、KV历史和同边界状态，改变分支并发，检查COW峰值与假设驻留；仅是CPU教学。'},
    ],
    quiz:{context:'教学状态：缓存读回成功，两个版本的缓存块数与总字节一致；但 writer 与 reader 的 DCP 逻辑 rank 排列不同，未核对目标条带映射。',question:'对这个复用组合应怎样判断？',choices:[
      {label:'证据不足，先核验分片身份，做匹配负控。',feedback:'正确。物量与传输完成不足以证实逻辑归属；映射未确认，不应直接复用。'},
      {label:'总字节相同，已证明能正确复用。',feedback:'相同字节量可能来自不同条带排列，不能证明内容语义相同。'},
      {label:'只看随后一个请求 HTTP 200 即可。',feedback:'HTTP 200 不能证明 KV 正确归属或资源安全释放，甚至不能证明语义输出正确。'},
    ],correct:0},
    boundary:'实际缓存键、命名空间和兼容条件以指定版本为准。这里没有对任何真实服务执行缓存操作。',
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
    ],
    quiz:{context:'教学：旧role业务请求清空；某层future失败返回，另一个64-byte合成write仍执行，旧worker循环退出；切换即返回成功。',question:'此时正确的资源判断是什么？',choices:[
      {label:'业务为空且loop已退出，可以直接复用旧KV。',feedback:'仍运行的executor任务可能访问旧注册；loop退出不是写入完成证据。'},
      {label:'必须等可证明结束或失败隔离，独立确认物理停写，候选不应重建新role。',feedback:'正确。worker、future和设备完成属于不同层次。'},
      {label:'只需要把join改成5秒，就能保证所有后端安全。',feedback:'超时不是物理完成收据；不同后端、rank与故障还需独立证据。'},
    ],correct:1},
    boundary:'#62959仍Open，作者CPU和模拟engine数据与本站固定AST 8种合成CPU线程条件均非真实RDMA/生产实测；join请求3s在本站封装缩短为0.08s，不是实际延迟。'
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

];

export function judgeFieldQuiz(quiz: FieldPath['quiz'], choice: number | null) {
  if (choice===null || !Number.isInteger(choice) || choice<0 || choice>=quiz.choices.length) {
    return {state:'unanswered',feedback:'请先选一个判断。'};
  }
  return {state:choice===quiz.correct?'correct':'incorrect',feedback:quiz.choices[choice].feedback};
}
