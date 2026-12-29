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
      {name:'引擎与缓存',look:'首次入批、Prefill 完成、远端 KV 读回完成、首个有效 token 返回。命中率之外看读回字节与等待。'},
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
      {name:'计算身份',look:'权重/模型修订、实际输入 token 序列、位置语义与 KV 格式；同样字符长度不是同一状态。'},
      {name:'分片归属',look:'TP/DCP 等布局、组内逻辑身份与 rank 映射、各目标分片是否齐套；不能按物理设备号猜所属条带。'},
      {name:'生命周期',look:'写入/恢复完成栅栏、owner/引用计数、失效与释放。完整输出和缓存独占归属分别验证。'},
    ],
    branches:[
      {condition:'身份或布局契约不匹配 / 缺失',next:'先隔离或拒绝该复用组合；以实际实现支持的重算/失效路径作为负控，不跨版本盲复用。'},
      {condition:'身份一致但仍异常',next:'沿写入、读取、回收/取消取证；用 forced miss 或隔离缓存复测，验证输出完整、状态和资源归还。'},
    ],
    links:[
      {stage:'原理',title:'分页与 Radix 前缀',href:'/labs/harnessworld/paged-radix/',task:'理解分页分配和前缀复用是两个机制，避免以命中长度推断所有权。'},
      {stage:'公开案例',title:'Mooncake DCP 条带归属调查',href:'/radar/vllm-ascend-mooncake-dcp-rank-identity/#report-evidence',task:'分别核对逻辑身份和物理坐标；开放 PR 不表示正式版本已修复。'},
      {stage:'动手验证',title:'KV 身份与 Canary 实验',href:'/labs/kv-identity/',task:'对照 TP4/TP8 等长错头、安全 miss 和 Canary 覆盖，亲自验证命中不等于正确。'},
      {stage:'补充反例',title:'SGLang Decode Radix 的复用与释放',href:'/radar/sglang-decode-radix-ownership/#report-experiments',task:'用有意保留零命中的最小样例核对回收责任，不仅比较最终输出。'},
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
      {stage:'原理',title:'Armil：递归提案不等于自行判卷',href:'/radar/armil-independent-verification-serving-rsi/#report-mechanism',task:'画出提案、裁判、晋级控制，识别可被候选影响的证据。'},
      {stage:'公开案例',title:'EvoServe H20：饱和吞吐与重启失守',href:'/radar/evoserve-h20-restart-slo-rsi/#report-evidence',task:'分开两组负载，并核对重启单次复测的结论，不照抄吞吐数字。'},
      {stage:'动手验证',title:'RSInfer 独立冷启动验证矩阵',href:'/radar/rsinfer-cold-rebuild-release-gate/#report-experiments',task:'在站内实验矩阵中选择暖态、独立冷启动、回退对照，列出各组排除的假设。'},
      {stage:'补充反例',title:'Harness：原则、目标、实证三层规则',href:'/harness/#principles-goals-empirical-research',task:'用完整成功下降或样本不匹配的负例测裁判，而不是新增一套通用准出平台。'},
    ],
    quiz:{context:'教学状态：候选在匹配暖态请求下吞吐提升 15%，完整输出和时延目标均通过；独立冷启动后的同组验证未通过。',question:'允许候选自动推全吗？',choices:[
      {label:'允许，既然平均吞吐明显提高。',feedback:'暖态提升并不能抵消独立冷启失败，尤其是重启/新副本后可能恢复到不同状态。'},
      {label:'不允许，保留基线，定位冷态失败后独立复验。',feedback:'正确。当前只能说暖态证据通过；独立部署和交付门仍失败，不应自动放量。'},
      {label:'将冷启动从验收中移除即可。',feedback:'事后降低判据会污染下一轮比较。应冻结目标和基线，用独立证据复验。'},
    ],correct:1},
    boundary:'推理 RSI 是可递归改进的推理服务与验证闭环，不等同单一 InferRSI 项目或自动调参。真实生产放量必须走既有批准路径。',
  },
];

export function judgeFieldQuiz(quiz: FieldPath['quiz'], choice: number | null) {
  if (choice===null || !Number.isInteger(choice) || choice<0 || choice>=quiz.choices.length) {
    return {state:'unanswered',feedback:'请先选一个判断。'};
  }
  return {state:choice===quiz.correct?'correct':'incorrect',feedback:quiz.choices[choice].feedback};
}
