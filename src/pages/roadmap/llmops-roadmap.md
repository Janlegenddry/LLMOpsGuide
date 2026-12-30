---
layout: ../../layouts/ArticleLayout.astro
title: LLMOps 系统化学习路线
description: 面向大模型推理运维，按请求链路、GPU、引擎源码、分布式和生产稳定性建立八项可验收的学习任务。
section: 学习路线
updated: 2026-12-30
status: 持续更新
---

目标不是读完所有白皮书，而是**独立说明推理服务怎么运行、为什么会失败、怎样验证修复没有引入新的问题**。有运维经验的读者可以从第二或第三阶段开始；遇到生产现象，直接走[推理排障路线](/LLMOpsGuide/field-guide/)，不必先补完整门课。

## 先建立一张全局地图

一条完整链路可以拆成六段：

1. **数据与模型**：数据版本、训练配方、模型权重和 tokenizer 必须能对应起来。
2. **评测**：离线指标回答模型能力是否满足要求，线上指标回答真实用户是否得到价值。
3. **制品与发布**：权重、镜像、配置和运行环境需要被共同追踪。
4. **推理服务**：把模型计算转成有吞吐、时延和可用性约束的在线系统。
5. **可观测与运维**：用指标、日志和 Trace 识别退化，完成定位、止损和恢复。
6. **反馈闭环**：把线上问题重新送回评测和工程改进。

这六段不是线性流水线。一次超时，可能最终暴露的是模型输入分布变化、网关路由错误或发布配置漂移。

针对推理 Infra，有三个需要掌握的边界：**请求与资源、逻辑状态与物理布局、局部成功与端到端成功**。后面八项任务围绕这些边界展开。

先完成 [推理 Infra 十个现场反例自测](/LLMOpsGuide/roadmap/skill-check/)，记录首次判断与纠正结果，再选择需要补习的方向。

## 推荐学习顺序

每项任务至少读一个源码章节或技术报告，操作一个实验，最后独立写出答案。预计时间是建议投入，不是掌握认证；有不熟悉的代码时，优先读懂调用链，暂时不要求独立写 CUDA kernel。

| 阶段 | 任务 | 完成标志 |
| --- | --- | --- |
| 理解边界 | 1. 生成请求；2. 张量与采样 | 说明 token、hidden state、logits 和终态 |
| 系统基础 | 3. GPU 与显存；4. 并行与跨机通信 | 估算资源、画数据流、区分失败域 |
| 推理引擎 | 5. KV 与调度；6. P/D 与投机 | 读懂状态迁移、正确性与成本 |
| 稳定性与演进 | 7. 准入与诊断；8. 推理 RSI | 提出、验证或拒绝优化候选 |

### 第一阶段：理解边界

#### 任务 1：画完整请求链路（建议 2–3 小时）

- 阅读：[模型怎样一步步生成文字](/LLMOpsGuide/knowledge/sglang/primer/) → [Mini-SGLang：HTTP 接入、结果队列与协议边界](/LLMOpsGuide/knowledge/mini-sglang/ch07/) → [SGLang 联动 Trace](/LLMOpsGuide/knowledge/sglang/trace/)。
- 动手：[从 prompt 到 token](/LLMOpsGuide/observability/inference-animation/)；再做[流式输出完整性实验](/LLMOpsGuide/labs/stream-gate/)，比较正常 stop、error 后 DONE、工具参数不完整。
- 巩固：画 HTTP → tokenizer → scheduler → model → sampler → detokenizer → SSE 的边界；标出第一次计算、首个 ID、首个用户可见输出和结束确认。
- 验收反例：HTTP 200 已返回、连接已收到 DONE，但工具参数截断。必须说明为什么不能直接算成功，并给出独立的输出有效性条件。

#### 任务 2：理解张量、Attention 与采样（建议 3–5 小时）

- 阅读：[Mini-SGLang：Decoder 层](/LLMOpsGuide/knowledge/mini-sglang/ch20/) → [Attention 的形状与因果可见域](/LLMOpsGuide/knowledge/mini-sglang/ch22/) → [采样分支与结束条件](/LLMOpsGuide/knowledge/mini-sglang/ch29/)。
- 动手：[KV Cache 十二机制](/LLMOpsGuide/labs/harnessworld/kv-twelve/)，暂停在第五个 token，区分当前 Q、K/V 与历史项；比较[采样机制动画](/LLMOpsGuide/labs/harnessworld/sampling/)。
- 巩固：设 batch=1、序列长 4、hidden size=8、vocab size=16（教学参数）。写出 hidden state 与 logits 最后一维的形状，说明为何从 16 个候选中采样不等于存 16 个 KV。
- 通过条件：写出逻辑形状 [1,4,8] 与 [1,4,16]（若只计算最后位置 logits，实际输出可能为 [1,16]）；当前 token 的 K/V 也参与当前 causal Attention。不用两个张量的形状直接推导缓存显存，不把 temperature 当成模型权重参数。

### 第二阶段：补齐系统基础

#### 任务 3：建立 GPU 与显存的数量级直觉（建议 4–6 小时）

- 阅读：[GPU 十二机制](/LLMOpsGuide/labs/harnessworld/gpu-mechanisms/)、[CUDA 调度](/LLMOpsGuide/labs/harnessworld/cuda-scheduling/)、[Mini-SGLang：内存预算与页尾碎片](/LLMOpsGuide/knowledge/mini-sglang/ch14/)。
- 动手：[硬件互联实验](/LLMOpsGuide/infrastructure/hardware-3d/) 和[卡型、显存和模型部署预算](/LLMOpsGuide/labs/harnessworld/gpu-capacity/)；分别估算权重、KV 与动态峰值。
- 巩固：教学模型 32 层、8 个 KV heads、head dim=128、BF16 KV。每 token 全层原始逻辑 KV = 2 × 32 × 8 × 128 × 2 B = 131,072 B（128 KiB）。8,192 tokens = 1 GiB。解释为何 TP 切分、padding、量化、MLA、滑窗和不同布局会影响每张卡的实际存储。
- 扩展练习：[HBM、H20/910B 与 Roofline](/LLMOpsGuide/radar/hbm-accelerator-system-roofline-h20-ascend/) → [异构硬件选型工作表](/LLMOpsGuide/infrastructure/hardware-selection/)，在同样业务分母、完整 SLO 与最差 Rank 余量下算每百万合格输出的资源成本。
- 通过条件：区分权重、KV、activation/workspace、CUDA Graph、通信 buffer 与预留，不把模型能装下等同最大上下文可用。[910B 长上下文准入案例](/LLMOpsGuide/radar/qwen4-ascend-long-context-admission/)检验这个边界。

#### 任务 4：从单机到跨机（建议 4–6 小时）

- 阅读：[Mini-SGLang：TP 与 NCCL](/LLMOpsGuide/knowledge/mini-sglang/ch25/) → [TP / PP 选型](/LLMOpsGuide/radar/inference-tp-pp-topology-selection/) → [多机 RDMA / hostNetwork](/LLMOpsGuide/radar/multinode-inference-rdma-hostnetwork-transport/)。
- 动手：[TP / PP 选型实验](/LLMOpsGuide/labs/parallel/)；同卡数改变切分，观察 layer 内 collective 与 stage 间 activation；分别改变 microbatch 和带宽假设，不把教学模型当实测。
- 巩固：画 TP8+PP2 的 2 个主机、16 个 rank；标出同机 TP collective 和跨机 PP stage 交接，说明 RDMA 物理 NIC、Pod 网络模式、初始化 rendezvous 的区别。
- 验收反例：两节点 IP ping 通，不能证明 RDMA 通道和集合通信可用。对照[Ascend MC2 / RoCE 准入](/LLMOpsGuide/radar/vllm-ascend-minimax-mc2-colocation-roce-admission/)，写出与实际卡型、驱动、版本和 Rank 匹配的验证项。

### 第三阶段：深入推理引擎

#### 任务 5：缓存身份、页表与批次（建议 4–6 小时）

- 阅读：[SGLang 调度循环](/LLMOpsGuide/knowledge/sglang/scheduler/) → [SGLang 前缀树、页与内存](/LLMOpsGuide/knowledge/sglang/kv/) → [Mini-SGLang：缓存所有权](/LLMOpsGuide/knowledge/mini-sglang/ch16/)。
- 动手：[KV 身份实验](/LLMOpsGuide/labs/kv-identity/) 与[Agent 路由实验](/LLMOpsGuide/labs/agent-routing/)，改变 KV head layout、P 任务积压和 D 槽位。
- 巩固：画两会话共享同一 system prompt 的 prefix tree。列出复用身份：模型与版本、实际 token prefix、位置及相关语义、adapter 或隔离要求与布局契约。区分命中、已物化、可读、可用的状态。采样参数未必影响既定前缀 KV，但会改变后续生成的 token 序列。
- 通过条件：用错头反例解释“相同长度或校验通过不等于状态正确”；用排队反例解释“命中率提升不等于 TTFT 下降”。

#### 任务 6：P/D 分离、异步状态与投机解码（建议 4–6 小时）

- 阅读：[P/D 交接实战手册](/LLMOpsGuide/handbooks/pd-handoff/) → [两个 Ready 的配对边界](/LLMOpsGuide/radar/sglang-pd-pair-contract-isolation/) → [DSpine2 的 b8、anchor 和验证槽](/LLMOpsGuide/radar/dspine2-draft-state-anchor-admission/)。
- 动手：在交接手册分别提前数据、控制消息、可读确认的时刻；在[四种 LLM 推理优化动画](/LLMOpsGuide/labs/harnessworld/four-optimizations/)比较 Continuous Batching、Prefix Cache、Speculative Decoding 和量化分别操作的对象。
- 巩固：画一次 P→D 转移的 KV 持有、传输、确认、Decode 准入、回收；写出取消和断连分别应该结算什么。对 speculative decoding 标明 draft 生成、target 验证、接受、回退和状态恢复。
- 通过条件：能说明未完成的 P/D 交接如何被安全拒绝；能解释接受长度提升为什么还需看 verify 成本、batch、吞吐和服务 SLO，不能直接认定提速。

### 第四阶段：建立可观测与排障方法

#### 任务 7：用生产现象倒推证据（建议 5–8 小时）

- 阅读：[请求级 SLO 与 goodput](/LLMOpsGuide/radar/inference-request-level-slo-goodput-contract/) → [GPU 不忙、TTFT 却高](/LLMOpsGuide/radar/sglang-nsys-profile-fault-domain-evidence/) → [推理排障路线](/LLMOpsGuide/field-guide/)。
- 动手：[503 错误归因](/LLMOpsGuide/labs/endpoint-ejection/)；另选 Ready 后首次请求慢、P/D 交接或流式终态任一现象，操作对应实验，记录反例。 然后完成[Goodput 与完整请求账](/LLMOpsGuide/labs/goodput/)，固定同一批请求，拒绝丢弃慢请求抬高成功者达标率的候选。 把已有证据填入[交付验收工作表](/LLMOpsGuide/labs/release-evidence/)，体验失败保留与缺证阻断（只使用脱敏示例）。
- 巩固：模拟一次交付或故障复盘。固定 engine/image/模型/config/硬件/请求分布和时钟，先列两三个可区分的解释，再为每条列出能够推翻它的证据。把启动 Ready、真实流量、完整成功、首字及逐 token SLO 分开验收。
- 通过条件：区分错误归因与错误码、可用性与结果正确性、排队和 kernel 时间；缺根因证据时明确未知。不因 HTTP 200、Pod Ready、nsys 命令成功或 GPU 均值偏低，就宣布服务恢复或定位完成。

#### 任务 8：推理 RSI 与可复用验证闭环（建议 5–8 小时）

- 阅读：[推理 RSI：AIPerf 自动搜索证据边界](/LLMOpsGuide/radar/aiperf-adaptive-search-rsi-evidence-boundary/) → [Armil 独立验证](/LLMOpsGuide/radar/armil-independent-verification-serving-rsi/) → [冷重建的 release gate](/LLMOpsGuide/radar/rsinfer-cold-rebuild-release-gate/)。
- 动手：选择此前做错的一项实验，写成 baseline / candidate / rejected alternative 离线验证。阅读[Harness 工程](/LLMOpsGuide/harness/)的独立评估和失败保留方法；明确哪些结果可自动采纳，哪些必须人工复核。
- 巩固：固定负载和版本，保存匹配实验的原始输入、SLO、正确性、候选变更、撤回条件和失败原因。下一轮从已知失败和未决问题继续，而非重复试错。
- 通过条件：没有独立样本、冷启动、同口径 baseline、破坏性回归验证和可信发布门槛时，不能宣称优化已对生产生效。学习阶段只进行离线教学模拟，不操作生产。

## 怎样判断自己真正掌握了

不要只问“这个概念能否复述”。用实际产出来检验：

| 层级 | 检验任务 | 产出 |
| --- | --- | --- |
| 理解 | 解释机制为什么存在、画出数据对象 | 一页数据流图 |
| 应用 | 从源码与公开部署配置找到同一机制 | 配置、调用点、指标及版本对照 |
| 诊断 | 用证据区分两个错误假设 | 可反驳的故障复盘 |
| 演进 | 在同口径独立验证上拒绝不安全候选 | 可复现的放行 / 拒绝记录 |

每项先尝试、再回读，隔天不看原文重画一次。答错时写清是概念边界、源码调用、单位还是证据不足，下次优先回到对应章节，而非重读全部资料。

## 做一次迁移练习

设想一条教学请求：客户端 TTFT 600 ms，经时钟对齐的 Trace 发现引擎入队前 400 ms；KV 命中且 GPU 平均利用率 5%。随后 SSE 返回工具调用片段后断开。

1. 画网关、队列、Prefill、Decode、输出链路，标记已知时刻。
2. 写出两个原因候选，以及什么观测能够区分。
3. 判断工具请求是否完成、是否符合 SLO，以及哪些指标仍不足以归因。
4. 分辨读回 KV、排队和生成失败的影响；提出一次只变更一个条件的验证，并指定拒绝上线条件。

**核对要点**：400 ms 处于引擎入队之前，不等于全部是网关排队；命中率不保证 KV 已可用，GPU 均值也不能定位请求。连接断开后缺完整工具参数和适用终态，不能算该请求成功。按[首字慢](/LLMOpsGuide/field-guide/#ttft)和[流式终态](/LLMOpsGuide/field-guide/#stream-final-contract)回读。

如果只想复习术语，从[术语速查](/LLMOpsGuide/glossary/)和[站内检索与白皮书](/LLMOpsGuide/library/)开始；如果已经有生产现象，直接打开[推理排障路线](/LLMOpsGuide/field-guide/)。学习路线不是故障处理手册，也不替代特定版本、卡型和真实流量的独立验证。
