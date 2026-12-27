// Original teaching models: titles inspired by public HarnessWorld topics, not a reproduction of the creator's videos.
import {richSourceNotes} from './harnessworld-rich-registry.mjs';
const sg='https://docs.sglang.io/docs/advanced_features/hicache_design';
const vl='https://docs.vllm.ai/en/latest/';
const nv='https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html';
const tm='https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/';
const mk=(id,slug,title,question,modes,steps,answer,source)=>{const n=richSourceNotes[slug];return {id,slug,title,question,modes,steps:n?.steps??steps,answer:n?.answer??answer,source,sources:n?.sources??[{label:'技术参考文档',url:source}],sourceNote:n?.note??'',duration:slug==='four-optimizations'?12:Math.ceil((n?.steps??steps).length*2.6+1.8)};};
export const scenes=[
 mk('6b306518000000000b0073ba','four-optimizations','LLM 推理的 4 种优化方法','按原图重绘：连续批处理、投机解码、前缀缓存、权重量化，在模型服务链路上分别作用于哪里？',['启用四项优化','基础路径（关闭优化）'],['输入与排队','连续批处理','投机解码','前缀缓存','权重量化'], '连续批处理复用空槽；投机解码先草稿后验证；相同前缀只计算一次；权重量化可释放模型显存占用，为 KV 留预算。编排和数值为教学示例，不代表实测收益。',sg),
 mk('6b2f19eb0000000028022285','pd-mooncake','P/D 分离：KV 究竟如何交接？','KV 数据和请求控制状态是两条链路。为什么 KV 全到仍不一定可解码？',['正常交接','控制消息延迟'],['Prefill 计算','准备目标槽位','KV 分块搬运','核对控制状态','Decode 开始'], '需要数据与调度条件均满足。此图仅为教学阶段顺序，不是具体 SGLang/Mooncake 版本的完整协议。',sg),
 mk('6b2d02350000000015027ef9','prefill-parallel','Prefill 的四类并行','看清张量、数据与专家、层以及上下文这四种切分维度。',['短上下文','长上下文'],['DP：分请求','TP：分张量','PP：分层','CP：分序列'], '并行可以组合：TP 有集合通信；DEP 面向 MoE 的 Attention 数据并行与专家并行组合；PP 有流水气泡；CP 交换远端注意力信息，实际实现依架构与引擎。',vl),
 mk('6b2ba1e0000000000f033983','gpu-mechanisms','GPU 内部：从数据到计算','HBM 容量、数据移动与计算执行是三个层次。',['连续访存','分散访存'],['Host 提交','HBM 全局内存','L2 缓存','SM / Shared / L1','Warp 与寄存器','Tensor Core / CUDA Core'], '访存合并、局部性、占用率和计算类型共同影响性能。图中组件数量与比例不是实物规格。',nv),
 mk('6b260e0b000000001b029bc2','paged-radix','分页与 Radix 前缀：不是引擎二选一','内存分配和前缀复用解决不同问题；两个引擎均有相关机制。',['不同前缀','共享前缀'],['请求 A 分配','请求 B 分配','逻辑到物理映射','匹配共享前缀','计算剩余 suffix'], '同一版本、缓存策略与负载下比较，不从引擎名推断谁更省显存或算力。',sg),
 mk('6b222205000000001201e439','kv-twelve','KV Cache：12 个机制速览','存储、复用、调度与搬运不是一回事。',['未共享','共享前缀'],['缓存 K/V','分页槽位','前缀复用','Radix 树','GQA','MLA','KV 量化','滑窗','淘汰','Host offload','跨节点存储','P/D 传输'], '12 个教学机制不代表原视频的目录。GQA/MLA/滑窗取决于模型和引擎支持，淘汰不必然使物理显存下降。',sg),
 mk('6b1ff789000000001100e7d2','scheduler','调度器中的请求生命周期','排队不等于执行；流式首包也不等于完整成功。',['正常执行','KV 槽位不足'],['到达等待队列','检查预算','Prefill 入批','Decode 连续入批','终止并释放'], '槽位与 token 预算决定是否能入批；阻塞、抢占、重算或中止的具体规则依版本。',vl),
 mk('6b1e72ea000000000f02ae97','kv-compression','KV 压缩为何不一定降低显存？','活跃逻辑字节减少，不表示已预分配的 GPU 池会立即收缩。',['固定预分配池','按需重新分配'],['初始池 16 单位','KV 使用 12 单位','压缩至 6 单位','观察物理分配'], '逻辑使用 12→6；固定16单位池仍占16，按需重新分配的教学例才可下降。实际看 allocated/reserved 与设备显存。',vl),
 mk('6b1e0232000000000a03c6b8','sampling','温度、Top-K 与 Top-P','同一 logits 如何变为候选分布？',['温度 1.0','温度 0.5'],['固定 logits','Softmax / 温度','Top-K = 3','Top-P = 0.8','重新归一化'], '温度改变概率形状；Top-K 限制候选数量，Top-P 保留累计概率达到阈值的最小前缀。教学例按 K 后 P 顺序；实际引擎以实现为准。',vl),
 mk('6b0acad000000000250080ab','cuda-scheduling','CUDA：百万线程怎样进入 SM？','一个 grid 的 block 被调度到 SM，block 划分为 warp。',['均匀执行','分支发散'],['Grid 提交','Block 派发','Warp 划分','Warp 执行','切换就绪 Warp'], 'NVIDIA CUDA warp 为32线程，资源限制同驻 block/warp 数。分支屏蔽会影响有效执行，不代表硬件线程数量变化。',nv),
 mk('6b095de2000000002500b107','loop-transformer','循环 Transformer：权重与执行次数','重复使用一组权重，并不等于只执行一次。',['单次执行','循环 3 次'],['输入 hidden state','第 1 次执行','第 2 次执行','第 3 次执行','输出与 KV 状态'], '示意共用权重块、实际执行状态随循环变化；KV 组织依模型。参数复用不证明任何具体模型能力或等价规模。',vl),
 mk('6b0705f9000000002a01d54b','batch-invariance','同一个 Prompt，为何输出可能不同？','即使贪心，浮点归约顺序随 batch 形状变化也可能改变边界 logits。',['批次依赖归约','固定归约顺序'],['相同输入 x','不同 batch 形状','归约顺序改变','近似相等 logits','比较 argmax'], '教学用近似值展示边界翻转；温度 0 不保证所有环境可复现，batch-invariant 算子是具体改善方向之一。',tm),
 mk('6b05b6a8000000001c03222b','gpu-capacity','GPU 部署容量：权重装得下就够吗？','预留 KV 与运行开销后，才知道是否具备启动空间。',['8×80 GiB','8×96 GiB'],['总设备显存','模型权重 560 GiB','运行开销 48 GiB','KV 预留 64 GiB','检查剩余'], '纯教学容量算例：需求合计672 GiB。80 GiB×8 不足，96 GiB×8 剩96；未计每 rank 不均匀及通信缓冲，不能当 Kimi K3 部署实测。',vl),
 mk('6b041319000000002b00707f','inference-parallel','推理并行：TP、PP、DP、EP','同一张拓扑上区分张量通信、层交接、请求路由和专家分发。',['单机内','跨两节点'],['DP：独立请求','TP：张量 AllReduce','PP：激活交接','EP：专家分发'], '跨机是否需要 hostNetwork 取决于网络配置与 rendezvous；物理 RDMA 并不强制 Pod 使用 hostNetwork。',vl),
];
export const byId=new Map(scenes.map(s=>[s.id,s]));
