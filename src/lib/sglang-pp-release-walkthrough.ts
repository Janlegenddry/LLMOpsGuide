/** Fixed v1.0.1 pure decision and requested-abort methods, re-expressed for
 * synthetic PP0/PP1/PP2 room snapshots; no transfer, collectives or release calls. */
type Status='Failed'|'Bootstrapping'|'WaitingForInput'|'Transferring'|'Success';
type StageStatus=Status|null;
const order:Record<Status,number>={Failed:0,Bootstrapping:1,WaitingForInput:2,Transferring:3,Success:4};
export const ppReleaseScenes=[
 {id:'consensus',title:'① PP0正式判决：终态、held、committed',phases:['固定room与各stage状态','PP0收齐状态（missing门）','非终态先等待','检查全成功或已提交房间','held门与统一结果','逐stage转发，进入局部处理']},
 {id:'abort',title:'② #51720 失败分类：全failed请求取消才成立',phases:['固定终态失败room','每failed stage的abort标记','成功stage不制造失败','PP0全failed分类','attention CP/TP MIN与真实error优先','请求终态与资源回收仍独立']},
 {id:'drain',title:'③ 有界drain：逻辑判决不等于物理传输结束',phases:['统一Failed，局部资源仍占用','检查sender与awaits_dequeued_chunk','进入有界等待或排除','模拟完成/超时/未知settle分支','释放deferred frees与request rows','区分逻辑释放与物理安全']}
] as const;
export const consensusCases=[
 {id:'missing',label:'缺PP1状态：Bootstrapping',statuses:['Failed',null,'Success'],held:[0,0,0],committed:false},
 {id:'pending',label:'Failed + Transferring：仍等待',statuses:['Failed','Transferring','Success'],held:[0,0,0],committed:false},
 {id:'success-held',label:'全Success且任一held：仍等待',statuses:['Success','Success','Success'],held:[0,1,0],committed:false},
 {id:'committed-held',label:'已commit/awaits_release：Failed + Success held仍等待',statuses:['Failed','Success','Success'],held:[0,1,0],committed:true},
 {id:'uncommitted-held',label:'未commit全终态失败：held不无条件阻塞Failed',statuses:['Failed','Success','Success'],held:[0,1,0],committed:false},
 {id:'clear-failed',label:'已commit、全终态、held清空：Failed',statuses:['Failed','Success','Success'],held:[0,0,0],committed:true},
 {id:'clear-success',label:'全Success、held清空：Success',statuses:['Success','Success','Success'],held:[0,0,0],committed:false}
] as const;
export type ConsensusCase=typeof consensusCases[number];
export function ppDecision(statuses:readonly StageStatus[],held:readonly number[],awaitsRelease:boolean){
 if(statuses.some(x=>x===null))return{result:'Bootstrapping' as Status,gate:'missing'};
 const known=statuses as readonly Status[],pending=known.filter(s=>s!=='Success'&&s!=='Failed');
 const min=(s:readonly Status[])=>[...s].sort((a,b)=>order[a]-order[b])[0];
 if(pending.length)return{result:min(pending),gate:'pending'};
 const base=min(known);
 if((base==='Success'||awaitsRelease)&&held.some(Boolean))return{result:'Transferring' as Status,gate:'held'};
 return{result:base,gate:'terminal'};
}
export const abortCases=[
 {id:'all-abort',label:'所有Failed stage都有requested abort',statuses:['Failed','Failed','Success'],aborts:[1,1,0],localError:false},
 {id:'real-error',label:'一个Failed stage为真实error（abort旗标0）',statuses:['Failed','Failed','Success'],aborts:[1,0,0],localError:false},
 {id:'neutral',label:'一个Failed已abort，两个Success不影响全failed分类',statuses:['Failed','Success','Success'],aborts:[1,0,0],localError:false},
 {id:'cp-error',label:'PP分类为abort，但另一个attention CP/TP rank真实error',statuses:['Failed','Failed','Success'],aborts:[1,1,0],localError:true}
] as const;
export type AbortCase=typeof abortCases[number];
export function abortDecision(c:AbortCase){
 const pp=c.statuses.every((s,i)=>s!=='Failed'||c.aborts[i]===1);
 // Actual 0/1 MIN input: nonfailed rank or requested abort = 1; actual error = 0.
 const cp=c.localError?0:1,ppValue=pp?1:0,final=Math.min(ppValue,cp)===1;
 return{pp,ppValue,cp,final};
}
export const drainCases=[
 {id:'drained',label:'有界等待内，局部worker完成chunk'},
 {id:'timeout',label:'等待超时，chunk仍在flight（风险反例）'},
 {id:'poison',label:'backend未settle/poisoned：不进入该等待，物理未知'},
 {id:'fake',label:'fake sender无队列（范围控制）'}
] as const;
export function drainState(id:string,p:number){
 const waits=id==='drained'||id==='timeout',fake=id==='fake',poison=id==='poison';
 const released=p>=4,physical=id==='drained'&&p>=3?'drained':fake?'no-queue':poison?'unknown':'in-flight',warn=id==='timeout'&&p>=3;
 return{waits,fake,poison,released,physical,warn,unsafe:released&&(physical==='in-flight'||physical==='unknown')};
}
const cell=(name:string,value:string,tone='pending')=>`<div class="pr-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="pr-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="pr-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
const tone=(s:StageStatus)=>s===null?'pending':s==='Failed'?'red':s==='Success'?'green':'amber';
function renderConsensus(c:ConsensusCase,p:number){
 const d=ppDecision(c.statuses,c.held,c.committed),known=p>=1,ready=p>=5,terminal=d.result==='Failed'||d.result==='Success';
 return `<div class="pr-consensus" data-case="${c.id}" data-result="${d.result}" data-gate="${d.gate}" data-forwarded="${ready}" data-terminal="${ready&&terminal}">
 <h4>01 · 同一合成room · 三个stage各自状态与资源标记</h4><div class="pr-identity">${cell('room','R 教学房间','blue')}${cell('stage0 committed / awaits_release',c.committed?'true · 已提交待释放':'false · 未进入此保护分支',c.committed?'amber':'pending')}${cell('当前局部判决入口','poll_pp_release · PP0','blue')}</div>
 <p class="pr-muted">下方PP0/PP1/PP2是教学扩展快照（PP2取成功中性stage）；原固定AST fixture实际验证PP2的两stage七种状态，不执行三stage通信。held是room的同步旗标，不是剩余字节或chunk数量；deferred allocation清理键仍在时，即使计数0也可能held。</p>
 <div class="pr-lanes">${c.statuses.map((s,i)=>`<div class="pr-stage" data-stage="${i}"><header><b>PP${i} · 本地观察</b>${badge(i===0?'收集/判决':'转发接收','blue')}</header><div class="pr-stage-ledger">${cell('room本地状态',known?s??'missing':'待收集',known?tone(s):'pending')}${cell('held旗标',known?String(c.held[i]):'?',known&&c.held[i]?'amber':'pending')}${cell('资源对象',known&&c.held[i]?'KV页 + metadata仍held':'KV页 / metadata · 待共同处理',known&&c.held[i]?'amber':'pending')}</div><div class="pr-resource"><span>KV${i}a</span><span>KV${i}b</span><span>meta${i}</span><span class="${known&&c.held[i]?'amber':'pending'}">${ready&&terminal?'仅可进入局部处理':'不宣布回收'}</span></div></div>`).join('')}</div>
 <h4>02 · 正式 v1.0.1 PP0 优先级顺序（局部函数）</h4><div class="pr-rules">${[{id:'missing',text:'任一状态缺失',desc:'直接 Bootstrapping，不进终态判断'},{id:'pending',text:'收齐但有非终态',desc:'min(pending)，Failed不能覆盖Transferring'},{id:'held',text:'全终态；(全Success 或 awaits_release) 且 any held',desc:'继续 Transferring；包含已commit Failed+Success held'},{id:'terminal',text:'其他情况',desc:'min(statuses)：Failed优先，否则Success'}].map((g,i)=>`<div class="${d.gate===g.id&&p>=Math.min(4,i+1)?'blue':'pending'}" data-rule="${g.id}" data-hit="${d.gate===g.id&&p>=Math.min(4,i+1)}"><b>${i+1} · ${g.text}</b><small>${g.desc}</small></div>`).join('')}</div>
 ${result(p>=4?'PP0 计算结果：'+d.result:'等待按顺序判决',p>=4?(terminal?'仅逻辑终态，失败回收仍有本地drain等处理。':'不进入终态释放，保留房间资源；不是服务错误或物理传输已结束。'):'首先检查missing和pending，再检查终态held条件。',p>=4?(terminal?(d.result==='Success'?'green':'red'):'amber'):'pending')}
 <div class="pr-propagation">${[0,1,2].map((i)=>`<div class="${ready?tone(d.result):'pending'}"><b>PP${i}</b><small>${ready?d.result:'待判决'}</small></div>`).join('<span>→</span>')}</div>
 <p class="pr-muted">正式路径PP0收集及判决后，在attention CP/TP归并并逐级转发；这是控制面判决示意，没有执行真实collective。终态进入各stage局部处理不等价其原有物理传输、安全或业务请求恢复。历史#47618图仅描述当时全Success+held情形，正式版还保护已commit / awaits_release的Failed房间。</p>
 </div>`;
}
function renderAbort(c:AbortCase,p:number){
 const s=abortDecision(c),known=p>=1;
 return `<div class="pr-abort" data-case="${c.id}" data-pp="${s.pp}" data-final="${s.final}">
 <h4>01 · 仅在已有Failed终态时做 requested-abort 分类</h4>
 <div class="pr-lanes">${c.statuses.map((st,i)=>`<div class="pr-stage"><header><b>PP${i}</b>${badge(st,tone(st))}</header><div class="pr-stage-ledger">${cell('终态',st,tone(st))}${cell('requested_abort旗标',known?String(c.aborts[i]):'?',known?c.aborts[i]?'amber':st==='Failed'?'red':'pending':'pending')}${cell('对全failed分类的贡献',known?st==='Failed'?(c.aborts[i]===1?'requested abort':'真实error'):'非Failed · 中性':'待核对',known&&st==='Failed'&&c.aborts[i]!==1?'red':'pending')}</div></div>`).join('')}</div>
 ${result(p>=3?'PP0：'+(s.pp?'every Failed有abort旗标':'任一Failed无abort旗标'):'等待分类','固定v1.0.1 _failed_by_requested_abort_pp只检查所有Failed；非Failed不否决。旗标先于Failed在同一有序channel发布。',p>=3?(s.pp?'green':'red'):'pending')}
 <h4>02 · attention CP/TP的独立错误分类归并（逻辑示意）</h4><div class="pr-two">${cell('PP0失败分类flag（0/1）',p>=3?String(s.ppValue):'?',s.pp?'amber':'red')}${cell('另一rank 本地证据',p>=4?c.localError?'0 · 真实error':'1 · 非失败中性':'?',p>=4&&c.localError?'red':'pending')}</div>
 <div class="pr-formula"><b>error = 0；requested abort / 非失败中性 = 1</b><small>固定源码把本地非失败或requested abort设1、真实失败原因设0；先attention TP，再CP MIN。这里仅展示布尔算术，不执行collective。</small></div>
 ${result(p>=4?s.final?'一致分类：requested abort':'一致分类：transfer error':'等待CP/TP共识',p>=5?'正式handler还检查已abort的请求：未abort错误走HTTP500和transfer-failed计数；已abort保留/构造终态。不能把主动取消与真实错误混到同一个分母，也不证明所有bootstrap错误都已解决。':'这不等价页或物理chunk已经释放。',p>=4?(s.final?'green':'red'):'pending')}
 </div>`;
}
function renderDrain(id:string,p:number){
 const s=drainState(id,p);
 return `<div class="pr-drain" data-case="${id}" data-waits="${s.waits}" data-physical="${s.physical}" data-released="${s.released}" data-warning="${s.warn}" data-unsafe="${s.unsafe}">
 <h4>01 · 逻辑 Failed 后，本地资源处理还有独立分支</h4><div class="pr-identity">${cell('PP0统一判决','Failed','red')}${cell('本地sender',s.fake?'fake（无排队chunk）':'CommonKVSender（教学）',s.fake?'pending':'blue')}${cell('awaits_dequeued_chunk',p>=1?s.poison?'false（poisoned排除）':s.fake?'不适用':s.waits?'最初true':'false':'待核对','amber')}</div>
 <div class="pr-flow"><div><b>房间控制面</b><small>统一 Failed</small></div><span>→</span><div class="${p>=2?'amber':'pending'}"><b>_wait_sends_drained</b><small>${p>=2?s.waits?'有界等待（pass共享预算）':s.poison?'未settle排除，不等待':'fake不入等待':'待检查'}</small></div><span>→</span><div class="${s.released?s.unsafe?'red':'green':'pending'}"><b>释放deferred frees / request rows</b><small>${s.released?'教学代码路径已进入':'尚未进入'}</small></div></div>
 <h4>02 · 局部物理证据与释放标记分开</h4><div class="pr-physical"><div><header><b>本地chunk状态</b>${badge(s.physical==='drained'?'已报告drain':s.physical==='no-queue'?'fake无排队':s.physical==='unknown'?'物理未知':'仍in flight',s.physical==='drained'||s.physical==='no-queue'?'green':'red')}</header><div class="pr-resource"><span class="${s.physical==='drained'||s.physical==='no-queue'?'green':s.physical==='unknown'?'pending':'amber'}">chunk C</span><span class="${s.physical==='drained'?'green':'pending'}">${s.physical==='drained'?'报告结束':'不推断传输结束'}</span></div></div><div><header><b>本地资源处理标记</b>${badge(s.released?'进入释放':'仍占用',s.released?s.unsafe?'red':'green':'amber')}</header><div class="pr-resource"><span class="${s.released?'pending':'amber'}">KV rows</span><span class="${s.released?'pending':'amber'}">metadata</span><span class="${s.released?s.unsafe?'red':'green':'amber'}">${s.released?'调用释放路径':'暂未处理'}</span></div></div></div>
 ${s.warn?result('超时日志可能明确显示 freeing its rows with a chunk still in flight','这是固定tag真实代码分支文字；教学模拟到达预算边界而chunk仍在途，后续函数仍执行 deferred frees / request_retirer.release。不运行真实故障/传输、不提供超时配置。','red'):s.poison&&p>=2?result('未settle的poisoned room不计awaits_dequeued_chunk','不等待不代表物理传输结束或安全；本页不执行任何后端或释放。','red'):p>=3&&s.physical==='drained'?result('局部worker报告结束，等待可退出','此处只是教学收据，不等同所有stage、后端、权重或真实资源安全复用已证明。','green'):''}
 ${result(p>=4?s.unsafe?'逻辑回收路径不代表物理安全':'进入局部处理；物理证据仍需与实际场景匹配':'有界等待是独立局部保护','统一Success/Failed、held、局部drain和页面代次是不同账本。真实后端超时、仍在途访问及跨stage安全需独立证据，不能由共识推出永不在途释放。',p>=4&&s.unsafe?'red':'blue')}
 </div>`;
}
export function renderPPRelease(scene:string,id:string,phase:number){return scene==='abort'?renderAbort(abortCases.find(c=>c.id===id)??abortCases[0],phase):scene==='drain'?renderDrain(id,phase):renderConsensus(consensusCases.find(c=>c.id===id)??consensusCases[0],phase)}
