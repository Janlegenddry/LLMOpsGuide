// Independent dense GQA teaching fixture; no benchmark or device topology claim.
export const constants={layers:80,hidden:8192,kvHeads:8,headDim:128,bytes:2,weightGiB:256} as const;
export type Plan={id:string;tp:4|8|16;pp:1|2;cards:8|16};
export const plans:Plan[]=[{id:'8-tp8',cards:8,tp:8,pp:1},{id:'8-tp4pp2',cards:8,tp:4,pp:2},{id:'16-tp16',cards:16,tp:16,pp:1},{id:'16-tp8pp2',cards:16,tp:8,pp:2}];
const KiB=1024,MiB=1024*KiB,GiB=1024*MiB;
export function heads(tp:number,rank:number){
 const h=constants.kvHeads;
 if(![4,8,16].includes(tp)||!Number.isInteger(rank)||rank<0||rank>=tp)throw Error('invalid TP rank');
 const local=Math.max(1,h/tp),start=Math.floor(rank/Math.max(1,tp/h))*local;
 return Array.from({length:local},(_,i)=>start+i);
}
export function planMetrics(plan:Plan,context:number,chunk:number){
 const {tp,pp,cards}=plan,layers=constants.layers/pp,local=heads(tp,0).length;
 const kvBytes=2*constants.bytes*constants.headDim*local*layers;
 const activation=chunk*constants.hidden*constants.bytes;
 return {layers,local,copies:tp*local/constants.kvHeads,weightGiB:constants.weightGiB/cards,kvKiB:kvBytes/KiB,kvMiB:kvBytes*context/MiB,actMiB:activation/MiB,ringMiB:2*(tp-1)*activation/tp/MiB,collectives:2*layers,ppMiB:pp>1?activation/MiB:0,kvBytes,activation};
}
export function schedule(durations:number[],micro:number){
 if(!Number.isInteger(micro)||micro<1||micro>8||durations.some(t=>!Number.isInteger(t)||t<1))throw Error('invalid schedule');
 const jobs=durations.map(()=>Array<{start:number;end:number;mb:number}>());
 durations.forEach((duration,i)=>{for(let m=0;m<micro;m++){
  const start=Math.max(i?jobs[i-1][m].end:0,m?jobs[i][m-1].end:0);
  jobs[i].push({start,end:start+duration,mb:m+1});
 }});
 const total=jobs.at(-1)!.at(-1)!.end,work=durations.reduce((n,t)=>n+t,0)*micro;
 return {jobs,total,util:work/(durations.length*total),idle:durations.length*total-work};
}
export function layerPosition(plan:Plan,layer:number){
 if(!Number.isInteger(layer)||layer<1||layer>80)throw Error('invalid layer');
 const per=80/plan.pp,stage=Math.floor((layer-1)/per);
 return {stage,first:stage*per+1,last:(stage+1)*per,boundary:layer===(stage+1)*per&&stage<plan.pp-1,final:layer===80};
}
const fmt=(n:number)=>Number.isInteger(n)?String(n):n.toFixed(2);
export function renderPlan(plan:Plan,context:number,chunk:number,layer:number,step:number){
 const m=planMetrics(plan,context,chunk),pos=layerPosition(plan,layer);
 const stages=Array.from({length:plan.pp},(_,s)=>{
 const active=pos.stage===s;
 const nodes=[0,1].flatMap(node=>{
  const ranks=Array.from({length:plan.tp},(_,r)=>({r,g:s*plan.tp+r})).filter(x=>Math.floor(x.g/8)===node);
  if(!ranks.length)return [];
  return [`<div class="pl-node"><small>节点 ${node?'B':'A'} · GPU ${ranks[0].g}–${ranks.at(-1)!.g}</small><div class="pl-gpus">${ranks.map(x=>`<span class="pl-gpu ${active&&step%3!==0?'active':''}"><b>G${x.g}</b><small>r${x.r}</small><span>${heads(plan.tp,x.r).map(h=>`<i class="pl-head h${h}">H${h}</i>`).join('')}</span></span>`).join('')}</div></div>`]
 }).join('');
 return `<div class="pl-stage ${active?'selected':''}"><div class="pl-stage-title"><b>Stage ${s}</b><span>L${s*m.layers+1}–${(s+1)*m.layers}</span>${active?`<strong>当前 L${layer}</strong>`:''}</div><div class="pl-stage-nodes">${nodes}</div>${active?`<div class="pl-stage-action">${step===0?'局部计算 · 各 rank 持有不同权重分片':step===1?'Attention 输出 AllReduce · 同一 TP group':step===2?'MLP 输出 AllReduce · 同一 TP group':'本层结束 · 检查是否跨 PP stage'}</div>`:''}</div>`;
 }).join('<div class="pl-stage-arrow">↓ stage 边界 · hidden activation</div>');
 const handoff=pos.boundary?'L40→L41 · PP 逻辑激活 '+fmt(m.ppMiB)+' MiB':pos.final?'L80 · 最后 stage 输出（不再 PP 发送）':'L'+layer+'→L'+(layer+1)+' · 同 stage 下一层';
 const path=step===1||step===2?'<div class="pl-ring"><small>教学 ring 顺序：每 rank 环形邻居（非实际 NCCL 路径）</small><div>'+Array.from({length:plan.tp},(_,r)=>'<span>r'+r+'</span><i class="'+(plan.tp===16&&(r===7||r===15)?'cross':'')+'">→</i>').join('')+'<span>r0</span></div></div>':step===3&&pos.boundary?'<div class="pl-activation"><b>Stage 0</b><span>'+chunk+' × 8192 × 2B = '+fmt(m.ppMiB)+' MiB</span><b>→ Stage 1</b></div>':'';
 const location=plan.tp===16?'TP group 横跨 A/B（示例拓扑）':'TP group 节点内（示例拓扑）';
 return `<div class="pl-plan-heading"><small>${plan.cards} 张卡 · ${location}</small><h2>TP${plan.tp}${plan.pp>1?' + PP'+plan.pp:''}</h2></div><div class="pl-plan-stats"><div><small>均分权重下限 / rank</small><b>${m.weightGiB} GiB</b></div><div><small>每 token KV / rank</small><b>${m.kvKiB} KiB</b></div><div><small>${context.toLocaleString('en-US')} token KV / rank</small><b>${fmt(m.kvMiB)} MiB</b></div><div><small>KV head 复制倍数</small><b>${m.copies}×</b></div></div>
 <div class="pl-model-topology">${stages}</div>${path}<div class="pl-collective"><div><small>Attention + MLP</small><b>${m.collectives} 次 / stage</b></div><div><small>理想 ring / 每次每 rank</small><b>${fmt(m.ringMiB)} MiB 发送</b></div><div><small>PP 边界逻辑激活 / microbatch</small><b>${m.ppMiB?fmt(m.ppMiB)+' MiB':'无 PP'}</b></div></div><p class="pl-handoff">${step===3?handoff:'当前层位于 Stage '+pos.stage+'；PP 仅在 stage 边界交接。'}</p>`;
}
export function renderPipeline(micro:number,uneven:boolean,pp:1|2){
 const d=pp===1?[2]:uneven?[2,3]:[2,2],x=schedule(d,micro);
 const colors=['#cfe6f8','#e4d5f5','#ccebdc','#f6deb9','#c6dcec','#e3e7af','#f0cfc2','#c5e1e4'];
 const rows=x.jobs.map((jobs,i)=>`<div class="pl-gantt-row"><b>S${i} · ${d[i]} tick</b><div class="pl-gantt-grid" style="--ticks:${x.total}">${jobs.map(j=>`<span style="grid-column:${j.start+1}/${j.end+1};background:${colors[j.mb-1]}" title="MB${j.mb} · ${j.start}–${j.end} tick">M${j.mb}</span>`).join('')}</div></div>`).join('');
 return `<div class="pl-gantt-heading"><strong>${pp===1?'单 stage 对照':'PP2 计算排程'}</strong><span>总 ${x.total} tick · 利用率 ${(x.util*100).toFixed(1)}% · 空闲 ${x.idle} stage·tick</span></div>${rows}<div class="pl-gantt-axis"><span>0</span><span>${x.total} tick</span></div>`;
}
