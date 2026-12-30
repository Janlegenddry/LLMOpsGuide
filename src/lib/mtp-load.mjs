import fixture from './mtp-load-fixture.json' with {type:'json'};
export const cases=fixture.cases;
export const labels={'cold-target':'冷加载：只有target权重','full':'完整MTP权重','missing-fc':'缺失fc.weight','missing-q':'缺失融合QKV的q shard','unmatched':'未匹配key（跳过）','hot-target':'有效MTP后仅更新target','partial-mtp':'显式partial更新','dirty-reload':'写入后异常再target-only','shard-then-target':'单shard全量重载再target-only','mark-target':'其他完整加载路径标记后仅更新target','moe-full':'完整2专家MoE','moe-missing':'遗漏第2个专家'};
export const outcome=s=>s.error?'拒绝/异常':s.ready===true?'MTP已标记有效':s.ready===false?'MTP无效':'未执行完整性标记';
