/** Pure teaching predicates and set receipts, no transport or resource operations. */
export const hostScenes=[
{id:'route',title:'① P→D device / 本地host接收能力',phases:['P端KV与两种目标','登记独立pool身份','manager布局门','receiver协议/TP门','选目标或拒绝host','设备恢复后才Decode']},
{id:'drain',title:'② 正确世代的rank确认，而非ACK个数',phases:['自有合成槽与请求','待确认rank集合','请求逻辑结束','核对世代与收到ACK','确认集合差集','释放或仍隔离']},
{id:'evidence',title:'③ 证据窗口：Mooncake候选与NIXL不可混用',phases:['正式/开放候选','初稿CPU','最新9个CPU','旧同机custom engine','NIXL独立对照','真实设备仍未知']}
] as const;
export const routeCases=[
{id:'host',label:'正控：host能力合同齐全',missing:[],device:true,restored:true},
{id:'pending',label:'host准入，但D设备暂不可恢复',missing:[],device:true,restored:false},
{id:'tv1',label:'tv1：旧协议未登记host能力',missing:['tv2'],device:true,restored:false},
{id:'tp',label:'attention TP不同：拒绝host',missing:['同attention TP'],device:true,restored:false},
{id:'unknown',label:'未知Prefill身份：拒绝host，device也未知',missing:['已知Prefill'],device:false,restored:false},
{id:'deferred',label:'deferred release缺失：拒绝host',missing:['deferred release'],device:true,restored:false},
{id:'layout',label:'state/page-row/staging/DCP/MLA布局排除',missing:['无state/page-row','无staging','无DCP/MLA'],device:false,restored:false},
{id:'pointers',label:'host登记信息缺失：拒绝host',missing:['host登记'],device:false,restored:false},
{id:'ascend',label:'旧Ascend子类：不扩大tv2，普通device合同独立',missing:['tv2','host登记'],device:true,restored:false}
] as const;
type RouteCase=typeof routeCases[number];
export function route(c:RouteCase){const host=c.missing.length===0;return{host,target:host?'host':c.device?'device':'unknown',decoded:host?c.restored:false,deviceEligible:c.device}}
export const drainCases=[
{id:'wrong',label:'need{1} / ACK{0}：数量相等仍拒绝',received:[0],epoch:true,identity:true},
{id:'correct',label:'need{1} / ACK{1}：当前世代身份满足',received:[1],epoch:true,identity:true},
{id:'old',label:'ACK rank正确但旧世代：不计',received:[1],epoch:false,identity:true},
{id:'identity',label:'ACK rank正确但身份不符：不计',received:[1],epoch:true,identity:false},
{id:'none',label:'未确认或清空记录：仍隔离',received:[],epoch:true,identity:true},
{id:'extra',label:'ACK含无关rank与正确rank：覆盖目标才可结算',received:[0,1],epoch:true,identity:true}
] as const;
type DrainCase=typeof drainCases[number];
export function drain(c:DrainCase){const need=[1],valid=c.epoch&&c.identity?[...c.received]:[],missing=need.filter(x=>!valid.includes(x as 0|1)),released=missing.length===0;return{need,valid,missing,released,countOk:c.received.length>=need.length,slotsReleased:released?2:1}}
export const evidenceCases=[{id:'windows',label:'作者与独立证据窗口，不合并'}] as const;
const cell=(title:string,txt:string,tone='pending')=>`<div class="mh-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="mh-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="mh-badge ${tone}">${txt}</span>`;
const requirements=['host登记','deferred release','无state/page-row','无staging','无DCP/MLA','已知Prefill','tv2','同attention TP'];
function renderRoute(c:RouteCase,p:number){const a=route(c);return `<div data-case="${c.id}" data-host="${a.host}" data-target="${a.target}" data-restored="${a.decoded}">
 <h4>01 · 自有合成请求 R17 · P端GPU已计算的两页KV</h4><div class="mh-pool"><header><b>P · GPU KV</b>${pill('阶段已算完','blue')}</header><div class="mh-pods">${['P:K0','P:V0','P:K1','P:V1'].map(x=>pill(x,'blue')).join('')}</div></div>
 <div class="mh-two"><div class="mh-pool"><header><b>D · device池</b>${pill('device目标','blue')}</header><div class="mh-pods">${['D:K0','D:V0','D:K1','D:V1'].map(x=>pill(x,p>=4&&a.target==='device'||p>=5&&a.decoded?'teal':'pending')).join('')}</div><p>${p>=4&&a.target==='device'?'仅独立确认device资格的教学路线，实际完成未测。':p>=5&&a.decoded?'教学恢复到device对象。':'设备容量与真实数据完整性需另验。'}</p></div><div class="mh-pool"><header><b>D · 本地host retraction池</b>${pill('非共享L3','amber')}</header><div class="mh-pods">${['H:K0','H:V0','H:K1','H:V1'].map(x=>pill(x,p>=4&&a.host?'amber':'pending')).join('')}</div><p>host/device同槽编号也不是同一个地址域。host只是接收和恢复路径，不在CPU执行Decode。</p></div></div>
 <h4>02 · 固定8f8bde3 Open候选能力合同（不提供启动配置）</h4><div class="mh-two">${[requirements.slice(0,5),requirements.slice(5)].map((list,i)=>`<div class="mh-pool"><header><b>${i?'Receiver':'Manager'}</b></header><div class="mh-gates">${list.map(x=>`<div class="${p>=2+i?(c.missing as readonly string[]).includes(x)?'red':'green':'pending'}"><b>${x}</b><small>${p>=2+i?(c.missing as readonly string[]).includes(x)?'不满足':'教学满足':'待核对'}</small></div>`).join('')}</div></div>`).join('')}</div>
 ${result(p>=4?a.host?'仅host能力门通过':a.device?'host拒绝，独立device资格可选':'host拒绝；device资格也未证明':'等待全部合同','tv1不暴露host，旧Ascend子类未扩大tv2；普通DEVICE发送保留旧接口语义，不强行加新参数。没有Ascend/H20实测，也不保证任一异构device配置都可用。',p>=4?a.host?'green':'red':'pending')}
 <h4>03 · 接收目标与恢复分开</h4><div class="mh-flow"><div class="blue"><b>Prefill KV</b><small>P device</small></div><span>→</span><div class="${p>=4?a.host?'amber':a.device?'teal':'red':'pending'}"><b>${p>=4?a.host?'D host':a.device?'D device':'不准入':'待选择'}</b><small>${p>=4?a.host?'独立host对象':'独立资格':'?'}</small></div><span>→</span><div class="${p>=5&&a.decoded?'green':'pending'}"><b>D device</b><small>${p>=5?a.host?a.decoded?'教学恢复完成':'等待设备容量':'独立完整性待验':'未恢复'}</small></div></div>
 ${result(p>=5?a.decoded?'教学恢复后可以进入Decode资格检查':a.host?'仍在host等待，不执行CPU Decode':'device路线须独立验收':'接收完成≠可Decode','正式v1.0.1先行控制默认禁用，#62634仍Open。字段、host池与真实传输完成及合格容量是独立证据；不运行任何真实传输/恢复。','amber')}</div>`;}
function renderDrain(c:DrainCase,p:number){const a=drain(c),set=(x:readonly number[])=>'{'+x.join(',')+'}';
 return `<div data-case="${c.id}" data-released="${a.released}" data-count="${a.countOk}" data-slots="${a.slotsReleased}">
 <h4>01 · 两份独立教学待释放槽：R18/H0、R17/H1（非真实请求或触发）</h4><div class="mh-two"><div class="mh-pool"><header><b>H0 · 独立对象</b>${pill(p>=4?'已有独立正确确认':'待结算','green')}</header><div class="mh-pods">${pill('H0.K / H0.V',p>=5?'green':'amber')}${pill(p>=5?'可结算':'仍占用','pending')}</div></div><div class="mh-pool"><header><b>H1 · R17</b>${pill(p>=2?'业务结束':'待处理','amber')}</header><div class="mh-pods">${pill('H1.K / H1.V',p>=5&&a.released?'green':'amber')}${pill(p>=5&&a.released?'确认满足':'仍隔离',p>=5&&a.released?'green':'red')}</div></div></div>
 <h4>02 · 资源拥有者的rank集合与当前世代收据（教学）</h4><div class="mh-two"><div class="mh-pool"><header><b>本世代 need</b>${pill(p>=1?set(a.need):'?','blue')}</header><div class="mh-pods">${pill('rank1 · g2 · R17','amber')}</div></div><div class="mh-pool"><header><b>收到 ACK</b>${pill(p>=3?set(c.received):'?','blue')}</header><div class="mh-pods">${c.received.map(n=>pill('rank'+n+' · '+(c.epoch?'g2':'g1')+' · '+(c.identity?'R17':'其他身份'),p>=3&&c.epoch&&c.identity&&n===1?'green':'red')).join('')||pill('未确认','red')}</div></div></div>
 <div class="mh-two">${cell('简单数量规则（错误负控）',p>=3?a.countOk?'数量满足':'数量不足':'待收到',p>=3&&a.countOk?'amber':'pending')}${cell('身份/世代过滤后有效ACK',p>=4?set(a.valid):'?',p>=4?'blue':'pending')}</div>
 ${result(p>=4?'need − validACK = '+set(a.missing):'必须核对所有待确认rank',a.released?'此教学收据集合完整；真实远端确已结束仍取决于ACK及传输生命周期证据。':'数量相同或tracker清零不能代替具体rank和当前世代确认；未知身份按保守集合处理。',p>=4?a.released?'green':'red':'pending')}
 ${result(p>=5?'仅可结算 '+a.slotsReleased+' / 2 教学槽':'等待独立结算',a.released?'这里只是数学门满足，非远端实际停写或物理已释放。':'缺少正确确认，H1仍隔离；无host deadline释放口径，任意时间或清tracker都不能增加确认。退出请求不等于物理安全。',p>=5?a.released?'green':'red':'pending')}
 <p>固定候选对实际成功返回发送rank集合和abort generation做保护；成功返回不证明所有网络送达可能性。不得由ACK个数、device路径deadline或日志推断实际远端停写；候选HOST未收到确认可能长时间占用。纯集合算术，不执行网络、真实资源或故障。</p></div>`;}
function renderEvidence(p:number){const rows=[['初稿CPU','145 = 6新单测 + 24 batching +115 wire','不是最新完整套件'],['8f8bde3作者最新','9/9新CPU测试','没有真实Mooncake设备和网络'],['pre-rebase同机custom engine','8/8请求，256/256输出匹配','非真实Mooncake跨节点；未当前候选重跑'],['#51559 独立NIXL H20 loopback','8K/C8 TTFT2.64→5.66s ≈2.14×','NIXL，不是本候选'],['#51559 独立NIXL H20 loopback','32K/C16 TTFT20.1→45.0s ≈2.24×','真实设备作者但TCP loopback，非RDMA'],['#51559 独立NIXL H20 loopback','32K/C32 TTFT43.9→95.7s ≈2.18×','三组作者请求成功仍host慢']];
 return `<div data-case="windows"><h4>作者观测 · 不同版本/后端/实验窗口</h4><div class="mh-evidence">${rows.map((r,i)=>`<div class="mh-pool ${p===Math.min(i+1,4)?'blue':''}"><header><b>${r[0]}</b></header><b>${r[1]}</b><p>${r[2]}</p></div>`).join('')}</div>${result('正式v1.0.1 / #62634 Open / #53164关闭未合并','初稿与最新测试、NIXL独立候选不可混作Mooncake当前性能；NullTransport不是实际字节传输或真实网卡替代验证。未证明真实Mooncake多节点、H20/910、完整客户端终态、合格容量或物理恢复。','amber')}</div>`;}
export function renderMooncakeHost(scene:string,id:string,p:number){return scene==='drain'?renderDrain(drainCases.find(c=>c.id===id)??drainCases[0],p):scene==='evidence'?renderEvidence(p):renderRoute(routeCases.find(c=>c.id===id)??routeCases[0],p)}
