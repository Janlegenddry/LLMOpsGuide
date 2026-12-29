// CPU-only, deterministic single-stage teaching model. Does not execute
// vLLM, EPP, Envoy, network faults, gRPC or sidecar code.
export type Policy='status'|'attribution'|'ignore503';
type Scenario={title:string;status:number;protocol:'HTTP'|'gRPC';header:'trusted'|'missing';n:number;fault:boolean;origin:string;detail:string};
export const scenarios:Record<string,Scenario>={
 admission:{title:'健康 B：超出准入上限',status:503,protocol:'HTTP',header:'trusted',n:9,fault:false,origin:'Worker B 准入层',detail:'M=8，n=9 永久无法在该上限准入。即使队列为空也拒绝。'},
 missing:{title:'健康 B：代理头缺失',status:503,protocol:'HTTP',header:'missing',n:9,fault:false,origin:'Worker B 准入层',detail:'同样的拒绝，但 EPP 看不到可信上游耗时头，无法据此辨认来源。'},
 tcp:{title:'真正故障：代理拒连 B',status:503,protocol:'HTTP',header:'missing',n:1,fault:true,origin:'Envoy 本地产生',detail:'B 无法建立连接，未收到上游响应，503 是代理生成的。'},
 grpc:{title:'真正故障：gRPC UNAVAILABLE',status:503,protocol:'gRPC',header:'trusted',n:1,fault:true,origin:'gRPC UNAVAILABLE',detail:'本例将 gRPC status 14 映射到归因逻辑的失败类；不是 HTTP503 响应。'},
 sidecar:{title:'真正故障：Sidecar 拒连 Decoder',status:502,protocol:'HTTP',header:'trusted',n:1,fault:true,origin:'Sidecar → Decoder 拒连',detail:'新版 sidecar 以502表达拒连；只凭上游头放过所有5xx会漏摘。这里不模拟 P/D 角色账。'},
 stall:{title:'真正故障：B 能回应但不可用',status:503,protocol:'HTTP',header:'trusted',n:1,fault:true,origin:'Worker B 上游响应',detail:'真正不可用却主动回应503，HTTP头规则可能放过；需要独立 poll/有效输出进度信号。'},
};
export const policies:Record<Policy,string>={status:'旧：只看失败码',attribution:'新：HTTP来源归因',ignore503:'反例：忽略全部 HTTP 503'};
export const frames=[0,1,2,3,4,5,6,7,8,9,30,34,35,36];
export function counted(s:Scenario,p:Policy){
 if(s.protocol==='gRPC')return true; // UNAVAILABLE negative control, not HTTP 503.
 if(s.status!==503)return s.status===502;
 if(p==='ignore503')return false;
 return !(p==='attribution'&&s.header==='trusted');
}
type Req={id:string;worker:'A'|'B';state:'success'|'queued'|'failed'};
type Receipt={t:number;counted:boolean;streak:number;status:string;request:string};
export function simulate(key:string,policy:Policy,time:number){
 const s=scenarios[key];if(!s||!policies[policy])throw Error('unknown teaching fixture');
 if(!Number.isInteger(time)||time<0||time>36)throw Error('invalid fixture clock');
 let streak=0,end:number|null=null,firstEject:number|null=null,eligibleAgain:number|null=null,firstRecovered:number|null=null,normalSuccess=0,normalFail=0,normalTotal=0,peakQueue=0;
 const queue:{A:Req[];B:Req[]}={A:[],B:[]},receipts:Receipt[]=[],timeline:{t:number;available:number;physical:number;q:number;flow:number[];falseEject:boolean}[]=[];
 let arrival:Req[]=[],served:Req[]=[],flow=[0,0],failedNow=0,rr=0;
 for(let t=0;t<=time;t++){
  if(end!==null&&t>=end){end=null;eligibleAgain=t;streak=0}
  const faulty=s.fault&&t>=1&&t<30;
  if(t>=1&&t<=5){
   const failure=counted(s,policy);
   streak=failure?streak+1:0;
   // No concurrent races, no all-unhealthy fail-open, no repeat ejection.
   if(streak===5&&end===null){end=t+30;firstEject??=t}
   receipts.push({t,counted:failure,streak,status:s.protocol==='gRPC'?'gRPC 14':String(s.status),request:'A'+t});
  }
  arrival=[];served=[];flow=[0,0];failedNow=0;
  // Matched workload: 12 independent requests in each selected tick.
  // No retry, and FIFO capacity 10 completed requests/worker/tick.
  const n=[0,6,7,8,9,34,35,36].includes(t)?12:0;
  for(let i=0;i<n;i++){
   const worker=end!==null?'A':(rr++%2===0?'A':'B');flow[worker==='A'?0:1]++;
   const r:Req={id:'R'+t+'-'+String(i+1).padStart(2,'0'),worker,state:'queued'};arrival.push(r);normalTotal++;
   if(worker==='B'&&faulty){r.state='failed';normalFail++;failedNow++;continue}
   queue[worker].push(r);
  }
  for(const worker of ['A','B'] as const){
   if(worker==='B'&&faulty)continue;
   for(const r of queue[worker].splice(0,10)){r.state='success';served.push(r);normalSuccess++;if(worker==='B'&&eligibleAgain!==null)firstRecovered??=t;}
  }
  const q=queue.A.length+queue.B.length;peakQueue=Math.max(peakQueue,q);
  timeline.push({t,available:end===null?2:1,physical:faulty?1:2,q,flow:[...flow],falseEject:end!==null&&!s.fault});
 }
 const faulty=s.fault&&time>=1&&time<30;
 return {s,key,policy,time,streak,end,firstEject,eligibleAgain,firstRecovered,normalSuccess,normalFail,normalTotal,peakQueue,queue,receipts,timeline,arrival,served,flow,failedNow,faulty,eligible:end===null?2:1,physical:faulty?1:2,wrongEject:timeline.filter(x=>x.falseEject).length};
}
// Below: presentation only. Model changes above drive daily semantic feed.
const esc=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const chip=(r:Req)=>`<span class="ej-request ${r.state}" title="${esc(r.id)} → ${r.worker} · ${r.state}">${esc(r.id)}<b>${r.state==='success'?'✓':r.state==='queued'?'…':'×'}</b></span>`;
export function renderEjectionBoard(key:string,p:Policy,t:number){
 const x=simulate(key,p,t),probe=x.receipts.at(-1),active=x.receipts.find(r=>r.t===t),ineligible=x.end!==null;
 const state=x.faulty?'真实故障':ineligible?'健康但被过滤':'可工作';const tone=x.faulty||ineligible?'bad':'ok';
 const worker=(name:'A'|'B')=>{
  const b=name==='B',q=x.queue[name],arrival=x.arrival.filter(r=>r.worker===name),nowServed=x.served.filter(r=>r.worker===name);
  return `<section class="ej-worker ${b?tone:'ok'}" data-worker="${name}"><header><b>Worker ${name}</b><span>${b?state:'可工作'}</span></header><div class="ej-eligibility"><span>路由候选</span><strong>${b&&ineligible?'否 · t='+x.end+'s 到期':'是'}</strong></div><div class="ej-eligibility"><span>真实状态</span><strong>${b&&x.faulty?'不可用':'健康'}</strong></div><div class="ej-slots"><span>本 tick 服务 ${nowServed.length}/10</span><div>${Array.from({length:10},(_,i)=>`<i class="${i<nowServed.length?'used':''}">${i<nowServed.length?'✓':'·'}</i>`).join('')}</div></div><div class="ej-incoming"><small>本 tick 正常请求 · ${arrival.length}</small><div class="ej-requests">${arrival.map(chip).join('')||'<span class="ej-empty">无新到达</span>'}</div></div><div class="ej-incoming"><small>FIFO 未完成 · ${q.length}</small><div class="ej-requests">${q.map(chip).join('')||'<span class="ej-empty">队列空</span>'}</div></div></section>`
 };
 return `<header class="ej-board-head"><div><small>政策对照 · 同一请求流</small><h3>${policies[p]}</h3></div><b class="ej-time">t=${t}s</b></header>
 <div class="ej-client"><div class="ej-probe"><small>客户端 A · 固定探针 B</small><b>${active?active.request+' · n='+x.s.n:'本 tick 无探针'}</b><span>${active?esc(x.s.origin)+' · '+(x.s.protocol==='HTTP'?'HTTP ':'')+active.status+' · 客户端失败':'t=1…5，五次探针'}</span></div><div class="ej-normal"><small>客户端 B · 独立正常请求</small><b>${x.arrival.length} 个 n=1</b><span>${x.arrival.length?x.flow[0]+' → A / '+x.flow[1]+' → B':'本 tick 无到达'}</span></div></div>
 <div class="ej-arrow" aria-hidden="true">↓ 请求 &nbsp; ↑ 独立响应</div><section class="ej-gateway"><div><small>Envoy / EPP</small><b>${active?active.status:'最近探针：'+(probe?.status||'尚未发生')}</b><span>${active?'响应来源：'+esc(x.s.origin):'候选集：'+(ineligible?'A':'A、B')}</span></div><div><small>代理观察 · 可信边界</small><code>${active?(x.s.header==='trusted'?'x-envoy-upstream-service-time: 1':'无可信上游耗时头'):'等待下一响应'}</code><span>${active?(active.counted?'计为实例失败 +1':'不计健康失败；计数清零'):'客户端 A 的拒绝仍是失败'}</span></div></section>
 <div class="ej-ledger"><small>B 连续失败：${x.streak}/5</small><div>${Array.from({length:5},(_,i)=>{const r=x.receipts[i];return `<span class="${r?(r.counted?'bad':'ok'):'pending'}"><b>A${i+1}</b><i>${r?(r.counted?'＋1':'清0'):'·'}</i></span>`}).join('')}</div><p>${ineligible?'B 被排除，剩余 '+x.eligible+'/2 候选。':x.eligibleAgain!==null?'t='+x.eligibleAgain+'s 到期重新纳入候选；实际正常交付 '+(x.firstRecovered===null?'尚无':'t='+x.firstRecovered+'s 见证'):'B 仍在候选集中。'}</p></div>
 <div class="ej-branch" aria-hidden="true"><span>↓ ${x.flow[0]} 正常请求</span><span>${ineligible?'× 已过滤':'↓ '+x.flow[1]+' 正常请求'}</span></div>
 <div class="ej-workers">${worker('A')}${worker('B')}</div>
 <div class="ej-stats"><div><small>路由容量</small><strong>${x.eligible*10}/tick</strong><span>实际健康 ${x.physical*10}/tick</span></div><div><small>正常累计成功</small><strong>${x.normalSuccess}/${x.normalTotal}</strong><span>失败 ${x.normalFail} · 等待 ${x.queue.A.length+x.queue.B.length}</span></div><div><small>错误归因隔离 tick</small><strong>${x.wrongEject}</strong><span>峰值队列 ${x.peakQueue}</span></div></div>
 <div class="ej-history"><h4>回放时间轴 · 1 格 = 1s</h4><div class="ej-time-row"><span>路由候选数</span><div>${Array.from({length:37},(_,i)=>{const r=x.timeline[i];return `<i class="${!r?'future':r.available===1?'drop':'keep'} ${i===t?'now':''}" title="t=${i}s：${r?r.available+' 个候选':'尚未回放'}"></i>`}).join('')}</div></div><div class="ej-time-row"><span>健康实例数</span><div>${Array.from({length:37},(_,i)=>{const r=x.timeline[i];return `<i class="${!r?'future':r.physical===1?'drop':'keep'} ${i===t?'now':''}" title="t=${i}s"></i>`}).join('')}</div></div><div class="ej-time-row"><span>等待队列</span><div>${Array.from({length:37},(_,i)=>{const r=x.timeline[i];return `<i class="${!r?'future':r.q?'queued':'keep'} ${i===t?'now':''}" title="t=${i}s：${r?r.q+' 等待':'尚未回放'}"></i>`}).join('')}</div></div><div class="ej-time-scale"><span>0</span><span>5s</span><span>10</span><span>20</span><span>30</span><span>36s</span></div></div>`
}
