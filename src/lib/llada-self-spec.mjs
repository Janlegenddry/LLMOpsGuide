// Teaching fixture: probabilities are synthetic, not model logits.
export function round({mode='sampled',width=8,reject=3,identity=true,topK=20,seed=false,unsupported=false,bonus=true}={}){
 if(!['sampled','greedy','batched'].includes(mode)||![4,8,16].includes(width)||!Number.isInteger(reject)||reject<0)throw new RangeError('invalid round');
 const gate=unsupported?'unsupported request feature':!identity?'checkpoint identity mismatch':mode==='greedy'&&topK!==1?'greedy path requires top_k=1':mode==='sampled'&&topK!==20?'single-request correction requires top_k=20':mode==='batched'&&(topK<2||topK>32)?'batched correction requires 2–32':seed&&mode!=='sampled'?'seed requires sampled B16 BS1':'pass';
 const passed=gate==='pass';
 const drafts=width===4&&!bonus?4:width-1;
 const accepted=passed?Math.min(reject?reject-1:drafts,drafts):0;
 const failed=passed&&reject>0&&reject<=drafts;
 const pending=passed&&(failed?'residual':!bonus&&width===4?'accepted-last-pending':'AR bonus');
 const committed=passed?(failed?accepted+1:accepted+(bonus||width!==4?1:0)):0;
 return {gate,passed,drafts,accepted:!bonus&&width===4&&!failed&&passed?accepted-1:accepted,failed,pending,committed,discarded:passed&&failed?drafts-accepted-1:0,head:passed&&mode!=='greedy'};
}
