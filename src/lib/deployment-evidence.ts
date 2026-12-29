// Curated evidence, not an inferred hardware compatibility matrix.
// The linked event/report is the canonical record for the source and details.
export const deploymentEvidence = [
  {
    model:'GLM-5.4',target:'H20 96GB · 32 卡',kind:'negative',status:'公开启动失败',
    event:'glm-5-4-open-weights',report:'sglang-glm54-h20-nvshmem-team-exhaustion',
    source:'https://github.com/sgl-project/sglang/issues/61355',
    condition:'SGLang 专用开发镜像 · TP32/EP32 · DeepEP',
    finding:'作者在 graph warmup 遇到 NVSHMEM team 有效配额 7 耗尽；不是模型权重显存 OOM。',
    boundary:'修复提案尚未合入时的证据；不可据此断言所有 H20 配置失败，亦未取得匹配设备正向复测。',
  },
  {
    model:'MiniCPM-o 5.5',target:'910B2 · 2×64 GiB',kind:'measured',status:'作者短语音实测',
    event:'minicpm-o-5-5-open-weights',report:'minicpm-o55-duplex-tool-session-contract',
    source:'https://github.com/vllm-project/vllm-omni/pull/13228',
    condition:'TP2 · V2 hybrid state · 外置 StepAudio2 NPU port',
    finding:'12 次顺序短语音会话，首音频中位 178.68 ms（从 client commit 起）；单设备配置，无匹配基线。',
    boundary:'不代表通用语音质量、视频、工具混合负载或正式镜像；固定配方仅 8,192 tokens / 两 session。',
  },
  {
    model:'Qwen4-35B-A3B',target:'910B 系列 · 双 NPU',kind:'mixed',status:'长上下文部分通过',
    event:'qwen4-35b-a3b-open-weights',report:'qwen4-ascend-long-context-admission',
    source:'https://github.com/vllm-project/vllm-ascend/issues/28641',
    condition:'BF16 · A2 与 A3 是不同配置，不能拼成同一次实验',
    finding:'A2 的目标 1M KV 不足（23.73 GiB 需求 / 13.36 GiB 可用）；另一 A3 配置输入 261,618 tokens，仅生成 8 tokens，长度停止。',
    boundary:'不能把启动、单次请求成功或 1M 声称等同于真实长文质量、并发 SLO 和线上可用容量。',
  },
  {
    model:'Qwen4-35B-A3B',target:'H20 96GB · TP4',kind:'measured',status:'作者同设备换位实测',
    event:'qwen4-35b-a3b-open-weights',report:'sglang-h20-moe-tuning-table-admission',
    source:'https://github.com/sgl-project/sglang/pull/56573',
    condition:'8卡用作两组 A/B · ShareGPT C64 · 每对换位两次',
    finding:'FP8 TP4 输出吞吐 2309→2383 tok/s；BF16 TP4 2141→2239，MTP BF16 TP4 2970→3129。',
    boundary:'旧 CUDA13.0/Torch2.14.1；正式 v1.0.1 有独立配置但不是同镜像复测。H20-3e 141GB 是 #56981，不可互换。',
  },
  {
    model:'MAGI-2',target:'950DT 96GiB / 910B A2',kind:'recipe',status:'公开实验配方',
    event:'magi-2-open-weights',report:'magi2-diffusion-serving-multimodal-gates',
    source:'https://github.com/vllm-project/vllm-omni/blob/7a23451f537f92b8f3f7005377de4c081d9f4c86/recipes/SandAI/MAGI-2/MAGI-2-NPU.md',
    condition:'8×950DT 参考 · rank-local DLO · BF16 pinned 缓存',
    finding:'固定配方每 worker 16GiB，8 rank 合128GiB仅 pinned cache；不是完整 host RAM 或磁盘预算。',
    boundary:'910B/A2八卡与950DT text TP8+VAE8在线组合未验证；示例MAGI-2-Dev不代表公开权重复测。',
  },
  {
    model:'Kimi K3.2 Flash',target:'H20 / 昇腾 910',kind:'api',status:'原厂 API 可用',
    event:'kimi-k3-2-flash-first-party-api',report:null,
    source:'https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart',
    condition:'12月28日原厂 API 事件 · 不含权重开放',
    finding:'已开放 API 接入；官方文档有思考和视觉输入、工具调用。',
    boundary:'不是独立权重或 SGLang/vLLM 自托管的证据，不能从托管模型推断用户设备适配。',
  },
] as const;
