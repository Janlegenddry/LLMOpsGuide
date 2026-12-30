/** Captured controlled CPU fixture trace; normal positive waits for explicit write_complete before join returns. */
export const drainTraces = {
  "base/held": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": false,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild",
      "write_complete"
    ]
  },
  "base/finish_during_join": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": false,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "write_complete",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "write_complete",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ]
  },
  "base/idle": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": false,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "worker_idle_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "worker_idle_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ]
  },
  "base/live_worker": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": true,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "socket_close",
      "context_destroy",
      "scratch_abandon",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "socket_close",
      "context_destroy",
      "scratch_abandon",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild",
      "worker_direct_exit"
    ]
  },
  "head/held": {
    "success": false,
    "safe_to_restore": false,
    "unhealthy": true,
    "registered": true,
    "worker_alive": true,
    "queue_retained": true,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "scratch_abandon"
    ],
    "settled_log": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "scratch_abandon",
      "write_complete"
    ]
  },
  "head/finish_during_join": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": false,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "write_complete",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "write_start",
      "await_returned_error",
      "worker_loop_exit",
      "write_complete",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ]
  },
  "head/idle": {
    "success": true,
    "safe_to_restore": null,
    "unhealthy": false,
    "registered": false,
    "worker_alive": false,
    "queue_retained": false,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "worker_idle_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ],
    "settled_log": [
      "worker_idle_exit",
      "socket_close",
      "context_destroy",
      "scratch_close",
      "mr_deregister",
      "consensus_close",
      "cache_reset",
      "flip",
      "rebuild"
    ]
  },
  "head/live_worker": {
    "success": false,
    "safe_to_restore": false,
    "unhealthy": true,
    "registered": true,
    "worker_alive": true,
    "queue_retained": true,
    "join_requested_s": [
      3.0,
      2
    ],
    "before_release": [
      "scratch_abandon"
    ],
    "settled_log": [
      "scratch_abandon",
      "worker_direct_exit"
    ]
  }
} as const;
