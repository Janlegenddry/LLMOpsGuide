// Exact fixed public Python AST + asyncio capture; not an engine run.
export const readinessCapture = {
  "cases": {
    "base": {
      "idle": {
        "ready": true
      },
      "busy61": {
        "ready": true
      },
      "busy60": {
        "ready": true
      },
      "busy121/120": {
        "ready": true
      },
      "disabled": {
        "ready": true
      },
      "sleeping": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          0
        ]
      },
      "pending": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      },
      "failed": {
        "ready": false,
        "reason": "probe_failed",
        "engine_ranks": [
          0
        ],
        "error": "ValueError('synthetic')"
      },
      "dead": {
        "ready": false,
        "reason": "engine_dead"
      },
      "sleeping+stall+pending+failed": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          1
        ]
      },
      "stall+pending+failed": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          1
        ],
        "timeout_s": 20
      },
      "pending+failed": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      }
    },
    "v036": {
      "idle": {
        "ready": true
      },
      "busy61": {
        "ready": true
      },
      "busy60": {
        "ready": true
      },
      "busy121/120": {
        "ready": true
      },
      "disabled": {
        "ready": true
      },
      "sleeping": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          0
        ]
      },
      "pending": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      },
      "failed": {
        "ready": false,
        "reason": "probe_failed",
        "engine_ranks": [
          0
        ],
        "error": "ValueError('synthetic')"
      },
      "dead": {
        "ready": false,
        "reason": "engine_dead"
      },
      "sleeping+stall+pending+failed": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          1
        ]
      },
      "stall+pending+failed": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          1
        ],
        "timeout_s": 20
      },
      "pending+failed": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      }
    },
    "head": {
      "idle": {
        "ready": true
      },
      "busy61": {
        "ready": false,
        "reason": "stalled",
        "engine_ranks": [
          0
        ],
        "stall_timeout_s": 60
      },
      "busy60": {
        "ready": true
      },
      "busy121/120": {
        "ready": false,
        "reason": "stalled",
        "engine_ranks": [
          0
        ],
        "stall_timeout_s": 120
      },
      "disabled": {
        "ready": true
      },
      "sleeping": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          0
        ]
      },
      "pending": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      },
      "failed": {
        "ready": false,
        "reason": "probe_failed",
        "engine_ranks": [
          0
        ],
        "error": "ValueError('synthetic')"
      },
      "dead": {
        "ready": false,
        "reason": "engine_dead"
      },
      "sleeping+stall+pending+failed": {
        "ready": false,
        "reason": "sleeping",
        "engine_ranks": [
          1
        ]
      },
      "stall+pending+failed": {
        "ready": false,
        "reason": "stalled",
        "engine_ranks": [
          0
        ],
        "stall_timeout_s": 60
      },
      "pending+failed": {
        "ready": false,
        "reason": "probe_timeout",
        "engine_ranks": [
          0
        ],
        "timeout_s": 20
      }
    }
  },
  "single_flight": {
    "base": {
      "first_two": [
        "probe_timeout",
        "probe_timeout"
      ],
      "third": "ready",
      "fresh_fourth": "ready",
      "utility_calls": [
        0,
        0
      ]
    },
    "v036": {
      "first_two": [
        "probe_timeout",
        "probe_timeout"
      ],
      "third": "ready",
      "fresh_fourth": "ready",
      "utility_calls": [
        0,
        0
      ]
    },
    "head": {
      "first_two": [
        "probe_timeout",
        "probe_timeout"
      ],
      "third": "ready",
      "fresh_fourth": "ready",
      "utility_calls": [
        0,
        0
      ]
    }
  },
  "progress_clock": [
    {
      "state": "idle",
      "reply": "ok",
      "age": 0.0,
      "idle_probe_calls": 1
    },
    {
      "state": "new_busy",
      "reply": "busy",
      "age": 0.0,
      "idle_probe_calls": 1
    },
    {
      "state": "busy_61",
      "reply": "busy",
      "age": 61.0,
      "idle_probe_calls": 1
    },
    {
      "state": "progress_reset",
      "reply": "busy",
      "age": 1.0,
      "idle_probe_calls": 1
    },
    {
      "state": "sleeping",
      "reply": "sleeping",
      "age": 0.0,
      "idle_probe_calls": 1
    },
    {
      "state": "wake_busy_reset",
      "reply": "busy",
      "age": 0.0,
      "idle_probe_calls": 1
    }
  ],
  "scope": "Actual AST Python AsyncLLM aggregation and single-flight methods, real asyncio Futures and Tasks, synthetic engine utility replies; fixed proposal EngineCore health clock with fake monotonic and mocked probe. No real HTTP, engine, GPU, Rust compile, or production. Exact 60 threshold is strict age>60."
} as const;
