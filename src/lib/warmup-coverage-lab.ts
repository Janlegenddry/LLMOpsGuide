// Synthetic serialized teaching clock. These numbers are deliberately chosen
// for easy arithmetic, not measured or representative of either engine.
export type Strategy='none'|'health'|'shape'|'representative';
type Shape='S'|'L';type Schema='none'|'A'|'B';
type Request={id:string;shape:Shape;schema:Schema;prefix:string};
type Ledger={schema:Schema[];shape:Shape[];prefix:string[]};
export const strategies:Record<Strategy,string>={none:'无推理预热',health:'仅短健康探针',shape:'短探针 + 长形状（无 schema）',representative:'短探针 + 长形状 + schema A'};
export const stages=[{id:'entry',label:'入口',ms:20},{id:'schema',label:'Schema 编译',ms:600},{id:'shape',label:'形状冷路径',ms:180},{id:'prefix',label:'Prefix 计算/复用',ms:95},{id:'token',label:'首 token 计算',ms:35},{id:'client',label:'客户端有效首输出',ms:10}] as const;
const empty=():Ledger=>({schema:[],shape:[],prefix:[]});
const copy=(s:Ledger):Ledger=>({schema:[...s.schema],shape:[...s.shape],prefix:[...s.prefix]});
const remember=<T>(a:T[],v:T)=>{if(!a.includes(v))a.push(v)};
const H:Request={id:'H',shape:'S',schema:'none',prefix:'probe'};
const W=(schema:Schema):Request=>({id:'W',shape:'L',schema,prefix:'warm-p0'});
export function requests(samePrefix:boolean):Request[]{return [{id:'A1',shape:'L',schema:'A',prefix:'p1'},{id:'A2',shape:'L',schema:'A',prefix:samePrefix?'p1':'p2'},{id:'B1',shape:'L',schema:'B',prefix:'p3'},{id:'A3',shape:'L',schema:'A',prefix:'p1'}]}
function warmups(strategy:Strategy):Request[]{return strategy==='none'?[]:strategy==='health'?[H]:[H,W(strategy==='representative'?'A':'none')]}
export function runRequest(r:Request,previous:Ledger){
 const state=copy(previous),schemaMiss=r.schema!=='none'&&!state.schema.includes(r.schema),shapeMiss=!state.shape.includes(r.shape),prefixHit=state.prefix.includes(r.prefix);
 const costs=[20,schemaMiss?600:0,shapeMiss?180:0,prefixHit?12:95,35,10];
 const frames=costs.map((ms,i)=>{
  if(i===1&&r.schema!=='none')remember(state.schema,r.schema);
  if(i===2)remember(state.shape,r.shape);
  if(i===3)remember(state.prefix,r.prefix);
  return {ms,elapsed:costs.slice(0,i+1).reduce((a,b)=>a+b,0),state:copy(state)};
 });
 return {request:r,before:copy(previous),after:copy(state),frames,costs,schemaMiss,shapeMiss,prefixHit,total:costs.reduce((a,b)=>a+b,0)};
}
export function simulateWarmup(strategy:Strategy,samePrefix=false){
 if(!strategies[strategy])throw Error('unknown warmup strategy');
 let state=empty();const warm=warmups(strategy).map(r=>{const x=runRequest(r,state);state=x.after;return x});
 const start=copy(state),business=requests(samePrefix).map(r=>{const x=runRequest(r,state);state=x.after;return x});
 return {strategy,samePrefix,warm,start,business,readyWork:warm.reduce((a,b)=>a+b.total,0),businessWork:business.reduce((a,b)=>a+b.total,0)};
}
export function frameFor(strategy:Strategy,samePrefix:boolean,frame:number){
 if(!Number.isInteger(frame)||frame<0||frame>23)throw Error('frame out of range');
 const sim=simulateWarmup(strategy,samePrefix),requestIndex=Math.floor(frame/6),stageIndex=frame%6,request=sim.business[requestIndex];
 return {...sim,requestIndex,stageIndex,current:request,currentFrame:request.frames[stageIndex]};
}
// Presentation only below this boundary.
const esc=(v:unknown)=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ledgerItems=(name:string,items:string[],known:string[])=>`<div class="wu-ledger-line"><b>${name}</b><div>${known.map(k=>`<span class="wu-chip ${items.includes(k)?'warm':'cold'}">${esc(k)} <i>${items.includes(k)?'✓':'–'}</i></span>`).join('')}</div></div>`;
export function renderWarmupBoard(strategy:Strategy,samePrefix:boolean,frame:number){
 const x=frameFor(strategy,samePrefix,frame),r=x.current.request,done=x.currentFrame;
 const reason=[['入口统一','20 ms'],[r.schema==='none'?'无 schema':x.current.schemaMiss?'首次编译':'已编译',x.current.costs[1]+' ms'],[x.current.shapeMiss?'冷 L/S 形状':'形状已覆盖',x.current.costs[2]+' ms'],[x.current.prefixHit?'精确前缀命中':'新前缀 miss',x.current.costs[3]+' ms'],['首个 token','35 ms'],['有效首输出','10 ms']];
 return `<header class="wu-board-head"><div><small>同一业务序列</small><h3>${strategies[strategy]}</h3></div><span>Ready ✓</span></header>
 <div class="wu-prep"><div><small>预热请求教学用时（独立账）</small><strong>${x.readyWork} ms</strong></div><div class="wu-prep-requests">${x.warm.length?x.warm.map(w=>`<span><b>${w.request.id} · ${w.request.shape}/${w.request.schema}</b><small>${w.request.prefix} · ${w.total} ms</small></span>`).join(''):'<span>未执行推理预热</span>'}</div></div>
 <div class="wu-request"><div><small>当前请求 ${x.requestIndex+1}/4</small><strong>${r.id}</strong></div><span>形状 <b>${r.shape}</b></span><span>Schema <b>${r.schema}</b></span><span>Prefix <b>${r.prefix}</b></span></div>
 <div class="wu-stage-grid">${stages.map((s,i)=>`<div class="wu-stage ${s.id} ${i===x.stageIndex?'active':i<x.stageIndex?'done':'future'}"><small>${i+1} · ${s.label}</small><b>${reason[i][0]}</b><strong>${reason[i][1]}</strong></div>`).join('')}</div>
 <div class="wu-current"><span>当前阶段累计 <b>${done.elapsed} ms</b></span><span>${x.stageIndex===5?'有效首输出达成':'尚未交付有效首输出'}</span></div>
 <div class="wu-ledger"><h4>请求后状态账本（截至当前阶段）</h4>${ledgerItems('Schema',done.state.schema,['A','B'])}${ledgerItems('Shape',done.state.shape,['S','L'])}${ledgerItems('Prefix',done.state.prefix,['probe','warm-p0','p1','p2','p3'])}<small>三本账独立：长形状热不代表 schema 热；知道 schema A 不代表 B；warm-p0 ≠ p1。</small></div>
 <section class="wu-timeline"><h4>四条请求 · 同一 0–1000ms 时间比例</h4><div class="wu-axis"><span>0</span><span>250</span><span>500</span><span>750</span><span>1000ms</span></div>
 ${x.business.map((b,i)=>{const completed=i<x.requestIndex||i===x.requestIndex&&x.stageIndex===5,active=i===x.requestIndex;const visibleCount=i<x.requestIndex?6:active?x.stageIndex+1:0;
 return `<div class="wu-time-row ${active?'current':''}"><div><b>${b.request.id}</b><small>${b.request.shape}/${b.request.schema}/${b.request.prefix}</small></div><div class="wu-time-track" aria-label="${esc(b.request.id)} ${completed?b.total+' ms':'尚未完成'}">${b.costs.map((c,j)=>c? `<i class="${stages[j].id} ${j<visibleCount?'seen':'unseen'}" style="width:${c/10}%" title="${stages[j].label} ${c}ms"></i>`:'').join('')}</div><strong>${completed?b.total+' ms':active?done.elapsed+'…':'未开始'}</strong></div>`}).join('')}
 <div class="wu-total"><span>四条最终合成总用时（完整对照）</span><strong>${x.businessWork} ms</strong></div><div class="wu-mini-table"><span>完整结果 →</span>${x.business.map(b=>`<span>${b.request.id}<b>${b.total}</b>ms</span>`).join('')}</div></section>`
}
