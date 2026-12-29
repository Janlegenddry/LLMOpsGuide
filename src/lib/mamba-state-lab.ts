// Entirely invented arithmetic, NOT an actual Mamba/SSM or convolution kernel.
// Each toy token x_i=i; history stores previous two tokens, recurrence doubles.
export const tokens=[1,2,3,4,5,6,7] as const;
export const prefix=4,live=6;
export type State={s:number;history:[number,number];consumed:number[]};
export type Inputs={scope:'local'|'shared';candidate:'aligned'|'live';checkpoint:boolean;identity:boolean;isolated:boolean};
export const defaults:Inputs={scope:'local',candidate:'live',checkpoint:true,identity:true,isolated:true};
export const phases=['初始 / 恢复','位置 1','位置 2','位置 3','位置 4（对齐点）','位置 5','位置 6','位置 7（结果）'] as const;
const initial=():State=>({s:0,history:[0,0],consumed:[]});
export function step(prev:State,i:number){
 if(!tokens.includes(i as typeof tokens[number]))throw Error('invalid toy token position');
 const conv=prev.history[0]+prev.history[1]+i,s=2*prev.s+conv;
 return {input:i,before:prev,conv,duplicate:prev.consumed.includes(i),after:{s,history:[prev.history[1],i] as [number,number],consumed:[...prev.consumed,i]}};
}
function fromZero(end:number){let state=initial();for(let i=1;i<=end;i++)state=step(state,i).after;return state;}
export const checkpoint=fromZero(prefix),liveState=fromZero(live),gold=fromZero(7);
export type Strategy='full'|'aligned'|'wrong';
export function simulateState(strategy:Strategy,frame=7){
 if(!['full','aligned','wrong'].includes(strategy)||!Number.isInteger(frame)||frame<0||frame>7)throw Error('invalid toy frame or policy');
 let state=strategy==='full'?initial():strategy==='aligned'?checkpoint:liveState;
 const start=strategy==='full'?1:prefix+1,rows=strategy==='full'?[]:tokens.slice(0,prefix).map(Number),trace:ReturnType<typeof step>[]=[];
 for(let i=start;i<=frame;i++){const t=step(state,i);trace.push(t);state=t.after;rows.push(i)}
 return {strategy,start,state,rows,trace,last:trace.at(-1),count:trace.length,restored:strategy==='full'?0:prefix,stateSource:strategy==='full'?0:strategy==='aligned'?prefix:live,duplicates:trace.filter(t=>t.duplicate).map(t=>t.input),complete:frame===7,correct:frame===7&&state.s===gold.s&&state.history.every((v,i)=>v===gold.history[i])&&state.consumed.length===7&&state.consumed.every((v,i)=>v===tokens[i])};
}
export function decideReuse(x:Inputs){
 if(!['local','shared'].includes(x.scope)||!['aligned','live'].includes(x.candidate)||typeof x.checkpoint!=='boolean'||typeof x.identity!=='boolean'||typeof x.isolated!=='boolean')throw Error('invalid reuse inputs');
 const candidatePos=x.candidate==='aligned'?prefix:live;
 const reasons:string[]=[];
 if(candidatePos!==prefix)reasons.push('状态消费位置 '+candidatePos+' ≠ 目标前缀 '+prefix);
 if(x.candidate==='aligned'&&!x.checkpoint)reasons.push('对齐 checkpoint 不可用');
 if(!x.identity)reasons.push(x.scope==='local'?'会话、前缀与状态身份未证实':'跨请求 token 前缀及兼容状态身份未证实');
 if(!x.isolated)reasons.push('源 checkpoint 保持不变 / 独立可变目标槽未证实');
 const allowed=reasons.length===0,selected=allowed?'aligned':'full';
 return {candidatePos,reasons,allowed,selected:selected as Strategy,result:simulateState(selected as Strategy,7),slots:1+Number(x.checkpoint)};
}
// Presentation only below.
const titles={full:'完整重算',aligned:'位置 4 checkpoint',wrong:'错误复用位置 6 live state'} as const;
const chip=(n:number,kind:string,detail:string)=>`<span class="ms-chip ${kind}" title="${detail}"><b>${n}</b><small>${detail}</small></span>`;
export function renderStateLab(x:Inputs,frame:number){
 const gate=decideReuse(x);
 const board=(strategy:Strategy)=>{
  const m=simulateState(strategy,frame),last=m.last;
  const timeline=tokens.map(i=>{const t=m.trace.find(t=>t.input===i),restored=strategy!=='full'&&i<=prefix;return restored?chip(i,'restored','KV 行在'):t?chip(i,t.duplicate?'duplicate':'seen',t.duplicate?'重复消费':'新消费'):chip(i,'future','待消费')}).join('');
  const rows=tokens.map(i=>chip(i,m.rows.includes(i)?'row-present':'future',m.rows.includes(i)?'行索引在':'待写')).join('');
  const history=m.state.history.map((v,i)=>`<span><small>prev ${2-i}</small><b>${v}</b></span>`).join('');
  return `<article class="ms-board ${strategy==='wrong'?'negative':''}" data-strategy="${strategy}"><header><div><small>${strategy==='full'?'基线 · 不复用状态':strategy==='aligned'?'对照 · 必须同时保存两种状态':'负控 · 假设错误地接纳'}</small><h3>${titles[strategy]}</h3></div><span class="ms-tag">${strategy==='full'?'从 0':strategy==='aligned'?'从 4':'从 6 错位'}</span></header><div class="ms-strip">${timeline}</div><div class="ms-label">Attention KV 行索引（示意，行在 ≠ 内容正确）</div><div class="ms-strip">${rows}</div><div class="ms-state"><div><small>递归状态 s</small><b data-state-value>${m.state.s}</b></div><div><small>卷积历史（旧→新）</small><div class="ms-history">${history}</div></div></div><p class="ms-pos">源状态在位置 ${m.stateSource}；${strategy!=='full'&&frame<prefix?'前四帧展示上一轮快照，恢复轨迹从4后开始；非同步时间线。':''}累计消费次数 ${m.state.consumed.length}；本轮输入 ${m.trace.map(t=>t.input).join(' / ')||'—'}。${strategy==='aligned'&&!x.checkpoint?'（此板是有额外 checkpoint 的反事实。）':''}</p>
  <div class="ms-calc">${last?`<small>当前 token ${last.input}${last.duplicate?' · 重复消费！':''}</small><b>c = ${last.before.history[0]} + ${last.before.history[1]} + ${last.input} = ${last.conv}</b><b>s = 2 × ${last.before.s} + ${last.conv} = ${last.after.s}</b><span>history [${last.before.history.join(', ')}] → [${last.after.history.join(', ')}]</span>`:`<small>${strategy==='full'?'初始状态':'恢复候选状态'}</small><b>s = ${m.state.s}</b><span>${strategy==='wrong'?'KV 仅到位置4，state 已消费位置5、6。':'等待下一输入位置。'}</span>`}</div>
  <div class="ms-bill"><span>本轮处理 <b>${m.count} token</b></span><span>重复消费 <b data-duplicates>${m.duplicates.join(', ')||'无'}</b></span><span>结果 <b data-correct>${m.complete?(m.correct?'与完整重算一致':'不一致'):'待完成'}</b></span></div></article>`;
 };
 const guardState=simulateState(gate.selected,frame);
 return `<div class="ms-guard ${gate.allowed?'allow':'reject'}" data-verdict="${gate.allowed?'allow':'reject'}"><div><small>${x.scope==='local'?'Session-local · 不等于共享 Radix':'跨请求 / 共享 Radix 候选 · 不代表默认开启'}</small><b>${gate.allowed?'接纳位置4 checkpoint':'拒绝候选，教学回退完整重算'}</b><p>${gate.allowed?'候选对齐；两种状态、兼容身份、稳定源与独立可变目标槽均已证实（输入假设）。':gate.reasons.join('；')+'。'}</p></div><div><span>候选状态位置 / 前缀 <b>${gate.candidatePos} / ${prefix}</b></span><span>当前安全路径 s <b data-guard-state>${guardState.state.s}</b></span><span>最终 / 处理 token <b>${frame===7?gate.result.state.s+' / '+gate.result.count:'待完成'}</b></span></div></div>
 <div class="ms-compare">${(['full','aligned','wrong'] as const).map(board).join('')}</div>
 <div class="ms-slots"><div><b>教学状态槽账</b><p>上一轮的 live recurrent + conv 状态组；额外一个对齐 checkpoint（若可用）。此处只列恢复前槽账，不随模拟新状态变化。不是实际引擎 slot 数或字节量。</p></div><div class="ms-slot"><b>上一轮 live @6</b><span>s = 203 · history [5,6]</span></div><div class="ms-slot ${x.checkpoint?'available':'absent'}"><b>Checkpoint @4</b><span>${x.checkpoint?'s = 41 · history [3,4]':'未保留 / 不可用'}</span></div><div class="ms-slot-total"><small>恢复前教学状态组</small><b data-slots>${gate.slots}</b></div></div>`;
}
