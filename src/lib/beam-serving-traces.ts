// Fixed config and independently executed synthetic capacity fixture, not actual hardware.
export const beamCapture = {
  "scope": "synthetic ideal capacity only; author shares input; model config raw geometry; no hardware measurements",
  "layers": {
    "swa": 43,
    "global": 9,
    "heads": 8,
    "head_dim": 128,
    "draft_layers": 5,
    "draft_train_block": 16,
    "draft_window": 4096
  },
  "scenarios": [
    {
      "scenario": "math",
      "swaShare": 0.53,
      "fixedCapacityFraction": 0.44680851063829785,
      "idealUnifiedCapacityRatio": 2.238095238095238,
      "limitingPool": "global"
    },
    {
      "scenario": "benchmark",
      "swaShare": 0.28,
      "fixedCapacityFraction": 0.2916666666666667,
      "idealUnifiedCapacityRatio": 3.4285714285714284,
      "limitingPool": "global"
    },
    {
      "scenario": "coding-agent",
      "swaShare": 0.09,
      "fixedCapacityFraction": 0.23076923076923078,
      "idealUnifiedCapacityRatio": 4.333333333333333,
      "limitingPool": "global"
    }
  ],
  "payload": [
    {
      "tokens": 4000,
      "swaBytesFP8": 50724864,
      "fullBytesFP8": 73728000,
      "share": 0.4075829383886256
    },
    {
      "tokens": 9000,
      "swaBytesFP8": 50724864,
      "fullBytesFP8": 165888000,
      "share": 0.23417290673927843
    },
    {
      "tokens": 60000,
      "swaBytesFP8": 50724864,
      "fullBytesFP8": 1105920000,
      "share": 0.04385517593064763
    },
    {
      "tokens": 75000,
      "swaBytesFP8": 50724864,
      "fullBytesFP8": 1382400000,
      "share": 0.03539458792056796
    },
    {
      "tokens": 1048576,
      "swaBytesFP8": 50724864,
      "fullBytesFP8": 19327352832,
      "share": 0.0026176416874657575
    }
  ],
  "hypothetical_p90_ttf_threshold": {
    "2": {
      "aggregated_p90_qualifies": true,
      "pd_p90_qualifies": false
    },
    "10": {
      "aggregated_p90_qualifies": true,
      "pd_p90_qualifies": true
    }
  },
  "nvfp4_bytes_per_value": 0.5625,
  "ideal_fp8_to_nvfp4_payload_ratio": 1.7777777777777777
} as const;
export const beamLayerTypes = ["sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention", "sliding_attention", "sliding_attention", "sliding_attention", "full_attention"] as const;
