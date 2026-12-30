// Original fixed synthetic prefix/cycle fixture, not measured GPU.
export const draftCapture = {
  "conditional_probabilities": [
    0.9,
    0.8,
    0.6,
    0.5
  ],
  "trials_per_budget": 200000,
  "rows": [
    {
      "budget": 2,
      "survival": [
        0.9,
        0.7200000000000001
      ],
      "mean_accepted": 1.62,
      "mean_committed": 2.62,
      "simulation_mean_accepted": 1.616945,
      "synthetic_load": "light",
      "draft_ms": 0.25,
      "verify_ms": 1.35,
      "committed_tokens_per_ms": 1.6375
    },
    {
      "budget": 2,
      "survival": [
        0.9,
        0.7200000000000001
      ],
      "mean_accepted": 1.62,
      "mean_committed": 2.62,
      "simulation_mean_accepted": 1.616945,
      "synthetic_load": "busy",
      "draft_ms": 0.25,
      "verify_ms": 1.8,
      "committed_tokens_per_ms": 1.2780487804878051
    },
    {
      "budget": 4,
      "survival": [
        0.9,
        0.7200000000000001,
        0.43200000000000005,
        0.21600000000000003
      ],
      "mean_accepted": 2.2680000000000002,
      "mean_committed": 3.2680000000000002,
      "simulation_mean_accepted": 2.26535,
      "synthetic_load": "light",
      "draft_ms": 0.25,
      "verify_ms": 1.45,
      "committed_tokens_per_ms": 1.9223529411764708
    },
    {
      "budget": 4,
      "survival": [
        0.9,
        0.7200000000000001,
        0.43200000000000005,
        0.21600000000000003
      ],
      "mean_accepted": 2.2680000000000002,
      "mean_committed": 3.2680000000000002,
      "simulation_mean_accepted": 2.26535,
      "synthetic_load": "busy",
      "draft_ms": 0.25,
      "verify_ms": 2.8,
      "committed_tokens_per_ms": 1.0714754098360657
    }
  ],
  "scope": "Original independent Bernoulli-prefix toy; one target correction/bonus token per cycle ignoring EOS/caps. Synthetic elapsed costs (not GPU or author results), same q for all architectures. Not a comparison of algorithm measured performance."
} as const;
