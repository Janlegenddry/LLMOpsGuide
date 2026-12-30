// Captured from fixed public AST with NumPy CPU adapter; not GPU data.
export const copyCapture = {
  "rows": {
    "base/True/cuda": {
      "retained_sources": [
        [
          6,
          11
        ],
        [
          7,
          12
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": false,
      "scratch_pinned": true
    },
    "base/True/cuda:0": {
      "retained_sources": [
        [
          6,
          11
        ],
        [
          7,
          12
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": true
    },
    "base/False/cuda": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": false,
      "scratch_pinned": false
    },
    "base/False/cuda:0": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": false
    },
    "head/True/cuda": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 6,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": false
    },
    "head/True/cuda:0": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 6,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": false
    },
    "head/False/cuda": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": false
    },
    "head/False/cuda:0": {
      "retained_sources": [
        [
          3,
          8
        ],
        [
          5,
          10
        ],
        [
          5,
          10
        ],
        [
          6,
          11
        ],
        [
          6,
          11
        ],
        [
          7,
          12
        ]
      ],
      "pin_calls_first3": 0,
      "copies_first3": 6,
      "no_allocation_step": true,
      "host_capacity_before": 32,
      "host_capacity_after": 64,
      "gpu_reused_first3": true,
      "scratch_pinned": false
    }
  },
  "gate": [
    {
      "pp": 1,
      "mode": "prefill",
      "result": "passes_this_guard"
    },
    {
      "pp": 1,
      "mode": "decode",
      "result": "passes_this_guard"
    },
    {
      "pp": 1,
      "mode": "null",
      "result": "passes_this_guard"
    },
    {
      "pp": 2,
      "mode": "prefill",
      "result": "passes_this_guard"
    },
    {
      "pp": 2,
      "mode": "decode",
      "result": "rejected"
    },
    {
      "pp": 2,
      "mode": "null",
      "result": "rejected"
    }
  ],
  "scope": "Exact fixed AST _ensure_prepare_length_buffers and prepare_for_decode plus DFlash PP guard. Synthetic NumPy CPU storage/tensor adapter, allocation target and allocator stubs, simulated deferred reads; no device, page-table kernel or real DMA. Pin snapshots model copy-source identity only. Pageable fallback copied synchronously in teaching adapter, no claim about actual backend."
} as const;
