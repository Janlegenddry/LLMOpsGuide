// Exact integer-byte teaching ledger. This models one homogeneous TP group
// carrying all modeled layers, one private sequence per request, no sharing.
export type Inputs={arch:'gqa'|'mla';seq:number;full:number;swa:number;window:number;heads:number;dim:number;kBytes:number;vBytes:number;latent:number;rope:number;latentBytes:number;ropeBytes:number;page:number;tp:number;layout:'shard'|'group'|'replicate';stateMiB:number;budgetGiB:number;concurrency:number;weight:'bf16'|'fp8'|'nvfp4'};
export const defaults:Inputs={arch:'gqa',seq:215468,full:80,swa:0,window:4096,heads:8,dim:128,kBytes:2,vBytes:2,latent:512,rope:64,latentBytes:1,ropeBytes:2,page:128,tp:8,layout:'shard',stateMiB:0,budgetGiB:20,concurrency:2,weight:'nvfp4'};
export const phases=['每层 / 每 token','Full / SWA 保留','Page 取整','TP 物理副本','并发容量账'] as const;
export const KiB=1024n,MiB=KiB*KiB,GiB=MiB*KiB,GB=1000000000n;
const B=(n:number)=>BigInt(n);
const int=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function calculateCapacity(x:Inputs){
 if(!['gqa','mla'].includes(x.arch)||!['shard','group','replicate'].includes(x.layout)||!['bf16','fp8','nvfp4'].includes(x.weight)||!int(x.seq,1,1048576)||!int(x.full,0,128)||!int(x.swa,0,128)||x.full+x.swa<1||x.full+x.swa>128||(x.swa>0&&!int(x.window,1,1048576))||(x.arch==='gqa'?(!int(x.heads,1,128)||!int(x.dim,1,1024)||![x.kBytes,x.vBytes].every(n=>[1,2,4].includes(n))):(!int(x.latent,1,2048)||!int(x.rope,0,1024)||![x.latentBytes,x.ropeBytes].every(n=>[1,2,4].includes(n))))||!int(x.page,1,1024)||!int(x.tp,1,128)||!int(x.stateMiB,0,4096)||!Number.isFinite(x.budgetGiB)||x.budgetGiB<0||x.budgetGiB>1024||!int(x.concurrency,1,2048))throw Error('请输入范围内的数字：总层数1–128，序列1–1048576，page/TP/布局等须有效。');
 const gqa=x.arch==='gqa',layerBytes=gqa?B(x.heads)*B(x.dim)*B(x.kBytes+x.vBytes):B(x.latent)*B(x.latentBytes)+B(x.rope)*B(x.ropeBytes);
 const nominalBytes=layerBytes*B(x.full+x.swa),steadyBytes=layerBytes*B(x.full);
 const bank=(id:'full'|'swa',layers:number,retained:number)=>{
  const pages=layers?Math.ceil(retained/x.page):0,allocated=pages*x.page,kept=layers?retained:0;
  // Ideal packing of retained tokens is not an actual sliding-window admission size.
  // Without repacking, the retained absolute interval may span an extra page.
  const absolutePages=layers?Math.floor((x.seq-1)/x.page)-Math.floor((x.seq-kept)/x.page)+1:0;
  return{id,layers,retained:kept,pages,absolutePages,allocated,tail:allocated-kept,usedLast:pages?kept-(pages-1)*x.page:0,logical:layerBytes*B(layers)*B(kept),paged:layerBytes*B(layers)*B(allocated)};
 };
 const banks=[bank('full',x.full,x.seq),bank('swa',x.swa,Math.min(x.seq,x.window))],logical=banks.reduce((s,b)=>s+b.logical,0n),paged=banks.reduce((s,b)=>s+b.paged,0n);
 let localHeads:number|null=null,localLayerBytes:bigint|null=null,layoutError='';
 if(gqa){
  if(x.layout==='shard'){if(x.heads%x.tp!==0)layoutError='Head shard 需 KV heads 被 TP 整除；改变 TP 或选择证实的副本组。';else localHeads=x.heads/x.tp;}
  else if(x.layout==='group'){if(x.tp%x.heads!==0)layoutError='副本组教学模型要求 TP 为 KV heads 的整数倍，每 rank 一 head。';else localHeads=1;}
  else localHeads=x.heads;
  if(localHeads!==null)localLayerBytes=B(localHeads)*B(x.dim)*B(x.kBytes+x.vBytes);
 }else if(x.layout!=='replicate')layoutError='此 MLA 压缩 latent + RoPE 教学模型仅实现整份复制；不能套用 GQA head shard / head 组。';
 else localLayerBytes=layerBytes;
 const rankKv=localLayerBytes===null?null:banks.reduce((s,b)=>s+localLayerBytes!*B(b.layers)*B(b.allocated),0n);
 const state=B(x.stateMiB)*MiB,budget=B(Math.floor(x.budgetGiB*Number(GiB))),rankReq=rankKv===null?null:rankKv+state,totalKv=rankKv===null?null:rankKv*B(x.tp),physical=rankReq===null?null:rankReq*B(x.tp),maxRequests=rankReq===null?null:budget/rankReq,required=rankReq===null?null:rankReq*B(x.concurrency),fits=required!==null&&required<=budget;
 return {gqa,layerBytes,nominalBytes,steadyBytes,banks,logical,paged,rounding:paged-logical,localHeads,localLayerBytes,layoutError,rankKv,state,rankReq,totalKv,physical,maxRequests,required,budget,fits,copyNumerator:gqa&&localHeads!==null?x.tp*localHeads:x.tp,copyDenominator:gqa?x.heads:1};
}
// Presentation only below.
const fmt=(v:bigint)=>v.toLocaleString('en-US');
const gib=(v:bigint)=> (Number(v)/Number(GiB)).toFixed(v>0n&&v<MiB?6:3);
const gb=(v:bigint)=> (Number(v)/Number(GB)).toFixed(v>0n&&v<MiB?6:3);
const size=(v:bigint)=>`<b data-bytes="${v}">${fmt(v)} B</b><small>${v>0n&&v<MiB?(Number(v)/Number(KiB)).toFixed(2)+' KiB · ':''}${gib(v)} GiB · ${gb(v)} GB</small>`;
const value=(v:bigint|null)=>v===null?'未确定':fmt(v);
export function renderCapacity(x:Inputs,phase:number){
 if(!Number.isInteger(phase)||phase<0||phase>=phases.length)throw Error('invalid stage');
 const m=calculateCapacity(x),shown=(i:number)=>phase>=i?'revealed':'future',active=(i:number)=>phase===i?' active':'';
 const formula=m.gqa?`${x.heads} KV heads × ${x.dim} head dim × (${x.kBytes} K + ${x.vBytes} V) B`:`${x.latent} latent × ${x.latentBytes} B + ${x.rope} RoPE × ${x.ropeBytes} B`;
 const shape=m.gqa?`<div class="kc-tensor"><b>K</b><span>${x.heads} × ${x.dim} × ${x.kBytes} B</span><b>V</b><span>${x.heads} × ${x.dim} × ${x.vBytes} B</span></div>`:`<div class="kc-tensor"><b>Compressed KV latent</b><span>${x.latent} × ${x.latentBytes} B</span><b>RoPE key</b><span>${x.rope} × ${x.ropeBytes} B</span></div>`;
 const banks=m.banks.filter(b=>b.layers>0).map(b=>`<article class="kc-bank" data-bank="${b.id}"><header><b>${b.id==='full'?'Full attention':'SWA 滑窗（教学保留）'}</b><span>${b.layers} 层</span></header><p>${b.id==='full'?'保留完整序列':'min(序列, window)'} = ${fmt(B(b.retained))} token / 层</p><div class="kc-retained"><span style="width:${b.retained/x.seq*100}%"></span></div><div class="kc-detail"><span>逻辑有效字节 ${size(b.logical)}</span><span>每层理想打包 ${phase>=2?fmt(B(b.pages))+' pages × '+x.page+' = '+fmt(B(b.allocated))+' slots':'待取整'}</span></div>${phase>=2?`<div class="kc-page"><b>理想末页：${b.usedLast} 使用 / ${x.page} slots</b><div class="kc-page-track"><i style="width:${b.usedLast/x.page*100}%"></i></div><small>理想页尾空槽 ${b.tail} / 层；理想 bank 字节</small>${size(b.paged)}${b.id==='swa'?'<small data-absolute-pages="'+b.absolutePages+'">若原绝对 token 页不重新打包：保留区间 ['+(x.seq-b.retained)+', '+(x.seq-1)+'] 跨 '+b.absolutePages+' 页；理想 '+b.pages+' 页。真实准入还可能保留额外页。</small>':''}</div>`:'<small>下一步按每层理想 page 打包，不假装精确引擎分配器。</small>'}</article>`).join('');
 const local=m.localLayerBytes===null?'未定义':m.gqa?`${m.localHeads} KV heads / rank × ${x.dim} × (${x.kBytes}+${x.vBytes})B`:'每 rank 复制完整 latent + RoPE';
 const rankHeads=(i:number)=>{if(!m.gqa)return 'latent + RoPE';const first=x.layout==='shard'?i*m.localHeads!:x.layout==='group'?Math.floor(i/(x.tp/x.heads)):0,last=first+m.localHeads!-1;return first===last?'h'+first:'h'+first+'–h'+last};
 const rankCells=m.rankKv===null?'':Array.from({length:Math.min(x.tp,8)},(_,i)=>`<span><b>r${i}</b><small>${rankHeads(i)}</small></span>`).join('')+(x.tp>8?`<span><b>…</b><small>另 ${x.tp-8} rank</small></span>`:'');
 const ratio=m.rankKv===null?'—':(m.copyNumerator/m.copyDenominator).toFixed(2)+'×';
 const result=phase<4?'待算并发':m.layoutError?'布局不成立':m.fits?'理想教学预算内（非准入证明）':'超出每 rank 理想预算';
 const fill=m.required===null||m.budget===0n?(m.required===0n?0:100):Math.min(100,Number(m.required)*100/Number(m.budget));
 return `<section class="kc-panel ${shown(0)}${active(0)}"><header><b>01 · 逻辑表示：每层 / 每 token</b><small>权重格式 ${x.weight.toUpperCase()} 只标注，不参与下列 KV 字节公式</small></header><div class="kc-first">${shape}<div class="kc-metrics"><span>每层 per-token <em>${formula}</em>${size(m.layerBytes)}</span><span>所有层 nominal per-token <em>${x.full+x.swa} × 每层 bytes</em>${size(m.nominalBytes)}</span><span>窗口饱和后下一 token 的逻辑净增长（不含页）<em>${x.full} Full 层 × 每层 bytes</em>${size(m.steadyBytes)}</span></div></div></section>
 <section class="kc-panel ${shown(1)}${active(phase===2?2:1)}"><header><b>02 · 不同 bank 实际保留的 token</b><small>统一层规格；SWA 为理想对齐/打包下界，非实际物理分配</small></header>${phase>=1?`<div class="kc-banks">${banks}</div><div class="kc-totals"><div>逻辑有效 KV（不含页尾）${size(m.logical)}</div>${phase>=2?`<div>理想 page-rounded KV${size(m.paged)}</div><div>理想页尾额外容量${size(m.rounding)}</div>`:''}</div>`:'<p>等待 Full / SWA 保留计算。</p>'}</section>
 <section class="kc-panel ${shown(3)}${active(3)}"><header><b>03 · TP rank 理想物理账 · 每 rank 持有全部层</b><small>均匀 rank；不含 PP / DP / DCP / CP；实际布局需确认</small></header>${phase>=3?(m.layoutError?`<div class="kc-error" data-layout-error>${m.layoutError}</div>`:`<div class="kc-ranks">${rankCells}</div><p>${local}；${x.tp} rank（head ID 连续分配仅为示意），KV 物理/逻辑页容量倍率 ${ratio}。</p><div class="kc-totals kc-rank-totals"><div>每 rank nominal / token（全部层）${size(m.localLayerBytes!*B(x.full+x.swa))}</div><div>每 rank 理想 KV / 请求${size(m.rankKv!)}</div><div>整组 TP 理想物理 KV / 请求${size(m.totalKv!)}</div><div>独立 session state / rank / 请求${size(m.state)}</div></div>`):'<p>等待 TP 布局判定；逻辑字节数不是每 rank 物理占用。</p>'}</section>
 <section class="kc-panel ${shown(4)}${active(4)}"><header><b>04 · 并发容量：理想对齐打包账（非实际准入）</b><small>均匀 rank 剩余 KV + state 池；预算须扣除其它占用</small></header>${phase>=4?`<div class="kc-verdict ${m.fits?'ok':'fail'}" data-verdict="${m.layoutError?'layout':m.fits?'fits':'over'}">${result}</div>${m.rankReq===null?'<p>布局未确定，不能给物理容量或并发数。</p>':`<div class="kc-totals"><div>每 rank / 每请求 KV + state${size(m.rankReq)}</div><div>每 rank 请求 ${x.concurrency} 条所需${size(m.required!)}</div><div>每 rank 可用预算${size(m.budget)}</div></div><div class="kc-budget"><div><span class="${m.fits?'ok':'fail'}" style="width:${fill}%"></span></div><p>理想同长度预算计算 floor(预算 ÷ 理想每请求) = <b data-max="${m.maxRequests}">${value(m.maxRequests)}</b>；目标 ${x.concurrency} 条。</p><small>所有 TP rank 合计（含 state 与目标并发）${size(m.physical!*B(x.concurrency))}</small></div>`}`:'<p>等待物理存储与独立 session state 后计算并发。</p>'}</section>`;
}
