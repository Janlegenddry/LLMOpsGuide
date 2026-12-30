// Actual fixed-class CPU trace receipts for synthetic strings. Four classes agree per variant.
export const traces = {
  "nonstream": {
    "input": {
      "raw": "visible:<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
      "force": false
    },
    "old": [
      {
        "reasoning": "visible:",
        "normal": "<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": null,
        "stripped": null
      }
    ],
    "new": [
      {
        "reasoning": "",
        "normal": "visible:<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": null,
        "stripped": null
      }
    ]
  },
  "opener": {
    "input": {
      "raw": "<think>work</think>visible",
      "force": false
    },
    "old": [
      {
        "reasoning": "work",
        "normal": "visible",
        "tail": null,
        "stripped": null
      }
    ],
    "new": [
      {
        "reasoning": "work",
        "normal": "visible",
        "tail": null,
        "stripped": null
      }
    ]
  },
  "opener-tool": {
    "input": {
      "raw": "<think>work</think>visible:<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
      "force": false
    },
    "old": [
      {
        "reasoning": "work",
        "normal": "visible:<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": null,
        "stripped": null
      }
    ],
    "new": [
      {
        "reasoning": "work",
        "normal": "visible:<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": null,
        "stripped": null
      }
    ]
  },
  "split": {
    "input": {
      "chunks": [
        "work</think><to",
        "ol_call>",
        "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>"
      ],
      "force": true
    },
    "old": [
      {
        "reasoning": "work",
        "normal": "<to",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "ol_call>",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "store<arg_key>note</arg_key><arg_value>pq",
        "normal": "r</arg_value></tool_call>",
        "tail": null,
        "stripped": true
      }
    ],
    "new": [
      {
        "reasoning": "work",
        "normal": "<to",
        "tail": "/think><to",
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "ol_call>",
        "tail": "tool_call>",
        "stripped": true
      },
      {
        "reasoning": "",
        "normal": "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": "tool_call>",
        "stripped": true
      }
    ]
  },
  "implicit": {
    "input": {
      "chunks": [
        "work<to",
        "ol_call>",
        "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>"
      ],
      "force": true
    },
    "old": [
      {
        "reasoning": "work",
        "normal": "",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "<tool_call>",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "store<arg_key>note</arg_key><arg_value>pq",
        "normal": "r</arg_value></tool_call>",
        "tail": null,
        "stripped": true
      }
    ],
    "new": [
      {
        "reasoning": "work",
        "normal": "",
        "tail": "work<to",
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "<tool_call>",
        "tail": "tool_call>",
        "stripped": true
      },
      {
        "reasoning": "",
        "normal": "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": "tool_call>",
        "stripped": true
      }
    ]
  },
  "no-prefix": {
    "input": {
      "chunks": [
        "<to",
        "ol_call>",
        "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>"
      ],
      "force": false
    },
    "old": [
      {
        "reasoning": "",
        "normal": "",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "<tool_call>",
        "tail": null,
        "stripped": false
      },
      {
        "reasoning": "store<arg_key>note</arg_key><arg_value>pq",
        "normal": "r</arg_value></tool_call>",
        "tail": null,
        "stripped": true
      }
    ],
    "new": [
      {
        "reasoning": "",
        "normal": "",
        "tail": "<to",
        "stripped": false
      },
      {
        "reasoning": "",
        "normal": "<tool_call>",
        "tail": "tool_call>",
        "stripped": true
      },
      {
        "reasoning": "",
        "normal": "store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": "tool_call>",
        "stripped": true
      }
    ]
  },
  "one-chunk": {
    "input": {
      "chunks": [
        "work</think><tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>"
      ],
      "force": true
    },
    "old": [
      {
        "reasoning": "work",
        "normal": "<tool_call>store<arg_key>note</arg_key><arg_value>pq</think>r</arg_value></tool_call>",
        "tail": null,
        "stripped": true
      }
    ],
    "new": [
      {
        "reasoning": "work",
        "normal": "<tool_call>store<arg_key>note</arg_key><arg_value>p<think>q</think>r</arg_value></tool_call>",
        "tail": "tool_call>",
        "stripped": true
      }
    ]
  }
} as const;
