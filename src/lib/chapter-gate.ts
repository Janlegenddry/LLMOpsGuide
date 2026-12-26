export type GateKind='omni-end'|'sglang-omni-end'|'pd-commit';
export type GateCase='a-first'|'b-first'|'missing-b'|'only-a'|'failed-b';
export function gateState(which:GateCase,position:number){
 const first=position>=.32,second=position>=.68;
 const a=which==='b-first'?second:first;
 const b=which==='b-first'?first:which==='missing-b'||which==='only-a'||which==='failed-b'?false:second;
 const failed=which==='failed-b'&&second,needsB=which!=='only-a';
 return {a,b,failed,needsB,ready:!failed&&a&&(!needsB||b)};
}
export const gateContent={
 'omni-end':{title:'最终音频先到，为什么不能直接结束请求？',a:'最终音频 / final output',b:'上游阶段终态 / usage',aDetail:'保存为 pending_final_output',bDetail:'汇聚 stop reason、usage 与所需完成集合',ready:'所需结束集合齐备，允许发送 terminal',wait:'尚缺期望完成信息，暂存结果',cases:['a-first','b-first','missing-b']},
 'sglang-omni-end':{title:'一个 Stage 完成，为什么总请求仍可能在运行？',a:'文本终点 CompleteMessage',b:'音频终点 CompleteMessage',aDetail:'Coordinator 缓存活动文本终点结果',bDetail:'保存当前请求期望的音频终点',ready:'所需终点全部到齐，可以完成总请求',wait:'至少一个活动期望终点未完成',cases:['a-first','b-first','missing-b','only-a','failed-b']},
 'pd-commit':{title:'Prefill 算完了，Decode 为什么还不能直接接续？',a:'源端有效计算结果',b:'Decode 目标页接收提交',aDetail:'源计算可已完成，但可能仍等待握手',bDetail:'目标预分配和传输提交通过才返回 waiting',ready:'本图两项完成，进入 D 接续链路；不等于用户应答完成',wait:'尚缺源计算或目标提交，不能当作可接续',cases:['a-first','missing-b']}
} as const;
