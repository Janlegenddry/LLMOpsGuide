/** Pure teaching arithmetic, not llm-d router code, measured requests or admission. */
export const rolloutScenes=[
{id:'coverage',title:'① 同请求版本资格与容量溢出',phases:['P/D Ready对象','required角色覆盖','max-role份额','新请求/已有决定','指定role容量门','P/D同rev结算']},
{id:'affinity',title:'② 固定key、份额变化与冷回流',phases:['固定key与独立u','按份额计算score','缓存fallback预算','新turn重新决定','新rev缓存未热','旧rev摘流排空']},
{id:'evidence',title:'③ 工业数据与受控证据：四种分母',phases:['一次生产roll','五周drain','另轮缓存变化','独立staging drill','较早PR受控对照','收据与SLO分母']}
] as const;
export const coverageCases=[
{id:'missing',label:'B仅P Ready：缺D，不候选',a:[1,3],b:[1,0],free:[true,true],preferred:'A',mode:'new'},
{id:'complete',label:'A、B完整：75/25，仅Ready份额',a:[1,3],b:[1,1],free:[true,true],preferred:'A',mode:'new'},
{id:'split',label:'A仅P、B仅D：不可跨rev拼角色',a:[1,0],b:[0,1],free:[true,true],preferred:'A',mode:'new'},
{id:'spill',label:'新请求偏A，A的P满：可重选B',a:[1,3],b:[1,1],free:[false,true],preferred:'A',mode:'new'},
{id:'strict',label:'strict A，即使A的P满仍不改版',a:[1,3],b:[1,1],free:[false,true],preferred:'A',mode:'strict'},
{id:'prior',label:'已有decision A，两路不能各自溢出',a:[1,3],b:[1,1],free:[false,true],preferred:'A',mode:'prior'},
{id:'lost',label:'strict A丢D覆盖：无匹配',a:[1,0],b:[1,1],free:[true,true],preferred:'A',mode:'strict'},
{id:'full',label:'新请求两版P均满：保留初选，后续处理',a:[1,3],b:[1,1],free:[false,false],preferred:'A',mode:'new'}
] as const;
type Case=typeof coverageCases[number];
export function route(c:Case){
 const ready=[c.a,c.b],eligible=ready.map(r=>r.every(n=>n>0)),sums=[0,1].map(i=>ready.reduce((s,r,j)=>s+(eligible[j]?r[i]:0),0)),role=sums[1]>sums[0]?1:0;
 const weights=ready.map((r,j)=>eligible[j]?r[role]:0),total=weights.reduce((a,b)=>a+b,0),shares=weights.map(n=>total?n/total:0);
 const preferred=c.preferred==='A'?0:1;let selected=eligible[preferred]?preferred:c.mode==='new'?eligible.indexOf(true):-1;const initial=selected;
 if(c.mode==='new'&&selected>=0&&!c.free[selected]){const other=eligible.findIndex((v,i)=>v&&c.free[i]);if(other>=0)selected=other;}
 return{eligible,role,shares,initial,selected,spill:initial>=0&&initial!==selected,roleAllowed:selected>=0&&c.free[selected],strict:c.mode!=='new'};
}
export const affinityCases=[{id:'stable',label:'可靠key，份额不变：仍A'},{id:'shift',label:'份额变化：同key也可能移至B'},{id:'fallback',label:'无可靠key：缓存偏A但预算用尽'},{id:'drain',label:'旧A摘流：下一turn冷回流，旧请求先排空'}] as const;
export function affinity(id:string){
 const u=[.6,.8],score=(shares:number[])=>shares.map((s,i)=>s>0?-Math.log(u[i])/s:Infinity),before=score([.75,.25]),shares=id==='shift'?[.25,.75]:id==='drain'?[0,1]:[.75,.25],after=score(shares);
 const chosen=after[0]<after[1]?0:1;
 return{u,before,after,shares,chosen:id==='fallback'?1:chosen,fallback:id==='fallback',cold:id!=='stable',budget:id==='fallback'?[3,3]:[1,3],drain:id==='drain'};
}
export const evidenceCases=[{id:'windows',label:'各观察窗口：不可合并为生产成功率'}] as const;
const names=['A','B'];const rev=(i:number)=>names[i]??'无匹配';const cell=(title:string,txt:string,tone='pending')=>`<div class="cb-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="cb-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="cb-badge ${tone}">${txt}</span>`;
function renderCoverage(c:Case,p:number){
 const r=route(c),share=(i:number)=>Math.round(r.shares[i]*100)+'%';
 return `<div data-case="${c.id}" data-chosen="${rev(r.selected)}" data-spill="${r.spill}" data-allowed="${r.roleAllowed}" data-shares="${r.shares.join(',')}">
 <h4>01 · 真实对象语义：Ready Pod属于唯一 revision / role（数量为教学假设）</h4>
 <div class="cb-two">${[c.a,c.b].map((n,i)=>`<div class="cb-pool"><header><b>${i?'新':'旧'} rev ${rev(i)}</b>${pill(p>=1?r.eligible[i]?'覆盖完整':'角色缺失':'待覆盖',p>=1?r.eligible[i]?'green':'red':'pending')}</header>
 ${['P','D'].map((role,j)=>`<div class="cb-role"><b>${role} · ${n[j]} Ready</b><div class="cb-pods">${Array.from({length:n[j]},(_,k)=>pill(rev(i)+role+(k+1),i?'teal':'blue')).join('')||pill('无Ready','red')}</div></div>`).join('')}
 ${cell('max-role Ready份额',p>=2?share(i):'待计算',p>=2&&r.eligible[i]?'blue':'pending')}</div>`).join('')}</div>
 ${result(p>=2?'max-role = '+(r.role?'D':'P')+'，A '+share(0)+' / B '+share(1):'先检查同版本完整覆盖','分子是完整候选的指定role Ready数；不是吞吐、请求量、实际可服务容量或全局预留。缺P或D就排除；不可跨rev拼。',p>=2?'blue':'pending')}
 <h4>02 · 一个请求的决定传递（R17），以及独立的新turn（R18）</h4>
 <div class="cb-two">${cell('R17 选择来源',c.mode==='new'?'新决定 · 偏A':c.mode==='strict'?'strict header A':'已有decision A','amber')}${cell('候选初选',p>=3?rev(r.initial):'待决定',p>=3&&r.initial<0?'red':'pending')}</div>
 <div class="cb-two">${c.free.map((v,i)=>cell(rev(i)+' · P角色guard',p>=4?v?'允许候选':'无允许端点':'待判断',p>=4?v?'green':'red':'pending')).join('')}</div>
 ${result(p>=4?r.selected<0?'无同版匹配 → 拒绝':r.spill?'新决定溢出 → B':r.roleAllowed?'决定 '+rev(r.selected):'保留 '+rev(r.selected)+' → 后续准入处理':'指定role guard独立于coverage',r.strict?'已有strict/decision优先，不因满载重选；guard示意是后续容量边界，不暗示strict经过overflow。':'新请求才可重选完整revision；两版均满保留初选。P guard不保证D或全局原子预约。',p>=4?r.selected<0||!r.roleAllowed?'red':'green':'pending')}
 <div class="cb-flow"><div class="blue"><b>R17 P</b><small>${p>=5?rev(r.selected):'?'}</small></div><span>→</span><div class="amber"><b>revision header</b><small>${p>=5?rev(r.selected):'?'}</small></div><span>→</span><div class="${p>=5&&r.selected<0?'red':'teal'}"><b>R17 D</b><small>${p>=5?rev(r.selected):'?'}</small></div></div>
 <div class="cb-two">${cell('顺序P→D','P输出的strict header传D；即使独立EPP也沿用','blue')}${cell('并行P与D','同decision ID经支持GetOrSet的共享syncer取同一决定','teal')}</div>
 <p>没有共享syncer只有本EPP局部状态；同步错误/无匹配不得另挑rev补角色。R18是新请求才可重新决定；任何版本字标签也不能保证制品兼容、传输成功或客户端完整终态。</p></div>`;
}
function renderAffinity(id:string,p:number){
 const a=affinity(id),score=(n:number)=>Number.isFinite(n)?n.toFixed(3):'不候选';
 return `<div data-case="${id}" data-chosen="${rev(a.chosen)}" data-cold="${a.cold}" data-drain="${a.drain}">
 <h4>01 · 相同session key K17，不同rev各自稳定u（教学固定值，不复现真实哈希）</h4>
 <div class="cb-two">${a.u.map((u,i)=>`<div class="cb-pool"><header><b>rev ${rev(i)}</b>${pill('u='+u,i?'teal':'blue')}</header>${cell('旧份额 / score',([75,25][i])+'% · '+score(a.before[i]),'blue')}${cell('当前份额 / score',p>=1?a.shares[i]*100+'% · '+score(a.after[i]):'待算','amber')}</div>`).join('')}</div>
 ${result('score = −ln(u) / share，最低胜',p>=1?'可靠key当前选择 '+rev(a.after[0]<a.after[1]?0:1)+'；份额变化可改变胜者。固定u只为逐项复算。':'独立哈希按key和revision，固定份额保持稳定选择。','blue')}
 <h4>02 · 无可靠key时才能走cache fallback（可选），不是override可靠key</h4>
 <div class="cb-two"><div class="cb-pool"><b>cache优先 A · 合成份额预算</b><div class="cb-pods">${Array.from({length:3},(_,i)=>pill('位'+(i+1),i<a.budget[0]?'amber':'green')).join('')}</div><p>${a.budget[0]} / 3 已用；此计数仅示意预算，不等于源码实际token/配额单位。</p></div><div class="cb-pool"><b>R18 · 下一turn</b><p>${p>=2?a.fallback?'无可靠key，A偏好预算已满；不再强制A，教学随机固定抽选B。':'可靠key存在，cache fallback不覆盖其rendezvous决定。':'等待选择'}</p>${cell('本次新决定',p>=3?rev(a.chosen):'?',p>=3?'green':'pending')}</div></div>
 <h4>03 · R17与R18独立：缓存身份、回流和旧组排空（教学）</h4>
 <div class="cb-two"><div class="cb-pool"><header><b>旧 A · R17</b>${pill(a.drain&&p>=5?'只排空，不纳新':'原请求保持A','amber')}</header><div class="cb-pods">${['KV01','KV02','KV03','KV04'].map(x=>pill(x,'blue')).join('')}</div><p>旧P已完成不证明D已读；旧P/D仍应处理其在途资源。</p></div><div class="cb-pool"><header><b>R18 · ${rev(a.chosen)}</b>${pill(p>=4?a.cold?'冷cache示意':'同rev热缓存示意':'待请求',p>=4&&a.cold?'amber':'green')}</header><div class="cb-pods">${['KV01','KV02','KV03','KV04'].map(x=>pill(p>=4&&a.cold?'未热 '+x:x,p>=4&&a.cold?'pending':'teal')).join('')}</div><p>${a.cold?'新rev可能需重算，非实际缓存命中或延迟。':'同rev仍需真实KV身份、命中及资源证据。'}</p></div></div>
 ${result(a.drain?'旧A摘流 → 仍需独立排空':'一个session可跨turn迁移，不是同请求改rev','preStop时间不能证明全部KV已被D取走；不能把P/D排空中位作为超时。新rev冷热及完整终态需各自证据。','amber')}</div>`;
}
export function renderCurvebender(scene:string,id:string,p:number){
 if(scene==='coverage')return renderCoverage(coverageCases.find(c=>c.id===id)??coverageCases[0],p);
 if(scene==='affinity')return renderAffinity(id,p);
 const rows=[['生产 · 单次roll','130min · ~105,000 proxy成功 · 0 no-capacity拒绝','全attempt、完整流、SLO未知'],['生产 · 约5周排空','P p50 98s / D p50 169s','非最长等待/P99/设置timeout'],['生产 · 另一轮roll','缓存输入 95.9% → 90.8%','未命中4.1%→9.2%；同输入假设约2.24倍，不是GPU耗时'],['单独staging · 8 drill','1 / 339请求丢失','非生产可用率'],['历史 #3560 Qwen3-8B','拒绝38 → 12','受控作者，整段分母与SLO未披露'],['历史 #3560 DSV2Lite','40请求中17拒 → 40/40 served','不同受控负载，不合并生产']];
 return `<div data-case="windows"><h4>每行独立分母与范围 · 来源是作者观察，未本站复现</h4><div class="cb-evidence">${rows.map((r,i)=>`<div class="cb-pool ${p===Math.min(4,i)?'blue':''}"><header><b>${r[0]}</b>${pill(i<3?'生产':i===3?'staging':'历史PR','pending')}</header><b>${r[1]}</b><p>${r[2]}</p></div>`).join('')}</div>${result('~105000/130≈808 成功响应/min','不是goodput，更不是总成功率。上线判断至少独立验证所有attempt、完整终态、SLO达标、冷回流与排空收据。','amber')}</div>`;
}
