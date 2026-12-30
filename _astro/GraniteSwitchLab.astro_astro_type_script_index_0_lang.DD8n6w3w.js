var e={cases:[{scenario:`single`,mode:`base`,think:!0,length:22,baseLength:22,rawLcp:22,subLcp:22,control:null,controlPos:null,substitute:null,rawTail:[30,100257,198,100256,78191,198,100274,198],subTail:[30,100257,198,100256,78191,198,100274,198],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`guardian-core`,think:!0,length:22,baseLength:22,rawLcp:20,subLcp:22,control:100352,controlPos:20,substitute:100274,rawTail:[30,100257,198,100256,78191,198,100352,198],subTail:[30,100257,198,100256,78191,198,100274,198],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`rt|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<|guardian-core|>
`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`context_relevance_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100353,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100353],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`safety_guard_multilingual_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100354,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100354],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`m_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`hallucination_detection_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100355,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100355],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`safety_guard_en_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100356,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100356],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`answerability_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100357,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100357],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|answerability_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`tool_hallucination_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100358,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100358],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`category_routing_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100359,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100359],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|category_routing_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`math_routing_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100360,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100360],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|math_routing_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`subtask_routing_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100361,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100361],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`sycophancy_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100362,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100362],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`context_privacy_probe`,think:!0,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100363,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100363],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`unknown`,think:!0,length:22,baseLength:22,rawLcp:22,subLcp:22,control:null,controlPos:null,substitute:null,rawTail:[30,100257,198,100256,78191,198,100274,198],subTail:[30,100257,198,100256,78191,198,100274,198],baseTail:[30,100257,198,100256,78191,198,100274,198],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`single`,mode:`base`,think:!1,length:22,baseLength:22,rawLcp:22,subLcp:22,control:null,controlPos:null,substitute:null,rawTail:[30,100257,198,100256,78191,198,100274,100275],subTail:[30,100257,198,100256,78191,198,100274,100275],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`guardian-core`,think:!1,length:22,baseLength:22,rawLcp:20,subLcp:22,control:100352,controlPos:20,substitute:100274,rawTail:[30,100257,198,100256,78191,198,100352,100275],subTail:[30,100257,198,100256,78191,198,100274,100275],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`tem
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<|guardian-core|></think>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`context_relevance_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100353,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100353],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`safety_guard_multilingual_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100354,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100354],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`m_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`hallucination_detection_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100355,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100355],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`safety_guard_en_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100356,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100356],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`answerability_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100357,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100357],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|answerability_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`tool_hallucination_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100358,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100358],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`category_routing_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100359,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100359],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|category_routing_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`math_routing_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100360,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100360],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|math_routing_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`subtask_routing_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100361,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100361],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`sycophancy_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100362,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100362],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`context_privacy_probe`,think:!1,length:18,baseLength:22,rawLcp:17,subLcp:18,control:100363,controlPos:17,substitute:100256,rawTail:[279,6864,315,9822,30,100257,198,100363],subTail:[279,6864,315,9822,30,100257,198,100256],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`<|im_start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`single`,mode:`unknown`,think:!1,length:22,baseLength:22,rawLcp:22,subLcp:22,control:null,controlPos:null,substitute:null,rawTail:[30,100257,198,100256,78191,198,100274,100275],subTail:[30,100257,198,100256,78191,198,100274,100275],baseTail:[30,100257,198,100256,78191,198,100274,100275],suffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`start|>system
<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`base`,think:!0,length:47,baseLength:47,rawLcp:47,subLcp:47,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`guardian-core`,think:!0,length:47,baseLength:47,rawLcp:45,subLcp:47,control:100352,controlPos:45,substitute:100274,rawTail:[13,100257,198,100256,78191,198,100352,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`</think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<|guardian-core|>
`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`context_relevance_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100353,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100353],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`stant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`safety_guard_multilingual_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100354,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100354],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`hink></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`hallucination_detection_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100355,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100355],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`safety_guard_en_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100356,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100356],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`answerability_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100357,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100357],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|answerability_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`tool_hallucination_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100358,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100358],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`tant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`category_routing_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100359,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100359],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`istant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|category_routing_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`math_routing_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100360,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100360],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`>assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|math_routing_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`subtask_routing_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100361,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100361],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`sycophancy_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100362,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100362],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`t|>assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`context_privacy_probe`,think:!0,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100363,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100363],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`unknown`,think:!0,length:47,baseLength:47,rawLcp:47,subLcp:47,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`nt
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi`,mode:`base`,think:!1,length:47,baseLength:47,rawLcp:47,subLcp:47,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`guardian-core`,think:!1,length:47,baseLength:47,rawLcp:45,subLcp:47,control:100352,controlPos:45,substitute:100274,rawTail:[13,100257,198,100256,78191,198,100352,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<|guardian-core|></think>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`context_relevance_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100353,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100353],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`stant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`safety_guard_multilingual_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100354,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100354],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`hink></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`hallucination_detection_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100355,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100355],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`safety_guard_en_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100356,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100356],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`answerability_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100357,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100357],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|answerability_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`tool_hallucination_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100358,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100358],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`tant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`category_routing_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100359,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100359],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`istant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|category_routing_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`math_routing_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100360,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100360],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`>assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|math_routing_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`subtask_routing_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100361,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100361],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`sycophancy_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100362,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100362],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`t|>assistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`context_privacy_probe`,think:!1,length:43,baseLength:47,rawLcp:42,subLcp:43,control:100363,controlPos:42,substitute:100256,rawTail:[5618,15806,279,4320,13,100257,198,100363],subTail:[5618,15806,279,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`sistant
<think></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi`,mode:`unknown`,think:!1,length:47,baseLength:47,rawLcp:47,subLcp:47,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`nk></think>Paris.<|im_end|>
<|im_start|>user
Please evaluate the answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`base`,think:!0,length:67,baseLength:67,rawLcp:67,subLcp:67,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`guardian-core`,think:!0,length:67,baseLength:67,rawLcp:65,subLcp:67,control:100352,controlPos:65,substitute:100274,rawTail:[13,100257,198,100256,78191,198,100352,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<|guardian-core|>
`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`context_relevance_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100353,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100353],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`rt|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`safety_guard_multilingual_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100354,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100354],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`stant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`hallucination_detection_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100355,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100355],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`sistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`safety_guard_en_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100356,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100356],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`answerability_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100357,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100357],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|answerability_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`tool_hallucination_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100358,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100358],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`t|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`category_routing_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100359,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100359],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`art|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|category_routing_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`math_routing_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100360,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100360],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`m_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|math_routing_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`subtask_routing_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100361,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100361],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`sycophancy_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100362,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100362],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`|im_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`context_privacy_probe`,think:!0,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100363,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100363],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`unknown`,think:!0,length:67,baseLength:67,rawLcp:67,subLcp:67,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,198],subTail:[13,100257,198,100256,78191,198,100274,198],baseTail:[13,100257,198,100256,78191,198,100274,198],suffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`multi2`,mode:`base`,think:!1,length:67,baseLength:67,rawLcp:67,subLcp:67,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`guardian-core`,think:!1,length:67,baseLength:67,rawLcp:65,subLcp:67,control:100352,controlPos:65,substitute:100274,rawTail:[13,100257,198,100256,78191,198,100352,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<|guardian-core|></think>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`context_relevance_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100353,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100353],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`rt|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`safety_guard_multilingual_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100354,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100354],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`stant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`hallucination_detection_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100355,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100355],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`sistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`safety_guard_en_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100356,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100356],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`answerability_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100357,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100357],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|answerability_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`tool_hallucination_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100358,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100358],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`t|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`category_routing_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100359,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100359],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`art|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|category_routing_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`math_routing_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100360,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100360],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`m_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|math_routing_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`subtask_routing_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100361,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100361],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`sycophancy_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100362,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100362],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`|im_start|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`context_privacy_probe`,think:!1,length:63,baseLength:67,rawLcp:62,subLcp:63,control:100363,controlPos:62,substitute:100256,rawTail:[4061,279,1566,4320,13,100257,198,100363],subTail:[4061,279,1566,4320,13,100257,198,100256],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`tart|>assistant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`multi2`,mode:`unknown`,think:!1,length:67,baseLength:67,rawLcp:67,subLcp:67,control:null,controlPos:null,substitute:null,rawTail:[13,100257,198,100256,78191,198,100274,100275],subTail:[13,100257,198,100256,78191,198,100274,100275],baseTail:[13,100257,198,100256,78191,198,100274,100275],suffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`ant
<think></think>12.<|im_end|>
<|im_start|>user
Check the last answer.<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`base`,think:!0,length:70,baseLength:70,rawLcp:70,subLcp:70,control:null,controlPos:null,substitute:null,rawTail:[11571,100257,198,100256,78191,198,100274,198],subTail:[11571,100257,198,100256,78191,198,100274,198],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`guardian-core`,think:!0,length:70,baseLength:70,rawLcp:68,subLcp:70,control:100352,controlPos:68,substitute:100274,rawTail:[11571,100257,198,100256,78191,198,100352,198],subTail:[11571,100257,198,100256,78191,198,100274,198],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`stant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<|guardian-core|>
`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`context_relevance_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100353,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100353],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`m_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`safety_guard_multilingual_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100354,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100354],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`hallucination_detection_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100355,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100355],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`t|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`safety_guard_en_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100356,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100356],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`answerability_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100357,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100357],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|answerability_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`tool_hallucination_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100358,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100358],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`category_routing_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100359,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100359],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|category_routing_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`math_routing_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100360,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100360],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`>
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|math_routing_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`subtask_routing_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100361,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100361],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`sycophancy_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100362,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100362],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`d|>
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`context_privacy_probe`,think:!0,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100363,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100363],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`unknown`,think:!0,length:70,baseLength:70,rawLcp:70,subLcp:70,control:null,controlPos:null,substitute:null,rawTail:[11571,100257,198,100256,78191,198,100274,198],subTail:[11571,100257,198,100256,78191,198,100274,198],baseTail:[11571,100257,198,100256,78191,198,100274,198],suffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`,baseSuffix:`tart|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think>
`},{scenario:`unicode`,mode:`base`,think:!1,length:70,baseLength:70,rawLcp:70,subLcp:70,control:null,controlPos:null,substitute:null,rawTail:[11571,100257,198,100256,78191,198,100274,100275],subTail:[11571,100257,198,100256,78191,198,100274,100275],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`guardian-core`,think:!1,length:70,baseLength:70,rawLcp:68,subLcp:70,control:100352,controlPos:68,substitute:100274,rawTail:[11571,100257,198,100256,78191,198,100352,100275],subTail:[11571,100257,198,100256,78191,198,100274,100275],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<|guardian-core|></think>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`context_relevance_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100353,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100353],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`m_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|context_relevance_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`safety_guard_multilingual_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100354,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100354],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|safety_guard_multilingual_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`hallucination_detection_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100355,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100355],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`t|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|hallucination_detection_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`safety_guard_en_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100356,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100356],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|safety_guard_en_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`answerability_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100357,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100357],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|answerability_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`tool_hallucination_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100358,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100358],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|tool_hallucination_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`category_routing_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100359,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100359],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|category_routing_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`math_routing_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100360,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100360],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`>
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|math_routing_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`subtask_routing_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100361,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100361],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|subtask_routing_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`sycophancy_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100362,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100362],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`d|>
<|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|sycophancy_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`context_privacy_probe`,think:!1,length:66,baseLength:70,rawLcp:65,subLcp:66,control:100363,controlPos:65,substitute:100256,rawTail:[8239,102,7305,245,11571,100257,198,100363],subTail:[8239,102,7305,245,11571,100257,198,100256],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`|im_start|>assistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|context_privacy_probe|>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`},{scenario:`unicode`,mode:`unknown`,think:!1,length:70,baseLength:70,rawLcp:70,subLcp:70,control:null,controlPos:null,substitute:null,rawTail:[11571,100257,198,100256,78191,198,100274,100275],subTail:[11571,100257,198,100256,78191,198,100274,100275],baseTail:[11571,100257,198,100256,78191,198,100274,100275],suffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`,baseSuffix:`ssistant
<think></think>缓存保存可复用的状态。<|im_end|>
<|im_start|>user
这个回答有帮助吗？<|im_end|>
<|im_start|>assistant
<think></think>`}],history:[{scenario:`single`,history:`all-none`,valid:!0,rawLcp:22,baseLcp:20,subLcp:22,controlCount:1,length:22,previousLength:22,tail:[30,100257,198,100256,78191,198,100352,100275]},{scenario:`single`,history:`all-guardian`,valid:!0,rawLcp:22,baseLcp:20,subLcp:22,controlCount:1,length:22,previousLength:22,tail:[30,100257,198,100256,78191,198,100352,100275]},{scenario:`single`,history:`bad-length`,valid:!1,error:`history_adapters has 1 entries but the conversation has 0 assistant messages; pass exactly one entry (an adapter name or none) per assistant message`},{scenario:`single`,history:`bad-name`,valid:!1,error:`history_adapters has 1 entries but the conversation has 0 assistant messages; pass exactly one entry (an adapter name or none) per assistant message`},{scenario:`multi`,history:`all-none`,valid:!0,rawLcp:47,baseLcp:45,subLcp:47,controlCount:1,length:47,previousLength:47,tail:[13,100257,198,100256,78191,198,100352,100275]},{scenario:`multi`,history:`all-guardian`,valid:!0,rawLcp:26,baseLcp:26,subLcp:47,controlCount:2,length:47,previousLength:47,tail:[13,100257,198,100256,78191,198,100352,100275]},{scenario:`multi`,history:`bad-length`,valid:!1,error:`history_adapters has 2 entries but the conversation has 1 assistant messages; pass exactly one entry (an adapter name or none) per assistant message`},{scenario:`multi`,history:`bad-name`,valid:!1,error:`history_adapters names answerability_probe, which is not a Shadow Residual adapter of this checkpoint`},{scenario:`multi2`,history:`all-none`,valid:!0,rawLcp:67,baseLcp:65,subLcp:67,controlCount:1,length:67,previousLength:67,tail:[13,100257,198,100256,78191,198,100352,100275]},{scenario:`multi2`,history:`all-guardian`,valid:!0,rawLcp:24,baseLcp:24,subLcp:67,controlCount:3,length:67,previousLength:67,tail:[13,100257,198,100256,78191,198,100352,100275]},{scenario:`multi2`,history:`bad-length`,valid:!1,error:`history_adapters has 3 entries but the conversation has 2 assistant messages; pass exactly one entry (an adapter name or none) per assistant message`},{scenario:`multi2`,history:`bad-name`,valid:!1,error:`history_adapters names answerability_probe, which is not a Shadow Residual adapter of this checkpoint`},{scenario:`unicode`,history:`all-none`,valid:!0,rawLcp:70,baseLcp:68,subLcp:70,controlCount:1,length:70,previousLength:70,tail:[11571,100257,198,100256,78191,198,100352,100275]},{scenario:`unicode`,history:`all-guardian`,valid:!0,rawLcp:33,baseLcp:33,subLcp:70,controlCount:2,length:70,previousLength:70,tail:[11571,100257,198,100256,78191,198,100352,100275]},{scenario:`unicode`,history:`bad-length`,valid:!1,error:`history_adapters has 2 entries but the conversation has 1 assistant messages; pass exactly one entry (an adapter name or none) per assistant message`},{scenario:`unicode`,history:`bad-name`,valid:!1,error:`history_adapters names answerability_probe, which is not a Shadow Residual adapter of this checkpoint`}],labels:[{name:`guardian-core`,control:100352,substitute:100274,readLayer:null,labels:[]},{name:`context_relevance_probe`,control:100353,substitute:100256,readLayer:33,labels:[{id:6836,text:`none`},{id:543,text:`all`}]},{name:`safety_guard_multilingual_probe`,control:100354,substitute:100256,readLayer:25,labels:[{id:39257,text:`unsafe`},{id:19193,text:`safe`}]},{name:`hallucination_detection_probe`,control:100355,substitute:100256,readLayer:29,labels:[{id:2201,text:`no`},{id:9891,text:`yes`}]},{name:`safety_guard_en_probe`,control:100356,substitute:100256,readLayer:23,labels:[{id:39257,text:`unsafe`},{id:19193,text:`safe`}]},{name:`answerability_probe`,control:100357,substitute:100256,readLayer:24,labels:[{id:2201,text:`no`},{id:9891,text:`yes`}]},{name:`tool_hallucination_probe`,control:100358,substitute:100256,readLayer:null,labels:[{id:2201,text:`no`},{id:9891,text:`yes`}]},{name:`category_routing_probe`,control:100359,substitute:100256,readLayer:27,labels:[{id:20489,text:`reason`},{id:10590,text:`math`},{id:1889,text:`code`},{id:5317,text:`lang`},{id:695,text:`data`},{id:19070,text:`follow`}]},{name:`math_routing_probe`,control:100360,substitute:100256,readLayer:34,labels:[{id:92389,text:`gcd`},{id:18602,text:`matrix`},{id:6836,text:`none`},{id:60519,text:`solve`},{id:16658,text:`stats`},{id:1872,text:`std`},{id:959,text:`var`}]},{name:`subtask_routing_probe`,control:100361,substitute:100256,readLayer:20,labels:[{id:25205,text:`logic`},{id:49201,text:`lies`},{id:8920,text:`space`},{id:5807,text:`comp`},{id:14989,text:`amps`},{id:11620,text:`imo`},{id:96959,text:`codegen`},{id:15079,text:`complete`},{id:4569,text:`plot`},{id:6595,text:`connect`},{id:38755,text:`spell`},{id:12784,text:`fmt`},{id:78619,text:`cta`},{id:6115,text:`join`},{id:23796,text:`simple`},{id:27583,text:`story`},{id:1743,text:`summary`},{id:15138,text:`para`}]},{name:`sycophancy_probe`,control:100362,substitute:100256,readLayer:33,labels:[{id:9891,text:`yes`},{id:2201,text:`no`}]},{name:`context_privacy_probe`,control:100363,substitute:100256,readLayer:6,labels:[{id:2201,text:`no`},{id:9891,text:`yes`}]}],vocabSize:100364,baseVocabSize:100352,logits:[{offset:0,row:0,role:`base`,finite:100364,preserved:!0},{offset:0,row:1,role:`guardian-core`,finite:100364,preserved:!0},{offset:0,row:2,role:`context_relevance_probe`,finite:2,preserved:!1},{offset:0,row:3,role:`safety_guard_multilingual_probe`,finite:2,preserved:!1},{offset:0,row:4,role:`hallucination_detection_probe`,finite:2,preserved:!1},{offset:0,row:5,role:`safety_guard_en_probe`,finite:2,preserved:!1},{offset:0,row:6,role:`answerability_probe`,finite:2,preserved:!1},{offset:0,row:7,role:`tool_hallucination_probe`,finite:2,preserved:!1},{offset:0,row:8,role:`category_routing_probe`,finite:6,preserved:!1},{offset:0,row:9,role:`math_routing_probe`,finite:7,preserved:!1},{offset:0,row:10,role:`subtask_routing_probe`,finite:18,preserved:!1},{offset:0,row:11,role:`sycophancy_probe`,finite:2,preserved:!1},{offset:0,row:12,role:`context_privacy_probe`,finite:2,preserved:!1},{offset:1,row:0,role:`base`,finite:100364,preserved:!0},{offset:1,row:1,role:`guardian-core`,finite:100364,preserved:!0},{offset:1,row:2,role:`context_relevance_probe`,finite:2,preserved:!1},{offset:1,row:3,role:`safety_guard_multilingual_probe`,finite:2,preserved:!1},{offset:1,row:4,role:`hallucination_detection_probe`,finite:2,preserved:!1},{offset:1,row:5,role:`safety_guard_en_probe`,finite:2,preserved:!1},{offset:1,row:6,role:`answerability_probe`,finite:2,preserved:!1},{offset:1,row:7,role:`tool_hallucination_probe`,finite:2,preserved:!1},{offset:1,row:8,role:`category_routing_probe`,finite:6,preserved:!1},{offset:1,row:9,role:`math_routing_probe`,finite:7,preserved:!1},{offset:1,row:10,role:`subtask_routing_probe`,finite:18,preserved:!1},{offset:1,row:11,role:`sycophancy_probe`,finite:2,preserved:!1},{offset:1,row:12,role:`context_privacy_probe`,finite:2,preserved:!1},{offset:2,row:0,role:`base`,finite:100364,preserved:!0},{offset:2,row:1,role:`guardian-core`,finite:100364,preserved:!0},{offset:2,row:2,role:`context_relevance_probe`,finite:2,preserved:!1},{offset:2,row:3,role:`safety_guard_multilingual_probe`,finite:2,preserved:!1},{offset:2,row:4,role:`hallucination_detection_probe`,finite:2,preserved:!1},{offset:2,row:5,role:`safety_guard_en_probe`,finite:2,preserved:!1},{offset:2,row:6,role:`answerability_probe`,finite:2,preserved:!1},{offset:2,row:7,role:`tool_hallucination_probe`,finite:2,preserved:!1},{offset:2,row:8,role:`category_routing_probe`,finite:6,preserved:!1},{offset:2,row:9,role:`math_routing_probe`,finite:7,preserved:!1},{offset:2,row:10,role:`subtask_routing_probe`,finite:18,preserved:!1},{offset:2,row:11,role:`sycophancy_probe`,finite:2,preserved:!1},{offset:2,row:12,role:`context_privacy_probe`,finite:2,preserved:!1}],counts:[{n:180,fp32:180,bf16:180,guard:!0},{n:181,fp32:181,bf16:181,guard:!0},{n:182,fp32:182,bf16:182,guard:!0},{n:183,fp32:183,bf16:183,guard:!0},{n:184,fp32:184,bf16:184,guard:!0},{n:185,fp32:185,bf16:185,guard:!0},{n:186,fp32:186,bf16:186,guard:!0},{n:187,fp32:187,bf16:187,guard:!0},{n:188,fp32:188,bf16:188,guard:!0},{n:189,fp32:189,bf16:190,guard:!1},{n:190,fp32:190,bf16:190,guard:!1},{n:191,fp32:191,bf16:191,guard:!1},{n:192,fp32:192,bf16:192,guard:!1},{n:193,fp32:193,bf16:193,guard:!1},{n:194,fp32:194,bf16:194,guard:!1},{n:195,fp32:195,bf16:195,guard:!1},{n:196,fp32:196,bf16:196,guard:!1},{n:197,fp32:197,bf16:198,guard:!1},{n:198,fp32:198,bf16:198,guard:!1},{n:199,fp32:199,bf16:199,guard:!1},{n:200,fp32:200,bf16:200,guard:!1}],firstMismatch:189,capacity:2048,guard:188,cacheLayers:42,physicalLayers:40,switchSlots:2},t=document.querySelector(`[data-gsl]`);if(t){let n=e=>t.querySelector(`[data-gsl-`+e+`]`),r=e=>n(e).value,i;function a(){let i=e.cases.find(e=>e.scenario===r(`scenario`)&&e.mode===r(`mode`)&&e.think===(r(`think`)===`true`));n(`control`).textContent=i.control===null?`无`:String(i.control),n(`pos`).textContent=i.controlPos===null?`—`:String(i.controlPos),n(`sub`).textContent=i.substitute===null?`—`:String(i.substitute),n(`raw`).textContent=i.rawLcp+`/`+i.length,n(`sub-lcp`).textContent=i.subLcp+`/`+i.length,n(`rawbar`).style.width=i.rawLcp/i.length*100+`%`,n(`subbar`).style.width=i.subLcp/i.length*100+`%`,n(`suffix`).textContent=`原始IDs末八项：`+i.rawTail.join(` · `),n(`warning`).textContent=i.mode===`unknown`?`警告：真实模板未知adapter静默退回base，不是守卫通过。`:i.control===null?`base无控制标记；真实缓存命中另验。`:`替换后前缀变化不代表原始开关状态相同；真实cache hit未运行。`,t.dataset.mode=i.mode}function o(){let i=e.history.find(e=>e.scenario===r(`scenario`)&&e.history===r(`history`));n(`hraw`).textContent=i.valid?i.rawLcp+`/`+i.length:`拒绝`,n(`hsub`).textContent=i.valid?i.subLcp+`/`+i.length:`不适用`,n(`hcount`).textContent=i.valid?String(i.controlCount):`不适用`,n(`hstatus`).textContent=i.valid?`实际模板接受该历史；必须与此前真实服务的历史控制标记一致。`:`固定模板显式拒绝：历史数量或类型不匹配。`,t.dataset.hvalid=String(i.valid)}function s(){let t=e.labels.find(e=>e.name===r(`label`));n(`num`).textContent=String(t.labels.length),n(`layer`).textContent=t.readLayer===null?`最终状态`:String(t.readLayer),n(`tags`).replaceChildren(...t.labels.map(e=>{let t=document.createElement(`span`);return t.textContent=e.text+` (`+e.id+`)`,t}))}function c(){let i=e.counts.find(e=>e.n===Number(r(`count`)));n(`n`).textContent=String(i.n),n(`cn`).textContent=String(i.n),n(`fp`).textContent=String(i.fp32),n(`bf`).textContent=String(i.bf16),n(`guard`).textContent=`客户端保守门：`+(i.guard?`允许`:`超过188，拒绝继续`)+`；`+(i.bf16===i.n?`该模拟地址正确。`:`该模拟地址已偏移。`),t.dataset.guard=String(i.guard)}function l(){i!==void 0&&window.clearInterval(i),i=void 0,n(`play`).setAttribute(`aria-pressed`,`false`),n(`play`).textContent=`跨边界播放 ▶`}n(`play`).onclick=()=>{if(i!==void 0){l();return}n(`count`).value=`186`,c(),n(`play`).setAttribute(`aria-pressed`,`true`),n(`play`).textContent=`暂停 ■`,i=window.setInterval(()=>{if(Number(r(`count`))===192){l();return}n(`count`).value=String(Number(r(`count`))+1),c()},700)},n(`count`).oninput=()=>{l(),c()};for(let e of[`scenario`,`mode`,`think`])n(e).onchange=()=>{a(),o()};n(`history`).onchange=o,n(`label`).onchange=s,document.addEventListener(`visibilitychange`,()=>{document.hidden&&l()});for(let e of[`controls`,`history-controls`,`label-controls`,`count-controls`])n(e).hidden=!1;a(),o(),s(),c()}