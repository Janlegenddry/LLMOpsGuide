// Local trace model from pinned same-node probe functions; no actual collectives.
export const ppFailures=['none','rank0','rank1','both','post0'];
export function ppOrder(mode,failure){
 if(!['base','candidate'].includes(mode)||!ppFailures.includes(failure))throw new TypeError('invalid example');
 const bad=failure==='rank0'?[0]:failure==='rank1'?[1]:failure==='both'?[0,1]:[],rows=[0,1].map(rank=>{
  const local=bad.includes(rank),calls=mode==='base'&&local?['vote-object']:['gather-int32','vote-object'];
  return {rank,local,calls,physical:local?(mode==='candidate'?'-1':'error'):String(rank),query:mode==='candidate'&&bad.length?'skipped':local?'skipped':failure==='post0'&&rank===0?'error':'ok'};
 });
 const mismatch=rows[0].calls.join()!==rows[1].calls.join(),refusal=bad.length>0||failure==='post0';
 return {rows,mismatch,refusal,verdict:mismatch?'mismatch':refusal?'consistent-refusal':'agreement',actualFallback:false};
}
