import fixture from './priority-prefill-fixture.json' with {type:'json'};
export const examples=fixture.examples,slots=fixture.slotcases,alignment=fixture.mambaZero;
export const examplesMeta={
 'urgent-wait':['高优请求等待','两条低优128 + 高优128','预算128先被低优A使用；低优B跳过，高优不受cap。'],
 'urgent-prefill':['高优已在Prefill','高优128 + 两条低优128','高优prefill不消耗低优cap，低优合计128。'],
 'no-urgent':['仅低优等待','两条低优128','没有高优正在prefill或等待，cap本步不启用。'],
 'urgent-decode-only':['高优只在Decode','两条低优128','_urgent_demand只看高优prefill或等待队首；高优只有decode不触发。'],
 'fcfs':['FCFS策略','两条低优128','非priority策略两项knob均归零。'],
 'no-cap':['cap=0','两条低优128','默认0禁用限额，即使高优等待。'],
 'decode-uncapped':['低优Decode不受限','低优prefill128 + 低优decode1 + 高优128','限额归零也不约束低优decode。'],
 'actual-debit':['实际批准仅64','低优A建议128，实际64；低优B128','只在真实调度成功时扣实际64，B可取剩余64。'],
 'waiting-boundary':['waiting最后token边界','effective=999/1000的1 token + 两条低优128','waiting条件为 effective < num_tokens−1；刚好最后token不受cap，后续两条仍共享128。'],
 'no-commit':['未真正提交','低优A建议128但未提交；低优B128','不把未成功分配的候选消耗记入本步低优预算。']
};
export const slotMeta=['priority / 低优 / 3已占 / 预留1','priority / 高优 / 3已占 / 预留1','priority / 低优 / 2已占 / 预留1','priority / loads_only / 低优 / 3已占','priority / 预留0 / 低优 / 3已占','FCFS / 配置预留1但不生效'];
