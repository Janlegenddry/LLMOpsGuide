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
    model:'Kimi K3.2 Flash',target:'H20 / 昇腾 910',kind:'api',status:'原厂 API 可用',
    event:'kimi-k3-2-flash-first-party-api',report:null,
    source:'https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart',
    condition:'12月28日原厂 API 事件 · 不含权重开放',
    finding:'已开放 API 接入；官方文档有思考和视觉输入、工具调用。',
    boundary:'不是独立权重或 SGLang/vLLM 自托管的证据，不能从托管模型推断用户设备适配。',
  },
] as const;
