// Abstract per-rank predicates reconstructed from fixed source. No real collectives.
function evaluate(policy,rank){const {paused,shutdown,pending,busy}=rank;return {launch:policy==='old'?(!paused&&(!shutdown||pending)):(shutdown?pending:!paused),exit:shutdown&&!busy&&(policy==='old'||!pending)}}
export function shutdownCase({pause0=true,pause1=true,targets='local',sync=true,busy0=false,busy1=false,policy='candidate'}={}){
 const r=[{paused:pause0,shutdown:true,pending:sync,busy:busy0},{paused:pause1,shutdown:targets==='all',pending:sync&&targets==='all',busy:busy1}],initial=r.map(x=>evaluate(policy==='old'?'old':'candidate',x));
 const wantsVote=sync&&r.some(x=>x.pending);
 // A coordinated control round is hypothetical, not a candidate implementation.
 const launches=initial.map((x,i)=>policy==='coordinated'&&wantsVote?true:x.launch);
 const vote=wantsVote&&launches.every(Boolean),rank=r.map((x,i)=>({...x,mayLaunch:initial[i].launch,participates:launches[i],initialExit:initial[i].exit,seenShutdown:x.shutdown||vote,pendingAfter:x.pending&&!vote}));
 const barrier=rank.map(x=>x.seenShutdown&&!x.busy&&(policy==='old'||!x.pendingAfter));
 const unmatched=wantsVote&&launches.some(Boolean)&&!launches.every(Boolean);
 let verdict='drain';
 if(unmatched)verdict='gather-unmatched';else if(barrier.every(Boolean))verdict='all-fence';else if(barrier.some(Boolean))verdict='fence-unmatched';else if(wantsVote&&!vote)verdict='vote-not-sent';
 return{rank,vote,wantsVote,unmatched,barrier,verdict};
}
export const verdictText={'drain':'继续排空 / 待协同','gather-unmatched':'投票 gather 参与者不齐','all-fence':'两侧均具备 fence 条件','fence-unmatched':'最终 fence 参与者不齐','vote-not-sent':'退场投票未传播'};
