// Synthetic fixed-pool demonstration, same assumptions as the offline
// fixed-method fixture. NOT a real scheduler trace, kernel, or performance model.
export type Inputs={available:number;prompt:number;chunk:number};
export type Policy='old'|'candidate';
export const defaults:Inputs={available:4032,prompt:2000,chunk:1536};
export const constants={heldA:64,futureA:2999,aPrivate:65,bDecode:64,reserve:1} as const;
export const phases=['A 已在 Decode','B 入场预算','B 首 chunk 分配','续段能否继续','A 后续申请与 retract','条件结果'] as const;
export function project(x:Inputs){
 if(!Number.isInteger(x.available)||x.available<3000||x.available>10000||!Number.isInteger(x.prompt)||x.prompt<1||x.prompt>4096||!Number.isInteger(x.chunk)||x.chunk<1||x.chunk>4096)throw Error('invalid fixed-pool example');
 const {futureA,bDecode,reserve}=constants;
 const paged=x.prompt+reserve,bFirst=(bDecode+reserve)*2,aAfterB=(futureA+reserve)-x.prompt,peak=Math.max(0,bFirst,aAfterB),projection=paged+peak,bound=paged+futureA+bDecode+2*reserve;
 const rem=x.available-futureA,chunked=x.prompt>x.chunk,baseBranch=bound<x.available?'bound':projection<x.available?'projection':'reject';
 const fallback=baseBranch==='projection'&&chunked&&x.prompt>rem,total=x.prompt+bDecode+reserve,fallbackFits=total<rem;
 return{paged,bFirst,aAfterB,peak,projection,bound,rem,chunked,baseBranch,fallback,total,fallbackFits,oldAdmit:baseBranch!=='reject',candidateAdmit:baseBranch!=='reject'&&(!fallback||fallbackFits)};
}
export function simulateParked(policy:Policy,x:Inputs,phase=5){
 if(!['old','candidate'].includes(policy)||!Number.isInteger(phase)||phase<0||phase>5)throw Error('invalid teaching frame');
 const p=project(x),admit=policy==='old'?p.oldAdmit:p.candidateAdmit,pool=constants.heldA+x.available,first=Math.min(x.prompt,x.chunk),started=phase>=2&&admit;
 // Model one possible stopped-first-chunk condition, not observed token timing.
 const parked=admit&&p.chunked&&x.prompt>p.rem,afterFirst=x.available-first,bRest=x.prompt-first,continuationBudget=p.rem-first;
 const continued=started&&phase>=3&&!parked,bHeld=started?(continued?x.prompt:first):0;
 const isolatedA=!admit||parked,advance=phase>=4&&isolatedA?Math.min(constants.futureA,x.available-bHeld):0;
 const shortage=isolatedA?Math.max(0,constants.futureA-(x.available-bHeld)):0;
 const aHeld=constants.heldA+advance,free=pool-aHeld-bHeld;
 const stageResult=phase<5?'pending':!admit?'wait':parked&&shortage>0?'oom-risk':parked?'park-no-oom':'no-park-proof';
 return{policy,p,pool,admit,first,started,bRest,parked,afterFirst,continuationBudget,continued,bHeld,isolatedA,advance,shortage,aHeld,free,stageResult};
}
// Presentation only below.
const fmt=(n:number)=>n.toLocaleString('en-US');
export function renderParked(x:Inputs,phase:number){
 const p=project(x);
 const lane=(policy:Policy)=>{
 const m=simulateParked(policy,x,phase),isCandidate=policy==='candidate',aActive=phase<5||m.stageResult!=='oom-risk',status=phase<1?'待决策':!m.admit?'B 等待 / 不占 KV':'B 准入（教学条件）';
 const verdict=m.stageResult==='oom-risk'?'教学：A 后续 KV 不足，B 不在 retract 集合':m.stageResult==='wait'?'教学：B 未占 KV，A 的预留可覆盖':m.stageResult==='park-no-oom'?'教学：B 停驻，但 A 此账仍可完成':m.stageResult==='no-park-proof'?'教学：continuation 条件未出现停驻反例':status;
 const segment=(count:number,kind:string)=>count?`<i class="${kind}" style="width:${count/m.pool*100}%" title="${fmt(count)} slots"></i>`:'';
 const firstKind=!m.started?'pending':m.parked&&phase>=3?'parked':'occupied',restKind=m.continued?'occupied':'pending';
 const qB=phase<1?'B 等待':!m.admit?'B 等待 / 未分配':phase<2?'B 已获教学入场':m.parked&&phase>=3?'B 停驻于 chunked_req':m.started&&!m.continued?(m.p.chunked?'B 首 chunk':'B 普通完整 Prefill'):'B续段假设已分配（未模拟调度）';
 const ordinary=m.started&&!m.p.chunked&&!m.continued,partial=m.started&&m.p.chunked&&!m.continued;
 const aState=phase>=4&&m.isolatedA?`A 额外取得 ${fmt(m.advance)} / ${fmt(constants.futureA)} slots`:'A 已持64 slots，正在 Decode';
 const narrative=phase===0?'两请求同一固定池，A 先到；此时 B 还未占用。':phase===1?(m.admit?'整请求预算判断接受 B；projection 假设它进入完成顺序。':'本例入场判断拒绝 B，等待不占真实 KV。'):phase===2?(m.started?'B 首 chunk 已占物理 slots；逻辑预算和实际持有是不同账。':'B 不获首 chunk，不增加物理占用。'):phase===3?(m.parked?'B 的未处理 prompt 不能由该简化 remaining_total 覆盖；假设停驻并锁住首 chunk。':'此教学条件不构造停驻反例；不宣称真实续段/调度已完成。'):phase===4?(m.isolatedA?(m.shortage?'A 的未来 demand 超过剩余物理 slots；本模拟 B 停驻且不在 running_batch，无法在这条 retract 路径收回 B。':'该教学条件 A 的剩余 demand 能被覆盖。'):'两请求都可能继续，实际交错完成序列未模拟。'):verdict;
 return `<article class="pk-board ${m.stageResult==='oom-risk'?'risk':''}" data-policy="${policy}"><header><div><small>${isCandidate?'对照：开放候选 #59992':'旧入场逻辑（固定父基线）'}</small><h3>${isCandidate?'候选：避免此类不可续段入场':'旧：整请求 projection 先准入'}</h3></div><span class="pk-decision" data-admit="${m.admit}">${phase>=1?m.admit?'接受 B':'等待 B':'待算'}</span></header>
 <div class="pk-stage-note">${narrative}</div>
 <div class="pk-requests"><section><b>A · 先到 · Decode</b><span>作者配置 64 input / 3000 max_new</span><div class="pk-a-tokens"><i>A 已持 64</i><i class="${phase>=4&&m.isolatedA?'occupied':'pending'}">未来 demand ${constants.futureA}</i></div><small>${aState}</small></section><section><b>B · 后到 · Prefill</b><span>教学 input ${fmt(x.prompt)} / max_new 64</span><div class="pk-b-chunks"><i class="${firstKind}">B1 · 1–${fmt(m.first)}<small>${fmt(m.first)} token</small></i>${m.bRest?`<i class="${restKind}">B续段 · ${fmt(m.first+1)}–${fmt(x.prompt)}<small>${fmt(m.bRest)} token</small></i>`:''}</div><small>${qB}</small></section></div>
 <div class="pk-ownership"><div><small>running_batch / retract 范围（停驻例）</small><b>${aActive?'A':'失败前 A（教学）'}</b></div><div class="${m.parked&&phase>=3?'parked':''}"><small>chunked_req / 已持 KV</small><b data-chunk-owner>${partial?'B · '+fmt(m.bHeld)+' slots':'—'}</b></div><div><small>${ordinary?'普通 Prefill（非 chunked_req）':m.continued?'续段条件 / 成员未判定':'等待队列 / 不持 KV'}</small><b>${ordinary?'B · '+fmt(m.bHeld)+' slots':m.continued?'B · 未模拟调度':phase<1||!m.admit?'B · 0 slots':'—'}</b></div></div>
 <div class="pk-pool"><header><b>教学物理 slot 账</b><span>${fmt(m.pool)} slots</span></header><div class="pk-track" aria-label="KV pool 容量">${segment(constants.heldA,'old-a')}${segment(m.advance,'grow-a')}${segment(m.bHeld,'held-b')}${segment(m.free,'free')}</div><div class="pk-pool-bill"><span><i class="old-a"></i>A已持 ${constants.heldA}</span><span><i class="grow-a"></i>A本轮追加 ${fmt(m.advance)}</span><span><i class="held-b"></i>B已持 ${fmt(m.bHeld)}</span><span><i class="free"></i>剩余 ${fmt(m.free)}</span></div><div class="pk-remaining"><span>首 chunk 后 continuation 预算 <b>${phase>=2&&m.started?fmt(m.continuationBudget):'—'}</b></span><span>未处理 prompt <b>${phase>=2&&m.started?fmt(m.continued?0:m.bRest):'—'}</b></span><span>A 缺少 slots <b data-shortage>${phase>=4&&m.isolatedA?fmt(m.shortage):'—'}</b></span></div>${phase>=4&&m.shortage>0&&m.isolatedA?`<div class="pk-deficit">池外未满足 ${fmt(m.shortage)} 个 slots（教学） · B 不在这条 retract 路径</div>`:''}</div>
 <div class="pk-final" data-result="${m.stageResult}"><strong>${phase>=5?verdict:'等待本阶段后的验证'}</strong><small>${phase>=5&&m.stageResult==='oom-risk'?'作者实际观察 A HTTP500；此处只演算配额反例，不模拟真实响应。':'不将条件推导当作线上完成、性能或完整候选修复。'}</small></div></article>`;
 };
 return `<section class="pk-account"><header><b>两路共用的精确长度投影账 · 固定池简化</b><small>本例 reserve=1、无共享前缀/窗口/需求定价</small></header><div class="pk-budget"><div>当前可用 <b>${fmt(x.available)}</b><small>pool − A已持64</small></div><div>扣 A 未来预留后 <b>${fmt(p.rem)}</b><small>${fmt(x.available)} − 2999</small></div><div>整请求 projection <b>${fmt(p.projection)}</b><small>输入 ${fmt(p.paged)} + peak ${fmt(p.peak)}</small></div><div>all-at-once bound <b>${fmt(p.bound)}</b><small>输入 ${fmt(p.paged)} + 3065</small></div></div><div class="pk-projection"><span>假设 B 先完成：2 × (64+1) = ${p.bFirst}</span><span>假设释放 B 私有 prompt 后 A：2999+1−${x.prompt} = ${p.aAfterB}</span><span>peak = max(0,两阶段) = ${p.peak}</span></div><p>旧入口先试 bound，再试 projection（均严格 &lt; 当前可用）。候选仅在 projection 接纳、实际要分 chunk、且本固定池的剩余 prompt 超出 remaining_total 时转回普通预算；普通 total = ${p.total} 需严格 &lt; ${p.rem}。本页只实现对应固定池分支。CPU fixture 中 A 初始物理持有64与投影 private_tokens=65 是不同计账字段；B 先完成时只释放 B private tokens，A 的65不参与此 peak（A 最后完成）。</p></section><div class="pk-compare">${lane('old')}${lane('candidate')}</div>`;
}
