/** Own synthetic layer sets and defensive registration contract.
 * No real model, layout parameters, service, transport or exploit reproduction. */
export const requiredLayers=Array.from({length:8},(_,i)=>'L'+i);
const stageA=requiredLayers.slice(0,4),stageB=requiredLayers.slice(4);
type Identity={generation:string;layout:string;capability:string};
const expected:Identity={generation:'G1',layout:'Layout-A',capability:'transfer'};
type Claim={stage:string;rank:string;layers:string[];senders:string[]};
const claim=(stage:string,rank:string,layers:string[],senders:string[]=['sender-'+stage]):Claim=>({stage,rank,layers:[...layers],senders:[...senders]});
export const coverageCases=[
 {id:'valid',label:'完整逻辑层 · 同 stage 一致 · 全部回执'},
 {id:'missing',label:'缺层 L7：集合不完整'},
 {id:'duplicate',label:'L3 两个 stage 同时声明：所有权重叠'},
 {id:'rank',label:'同 stage 的两 rank 层集合不一致'},
 {id:'sender',label:'同 stage 的 sender 集合不一致'},
 {id:'layout',label:'抽象布局身份不一致'},
 {id:'register',label:'最终临时登记失败：撤销先前成功登记'},
 {id:'revoke',label:'发布前取消：撤销所有临时登记'},
 {id:'cleanup',label:'撤销回执未知：隔离，不发布、不重试'},
 {id:'generation',label:'已核验 G1 登记遇到新 G2：身份拒绝'},
 {id:'direction',label:'已核验 transfer 登记遇到 notify-only：能力拒绝'},
 {id:'request',label:'全量登记已发布，但请求完成证据不足'}
] as const;
export const coverageStages=['目标逻辑层与身份','收齐各 stage/rank metadata','独立集合与身份核验','仅登记临时 native 资源','全量原子发布或撤销','区分 peer 登记与请求终态'];
export function makeClaims(id:string):Claim[]{
 let A=[...stageA],B=[...stageB];
 if(id==='missing')B=B.filter(x=>x!=='L7');
 if(id==='duplicate')B.push('L3');
 return [claim('α','r0',A),claim('α','r1',id==='rank'?A.slice(0,-1):A,id==='sender'?['sender-other']:undefined),claim('β','r0',B),claim('β','r1',B)];
}
const sameSet=(a:string[],b:string[])=>new Set(a).size===new Set(b).size&&a.every(x=>b.includes(x));
export function validateClaims(claims:Claim[],identity:Identity){
 const grouped=['α','β'].map(stage=>claims.filter(x=>x.stage===stage));
 const metadata=claims.length===4&&grouped.every(g=>g.length===2&&new Set(g.map(x=>x.rank)).size===2&&g.every(x=>['r0','r1'].includes(x.rank)&&x.layers.length&&x.senders.length));
 const rankLayers=metadata&&grouped.every(g=>sameSet(g[0].layers,g[1].layers));
 const senderSets=metadata&&grouped.every(g=>sameSet(g[0].senders,g[1].senders));
 const counts=Object.fromEntries(requiredLayers.map(x=>[x,0]));let unexpected=false;
 for(const g of grouped)for(const x of new Set(g[0]?.layers??[])){if(!Object.hasOwn(counts,x))unexpected=true;else counts[x]++;}
 const coverage=!unexpected&&requiredLayers.every(x=>counts[x]===1);
 const identityOK=identity.generation===expected.generation&&identity.layout===expected.layout&&identity.capability===expected.capability;
 return{metadata,rankLayers,senderSets,counts,coverage,identityOK,valid:Boolean(metadata&&rankLayers&&senderSets&&coverage&&identityOK)};
}
const handles=['α/r0','α/r1','β/r0','β/r1'];
export function coverageState(id:string,phase:number){
 const claims=makeClaims(id),prior=id==='generation'||id==='direction';
 const identity:Identity={...expected,...(id==='layout'?{layout:'Layout-B'}:id==='generation'?{generation:'G2'}:id==='direction'?{capability:'notify-only'}:{})};
 const checks=validateClaims(claims,identity),verified=phase>=2&&checks.valid;
 const temporary=verified&&phase>=3,completed=phase>=4&&temporary;
 const fail=id==='register'||id==='cleanup',cancel=id==='revoke',rollback=completed&&(fail||cancel);
 const published=completed&&!fail&&!cancel,cleanupUnknown=id==='cleanup'&&rollback;
 const states=handles.map((h,i)=>({h,state:!temporary?'not-started':phase===3?(i<2?'temporary':'pending'):published?'published':fail&&i===3?'failed':cleanupUnknown?'unconfirmed':'revoked'}));
 const active=published?'new':prior?'prior':'none';
 const complete=phase===5&&published&&id!=='request';
 return {claims,identity,prior,checks,verified,temporary,completed,rollback,published,cleanupUnknown,states,active,complete,requestEligible:phase===5&&published,registryCount:published||prior?1:0};
}
const badge=(text:string,tone='pending')=>`<span class="np-badge ${tone}">${text}</span>`;
const cell=(name:string,value:string,tone='pending')=>`<div class="np-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const result=(name:string,desc:string,tone='pending')=>`<div class="np-result ${tone}"><b>${name}</b><p>${desc}</p></div>`;
export function renderNixlCoverage(id:string,phase:number){
 const s=coverageState(id,phase),checks=s.checks,known=phase>=1,verify=phase>=2,final=phase===5;
 const check=(title:string,ok:boolean)=>cell(title,verify?(ok?'✓ 通过':'× 拒绝'):'待核对',verify?(ok?'green':'red'):'pending');
 return `<div class="np-board" data-case="${id}" data-verified="${s.verified}" data-published="${s.published}" data-rollback="${s.rollback}" data-cleanup-unknown="${s.cleanupUnknown}" data-registry="${s.registryCount}" data-active="${s.active}" data-request-complete="${s.complete}" data-request-eligible="${s.requestEligible}">
 <h4>01 · 目标 D 需要完整逻辑层集合，不按通知数猜测</h4><div class="np-target"><header><b>目标逻辑层（合成 L0–L7）</b>${badge('预期每层 stage 所有权恰好一次','blue')}</header><div class="np-layer-strip">${requiredLayers.map(x=>`<div class="blue"><small>目标层</small><b>${x}</b></div>`).join('')}</div><div class="np-identity">${cell('期望对端 generation',expected.generation,'teal')}${cell('布局/缓存身份',expected.layout,'teal')}${cell('期望能力',expected.capability,'teal')}</div></div>
 <h4>02 · 收齐两 stage 的多 rank 声明，再检查 stage 所有权</h4><div class="np-stages">${['α','β'].map((stage,ix)=>`<div class="np-stage ${ix?'np-beta':'np-alpha'}"><header><b>合成组件 ${stage}</b>${badge(known?'metadata 收齐':'等待 metadata',known?'blue':'pending')}</header>${s.claims.filter(c=>c.stage===stage).map(c=>`<div class="np-rank"><header><b>${c.rank} · 层集合</b><small>${known?c.layers.length+'逻辑层':'未收齐'}</small></header><div class="np-layer-strip">${requiredLayers.map(x=>`<div class="${known&&c.layers.includes(x)?ix?'amber':'blue':'pending'}" data-claim="${known&&c.layers.includes(x)?x:''}"><small>${x}</small><b>${known&&c.layers.includes(x)?'✓':'—'}</b></div>`).join('')}</div><div class="np-sender"><small>声明 sender 集合</small><b>${known?'{'+c.senders.join(', ')+'}':'待收集'}</b></div></div>`).join('')}</div>`).join('')}</div>
 <p class="np-muted">每个 rank 展示的是逻辑层声明与 sender 集合，不是GPU层权重或真实拓扑；同 stage 多 rank 应一致，并非把每rank、K/V region 或 cache group 部分分别算作多个逻辑所有者。</p>
 <h4>03 · 独立门禁：同 stage 一致 + 跨 stage 恰好一次 + 对端身份</h4><div class="np-coverage">${requiredLayers.map(x=>{const n=checks.counts[x];return `<div data-layer="${x}" data-count="${verify?n:''}" class="${verify?n===1?'green':'red':'pending'}"><small>${x}</small><b>${verify?n:'?'}</b><span>${verify?n===1?'恰一次':n===0?'缺失':'重复':'待核对'}</span></div>`}).join('')}</div>
 <p class="np-muted">计数对每stage的代表声明计一次；只有rank/sender一致、metadata齐备及其他身份门通过才是有效所有权。颜色和数字不会替代这些门。</p>
 <div class="np-checks">${check('metadata完整',checks.metadata)}${check('同 stage 层集合一致',checks.rankLayers)}${check('同 stage sender 一致',checks.senderSets)}${check('目标层恰好一次',checks.coverage)}${check('身份/能力独立核验',checks.identityOK)}${check('联合准入',checks.valid)}</div>
 <div class="np-identity">${cell('本次 generation',known?s.identity.generation:'待收齐',verify&&s.identity.generation!==expected.generation?'red':'blue')}${cell('本次布局身份',known?s.identity.layout:'待收齐',verify&&s.identity.layout!==expected.layout?'red':'blue')}${cell('本次声明能力',known?s.identity.capability:'待收齐',verify&&s.identity.capability!==expected.capability?'red':'blue')}</div>
 ${result(verify?checks.valid?'允许进入临时登记（仍未发布）':'联合门拒绝：不得开始 native 登记':'等待全部 metadata',verify&&!checks.valid?'即使层计数全部为1，也不能绕过rank、sender或身份/能力。':'本教学用布尔与集合证据，不触发真实服务握手。',verify?(checks.valid?'green':'red'):'pending')}
 <h4>04 · 临时登记回执与唯一公开目录分离（教学事务）</h4><div class="np-transaction"><div class="np-tmp"><header><b>临时登记 receipts</b>${badge(s.published?'全部成功':s.rollback?'已进入撤销':s.temporary?'尚未发布':'未开始',s.rollback?'red':s.temporary?'amber':'pending')}</header><div class="np-handles">${s.states.map(({h,state})=>`<div class="${state==='published'?'green':state==='temporary'?'amber':['failed','revoked','unconfirmed'].includes(state)?'red':'pending'}" data-receipt="${h}" data-state="${state}"><small>${h}</small><b>${({published:'成功',temporary:'临时成功',pending:'待登记','not-started':'未开始',failed:'失败',revoked:'已撤销',unconfirmed:'回执未知'} as Record<string,string>)[state]}</b></div>`).join('')}</div></div><div class="np-arrow">→</div><div class="np-public"><header><b>对外可见 peer 目录</b>${badge(String(s.registryCount)+' 条',s.registryCount?'green':'pending')}</header>${s.published?cell('原子发布的新条目','G1 / Layout-A / transfer','green'):s.prior?cell('原合格条目不被改写','G1 / Layout-A / transfer','teal'):cell('公开目录','∅ · 0 条','pending')}<p>${s.prior?'旧记录存在 ≠ 新身份具备权限。':'未全量成功前，不公开部分 sender/拓扑。'}</p></div></div>
 ${s.cleanupUnknown?result('撤销回执未知：隔离实验对象','不发布、不自动重试、不宣称资源清偿；故障恢复需要独立证据。','red'):s.rollback?result(id==='revoke'?'发布前取消：撤销全部临时成功登记':'最后一项登记失败：撤销前三项成功登记','教学假设收到撤销完成收据；公开目录保持0。候选 ExitStack 清理语义不等于所有 native 回连一定成功。','red'):s.published?result('全量回执齐备 → 一次性发布','此时才允许利用该已验证 peer 身份评估请求。此教学发布不是 vLLM 实际运行。','green'):''}
 <h4>05 · 请求层验收独立于 peer 记录</h4><div class="np-finish">${cell('配对 / 目录',final?s.requestEligible?'当前身份准入':'拒绝当前请求':'待核对',final?(s.requestEligible?'green':'red'):'pending')}${cell('完整 KV 合同',final?s.requestEligible&&id!=='request'?'教学收据齐全':'未核实':'待核对',final?(s.complete?'green':'red'):'pending')}${cell('完整请求终态',final?s.complete?'教学完整':'不申报成功':'待核对',final?(s.complete?'green':'red'):'pending')}</div>
 ${result(final?s.complete?'教学正控：通过全部独立门':'不宣称请求成功': '等待最终验收',final&&s.complete?'假设完整请求内容及终态有独立收据，不用通知/HTTP状态替代；无真实服务测试。':final?'已登记peer、sender数量或完成通知不能证明语义正确；身份变化和回连能力仍需另验。':'目录发布只是配对准入，不等于请求已完成。',final?(s.complete?'green':'red'):'pending')}
 </div>`;
}
