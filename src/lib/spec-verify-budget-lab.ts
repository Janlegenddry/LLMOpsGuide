// Deterministic two-DP-rank teaching model. One request/rank, four draft
// proposals each; not a sampler, performance model, or deployment default.
export type Strategy='full'|'trim-b'|'trim-both';
export const strategies:{id:Strategy;title:string;k:[number,number]}[]=[
 {id:'full',title:'全验证 A4 / B4',k:[4,4]},
 {id:'trim-b',title:'只剪 B：A4 / B2',k:[4,2]},
 {id:'trim-both',title:'双侧剪枝 A2 / B2',k:[2,2]},
];
export const phases=['Draft 产生四候选','裁剪验证预算','本地 Graph tier','同步全局 tier','Target 验证','有效 token 提交'] as const;
export const cost={draft:8,verifyByTier:{4:12,8:20},commit:2} as const;
export function roundTier(logical:number):4|8{if(logical<=0||logical>8||!Number.isInteger(logical))throw Error('logical rows outside synthetic captured tiers');return logical<=4?4:8;}
function rank(k:number,potential:number){
 if(!Number.isInteger(potential)||potential<0||potential>4)throw Error('potential accepted prefix outside fixture');
 const accepted=Math.min(k,potential),logical=k+1,tier=roundTier(logical),extra=accepted===k?'bonus':'correction';
 return {k,potential,accepted,logical,tier,extra,outputs:accepted+1};
}
export function simulateSpecBudget(strategy:Strategy,acceptedA=3,acceptedB=1){
 const s=strategies.find(s=>s.id===strategy);if(!s)throw Error('unknown strategy');
 const a=rank(s.k[0],acceptedA),b=rank(s.k[1],acceptedB),globalTier=Math.max(a.tier,b.tier) as 4|8;
 const ranks=[a,b].map((r,i)=>({...r,name:i===0?'A':'B',executed:globalTier,padded:globalTier-r.logical}));
 const logical=a.logical+b.logical,executed=2*globalTier,accepted=a.accepted+b.accepted,outputs=a.outputs+b.outputs,draft=cost.draft,verify=cost.verifyByTier[globalTier],commit=cost.commit,total=draft+verify+commit;
 return {s,ranks,logical,executed,padded:executed-logical,globalTier,accepted,outputs,draftCount:8,draft,verify,commit,total,throughput:outputs*1000/total,verifiedCandidates:a.k+b.k};
}
// Presentation only below.
const esc=(x:unknown)=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=(v:number)=>Number(v.toFixed(1)).toString();
export function renderSpecBoard(strategy:Strategy,a:number,b:number,frame:number){
 if(!Number.isInteger(frame)||frame<0||frame>=phases.length)throw Error('invalid teaching phase');
 const x=simulateSpecBudget(strategy,a,b);
 const rank=(r:typeof x.ranks[number])=>{
  const candidates=Array.from({length:4},(_,i)=>{
   const n=i+1,kind=frame<1?'draft':n>r.k?'trimmed':frame<4?'candidate':n<=r.accepted?'accepted':n===r.accepted+1?'rejected':'discarded';
   const label={draft:'草稿',trimmed:'未验证',candidate:'待验',accepted:'通过',rejected:'拒绝',discarded:'后缀丢弃'}[kind];
   return `<span class="sv-token ${kind}"><b>d${n}</b><small>${label}</small></span>`
  }).join('');
  const rows=Array.from({length:x.globalTier},(_,i)=>`<span class="sv-row ${i===0?'anchor':i<=r.k?'logical':'padding'} ${frame<3?'future':''}" title="${i===0?'anchor':i<=r.k?'d'+i:'padding'}">${i===0?'a':i<=r.k?'d'+i:'·'}</span>`).join('');
  const output=Array.from({length:r.accepted},(_,i)=>`<span class="sv-token accepted"><b>d${i+1}</b><small>提交</small></span>`).join('')+`<span class="sv-token ${r.extra==='bonus'?'bonus':'correction'}"><b>${r.extra==='bonus'?'+b':'+x'}</b><small>${r.extra==='bonus'?'额外':'纠正'}</small></span>`;
  return `<section class="sv-rank" data-rank="${r.name}"><header><b>DP rank ${r.name}</b><span>潜在连续接受 ${r.potential}/4</span></header>
  <div class="sv-lane"><small>Draft · 4 个原候选</small><div class="sv-token-strip">${candidates}</div></div>
  <div class="sv-slot-bill"><span>预算 k=<b>${frame>=1?r.k:'…'}</b></span><span>逻辑槽=1+k <b>${frame>=2?r.logical:'…'}</b></span><span>本地 tier <b>${frame>=2?r.tier:'…'}</b></span></div>
  <div class="sv-lane"><small>执行图槽 · 全局 ${frame>=3?r.executed:'待同步'} / rank</small><div class="sv-row-strip">${rows}</div><span class="sv-padding">anchor 1 · 候选 ${r.k} · padding ${frame>=3?r.padded:'…'}</span></div>
  <div class="sv-lane"><small>实际提交 · ${frame>=5?r.outputs:'待验证'} token</small><div class="sv-token-strip sv-output">${frame>=5?output:'<span class="sv-placeholder">等待目标验证与提交</span>'}</div></div>
  </section>`
 };
 const currentElapsed=frame<4?x.draft:frame===4?x.draft+x.verify:x.total;
 return `<header class="sv-board-head"><div><small>同一草稿输入 · 不同验证预算</small><h3>${x.s.title}</h3></div><span class="sv-tier">tier ${frame>=3?x.globalTier:'?'}</span></header>
 <div class="sv-phases">${phases.map((p,i)=>`<span class="${i===frame?'active':i<frame?'done':'future'}">${i+1} ${esc(p)}</span>`).join('')}</div>
 <div class="sv-gateway"><div><small>DP 协议共享最大 tier</small><strong>${frame>=3?'max('+x.ranks.map(r=>r.tier).join(', ')+') = '+x.globalTier:'待同步'}</strong></div><div><small>两 rank 实际总图行</small><strong>${frame>=3?x.executed+' 行':'…'}</strong><span>逻辑 ${x.logical} 行 · padding ${x.padded} 行（最终）</span></div></div>
 <div class="sv-ranks">${x.ranks.map(rank).join('')}</div>
 <div class="sv-cost"><h4>同一合成时钟 · 0–30 ms</h4><div class="sv-axis"><span>0</span><span>10</span><span>20</span><span>30</span></div><div class="sv-cost-track"><i class="draft ${frame>=0?'seen':''}" style="width:${x.draft/30*100}%" title="固定 draft ${x.draft} ms"></i><i class="verify ${frame>=4?'seen':'unseen'}" style="width:${x.verify/30*100}%" title="target verify ${x.verify} ms"></i><i class="commit ${frame>=5?'seen':'unseen'}" style="width:${x.commit/30*100}%" title="commit ${x.commit} ms"></i></div><div class="sv-cost-label"><span>Draft ${x.draft}</span><span>Verify ${x.verify}</span><span>Commit ${x.commit} ms</span></div><p>截至本阶段 ${currentElapsed} ms · 完整轮次 ${x.total} ms</p></div>
 <div class="sv-metrics"><div><small>两 rank 提交 / 轮</small><strong>${x.outputs}</strong><span>通过 ${x.accepted} + 2 次额外/纠正</span></div><div><small>接受 / 已验候选</small><strong>${number(x.accepted/x.verifiedCandidates*100)}%</strong><span>草稿利用 ${number(x.accepted/x.draftCount*100)}%</span></div><div><small>合计有效 tok/s</small><strong>${number(x.throughput)}</strong><span>${x.outputs} ÷ ${x.total}ms · 非实测</span></div></div>`
}
