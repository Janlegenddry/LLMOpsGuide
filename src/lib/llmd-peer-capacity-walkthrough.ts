/** Own CPU arithmetic and schematic queue states, separate from author CPU simulator measurements.
 * No llm-d import, real routing, workloads, GPU or service calls. */
export const peerScenes=[
 {id:'priority',title:'① #4416 谁先走：peer demand / 优先级带',phases:['两个Router独立 split ingress','交换各band需求','高带queued与尚未placed','低带ceiling暂归零','高带需求消失及等待窗口','作者两种ceiling分组结果']},
 {id:'capacity',title:'② #4462 有没有槽：pending跨Router可见性',phases:['共享120槽的局部观察','A dispatch 尚未placement','B接收（或错过）peer快照','独立计算 B 的剩余槽','后续placement与快照替换','作者匹配render延迟的503对照']}
] as const;
export const priorityCases=[{id:'hold',label:'split：peer demand holdback启用'},{id:'off',label:'split：无holdback策略'},{id:'tiered',label:'tiered ceiling已有保护（作者另一实验臂）'}] as const;
export const capacityCases=[
 {id:'unseen',label:'A已dispatch但B尚未看到pending'},
 {id:'fresh',label:'B看到新鲜peer pending=1'},
 {id:'stale',label:'局部快照年龄超过5 sync intervals'},
 {id:'zero',label:'新鲜快照 pending=0（正常派发负控）'},
 {id:'own',label:'B已有本地pending=1'},
 {id:'full',label:'真实placed=120（即使peer过期仍饱和）'},
 {id:'bound',label:'教学计数超上限：peer pending 1000，按120约束'}
] as const;
export const priorityEvidence=[
 {id:'one',label:'1 Router / 全ceiling 1.0',share:100,high:.57,low:130},
 {id:'off',label:'2 Router 无策略 / 全ceiling 1.0',share:72,high:79,low:5},
 {id:'hold',label:'2 Router 有策略 / 全ceiling 1.0',share:100,high:.55,low:129}
] as const;
export const reservationEvidence=[
 {render:50,before:95,after:22,highBefore:.57,highAfter:.58,lowBefore:106,lowAfter:126},
 {render:370,before:39,after:.7,highBefore:.59,highAfter:.63,lowBefore:137,lowAfter:146}
] as const;
export const capacity=120;
export function freeSlots(placed:number,local:number,remote:number,age:number){const effective=age<=5?Math.min(capacity,Math.max(0,remote)):0;return{effective,free:Math.max(0,capacity-placed-local-effective)};}
export function capacityState(id:string){
 const placed=id==='full'?120:id==='bound'?0:119,local=id==='own'?1:0,remote=['fresh','stale'].includes(id)?1:id==='bound'?1000:0,age=id==='stale'||id==='full'?6:1;
 const actualA=['unseen','fresh','stale'].includes(id)?1:0;
 const {effective,free}=freeSlots(placed,local,remote,age);
 return{placed,local,remote,age,actualA,effective,free,collision:actualA===1&&free>0};
}
export function priorityState(id:string,phase:number){
 const enabled=id!=='off',tiered=id==='tiered',queued=phase<=1?2:phase===2?0:0,pending=phase===2||phase===3?1:0;
 // One schematic queued pair initially; phase2 H1 placed while H2 dispatches,
 // then H2 pending. This is an object illustration, not real scheduling.
 const peerDemand=queued+pending;
 const cooldown=enabled&&phase===4;
 const lowDelegate=tiered?.875:1,highDelegate=tiered?.9375:1;
 const lowHold=enabled&&(phase>=1&&phase<=3&&peerDemand>0||cooldown);
 return{enabled,tiered,queued,pending,peerDemand,cooldown,lowDelegate,highDelegate,lowHold,low:lowHold?0:lowDelegate};
}
const quant=(n:number)=>n.toString();
const cell=(name:string,value:string,tone='pending')=>`<div class="lp-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="lp-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="lp-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
const request=(id:string,tone:string)=>`<div class="lp-request ${tone}"><b>${id}</b></div>`;
function renderPriority(id:string,p:number){
 const s=priorityState(id,p);
 return `<div class="lp-priority" data-case="${id}" data-low="${s.low}" data-queued="${s.queued}" data-pending="${s.pending}" data-peer-demand="${s.peerDemand}" data-hold="${s.lowHold}">
 <h4>01 · 两个独立Router的 split ingress（教学对象，不模拟实际调度速度）</h4>
 <div class="lp-router-pair"><div class="lp-router"><header><b>Router A · 高带 ingress</b>${badge('High','blue')}</header><div class="lp-lane"><small>高带本地队列</small><div class="lp-requests">${s.queued?request('H1','blue')+request('H2','blue'):'<span class="pending">∅ 队列为空</span>'}</div></div><div class="lp-lane"><small>已dispatch、尚未placed</small><div class="lp-requests">${s.pending?request('H2','amber'):'<span class="pending">∅ pending</span>'}</div></div><div class="lp-lane"><small>已placed（释放pending）</small><div class="lp-requests">${p>=2?request('H1','green'):''}${p>=4?request('H2','green'):''}</div></div></div>
 <div class="lp-router"><header><b>Router B · 低带 ingress</b>${badge('Low','amber')}</header><div class="lp-lane"><small>低带本地队列（对象仅示意）</small><div class="lp-requests">${request('L1','amber')+request('L2','amber')}</div></div><div class="lp-lane"><small>从peer看到高带需求</small><div class="lp-requests">${p===0?'<span class="pending">尚未同步</span>':badge('queued '+s.queued+' + pending '+s.pending+' = '+s.peerDemand,'blue')}</div></div><div class="lp-lane"><small>低带可用ceiling（不是实际已用槽）</small>${cell('delegate '+s.lowDelegate,quant(s.low),s.lowHold?'red':'green')}</div></div></div>
 <div class="lp-two">${cell('高带 ceiling 沿用delegate',quant(s.highDelegate),'blue')}${cell('低带 gate',s.lowHold?s.cooldown?'holdback · 恢复等待':'holdback · ceiling 0':'沿用delegate',s.lowHold?'red':'green')}</div>
 ${result(p>=4?p===4&&s.enabled?'高需求已消失，但另等两个同步间隔':'低带回到delegate，不是永久关闭':s.lowHold?'低带暂缓：高带queued或尚未placed仍构成需求':'当前未触发/未采用holdback',p===4?'仅教学表示恢复窗口；band demand与endpoint pending分别发布，作者实现额外等待两个sync intervals。':'每副本队列、queue caps及带内公平记账独立；这是优先带策略，不是全局原子预约也不计算剩余槽。',s.lowHold?'amber':'blue')}
 <h4>02 · 作者 #4416 CPU simulator 实测（split / 同全ceiling组）</h4><div class="lp-priority-evidence">${priorityEvidence.map(r=>`<div class="${id===r.id?'selected':''}"><header><b>${r.label}</b>${badge('作者 served / offered','blue')}</header><div class="lp-two">${cell('高带 served / offered',r.share+'%','blue')}${cell('高带 TTFT p50',quant(r.high)+'s','teal')}${cell('低带 TTFT p50',quant(r.low)+'s','amber')}</div><div class="lp-trend"><small>高带 / 低带 TTFT p50（同0–130s线性尺度）</small><div><span class="hi" style="width:${100*r.high/130}%"></span></div><div><span class="lo" style="width:${100*r.low/130}%"></span></div></div></div>`).join('')}</div>
 <div class="lp-two">${cell('两Router split 高带','72→100%，79→0.55s','green')}${cell('两Router split 低带','5→129s','amber')}</div>
 <div class="lp-result ${id==='tiered'?'green':'pending'}"><b>另一个独立 tiered ceiling 实验臂：高带均0.09s</b><p>0.9375 / 0.875的delegate已有保护；有无策略无高带TTFT p50收益，未证明低带改善。Shared ingress又是另一组高带TTFT p50 0.79→0.56s，不能与split收益相乘。</p></div>
 <p class="lp-muted">作者6个D共120槽、约1.2× offered/completed、split 60/40、20ms sync、3 seeds；这是真实公开CPU simulator作者数据，而非真实设备或用户服务。Poisson开放到达，窗口固定；高带优先以低带等待增加为代价。</p>
 </div>`;
}
function renderCapacity(id:string,p:number){
 const s=capacityState(id),show=p>=2,known=p>=3;
 const priorPlaced=s.placed,realA=p>=1?s.actualA:0;
 // Phase 4 explicitly illustrates later placement; previous observation is
 // retained as an earlier separate snapshot, not simultaneous double-accounting.
 const later=p>=4&&s.actualA>0,placed=later?Math.min(120,s.placed+1):s.placed,local=s.local;
 const visible=show?s.effective:0,counted=known?visible:0,actualUnplaced=later?0:realA;
 const displayRemote=later?0:counted,nowFree=Math.max(0,capacity-placed-local-displayRemote);
 return `<div class="lp-capacity" data-case="${id}" data-placed="${s.placed}" data-local="${s.local}" data-remote="${s.remote}" data-effective="${s.effective}" data-free="${s.free}" data-collision="${s.collision}" data-current-placed="${placed}" data-current-free="${nowFree}">
 <h4>01 · 局部观察：同一D池120个教学槽，不是实际GPU容量</h4><div class="lp-router-pair"><div class="lp-router"><header><b>Router A（实际本地状态）</b>${badge('独立 ingress','blue')}</header><div class="lp-requests">${actualUnplaced?request('A1 · pending','amber'):later?request('A1 · placed','green'):'<span class="pending">无待placement</span>'}</div>${cell('本地尚未放入的预约',String(actualUnplaced),'blue')}</div>
 <div class="lp-router"><header><b>Router B（独立视图）</b>${badge('peer最终一致','amber')}</header><div class="lp-requests">${s.local?request('B1 · own pending','amber'):'<span class="pending">本地无待placement</span>'}</div>${cell('收到peer待placement原始计数',show?String(s.remote):'未见',show?'blue':'pending')}${cell('此快照有效远端计数',show?String(s.effective):'0',show&&s.age>5?'red':'teal')}</div></div>
 <div class="lp-pool"><header><b>120槽 · 当前教学时点</b>${badge('绿色placed · 琥珀pending · 空槽白','blue')}</header><div class="lp-slots">${Array.from({length:120},(_,i)=>{const isPlaced=i<placed,isLocal=!isPlaced&&i<placed+local,isRemote=!isPlaced&&!isLocal&&i<placed+local+displayRemote,isUnseen=!isPlaced&&!isLocal&&!isRemote&&actualUnplaced>0&&i===placed;const kind=isPlaced?'placed':isLocal?'own':isRemote?'remote':isUnseen?'unseen':'free';return `<div class="lp-slot ${kind}" data-slot="${i}" data-state="${kind}" title="槽${i+1} · ${kind}">${isPlaced?'✓':isLocal?'B':isRemote?'P':isUnseen?'?':'·'}</div>`}).join('')}</div><div class="lp-legend">${badge('placed '+placed,'green')}${badge('B own pending '+local,'amber')}${badge('B计入远端 '+displayRemote,'amber')}${badge('B当前认为free '+nowFree,'pending')}</div></div>
 <h4>02 · B 的独立快照算术（固定原始观察，非全局预约）</h4><div class="lp-formula"><b>120 − placed(${priorPlaced}) − own pending(${s.local}) − peer effective(${show?s.effective:'?'})</b><small>有效peer计数按池容量上限约束，局部快照年龄超过5次sync则忽略；余量下限0。</small></div><div class="lp-identity">${cell('原peer pending / age ticks',show?s.remote+' / '+s.age:'?',show&&s.age>5?'red':'blue')}${cell('原快照剩余槽',known?String(s.free):'待计算',known?s.free?'amber':'green':'pending')}${cell('同一轮碰撞窗口',known?(s.collision?'可能重复派发':'本例未显示碰撞'):'待判断',known?(s.collision?'red':'green'):'pending')}</div>
 ${result(p<3?'等待B可见快照':s.collision?'A仍pending，B原快照认为有1槽':'B依据自身观察作准入',p<3?'先区分实际dispatch与已发布的peer计数。':s.collision?'仅是可能同槽冲突；未实际执行B dispatch。新鲜快照可减少窗口，但不能做全局原子保证。':'本地pending或真placed饱和不能因peer过期而消失。此算术不是运行llm-d。',p<3?'pending':s.collision?'red':'blue')}
 ${later?result('后续A placement → 更新placed / 释放pending','教学假设B未同时提交、且下一快照到达：placed变120，A pending变0。上述原始快照结论仍单独显示；现实发布/观测不同步，不声称瞬时原子替换。','green'):''}
 <h4>03 · 两种过期时钟不可混用</h4><div class="lp-two">${cell('detector局部快照年龄','>5 sync intervals → 不计此peer值',s.age>5?'red':'blue')}${cell('syncer清理停止发布的peer','独立per-peer TTL 2s（作者默认）','teal')}</div><p class="lp-muted">作者20ms同步下5间隔约100ms，仅说明两个时标不同，非生产建议；局部快照过期不等于对端记录被TTL删除。无crossReplica配置不改变旧行为，首次publish前仍可能碰撞。</p>
 <h4>04 · 作者 #4462 CPU simulator，同render延迟内A/B</h4><div class="lp-reservation-evidence">${reservationEvidence.map(r=>`<div><header><b>render ${r.render}ms · 独立配对</b>${badge('不跨行比较','blue')}</header><div class="lp-identity">${cell('平均整轮503数（作者）',quant(r.before)+' → '+quant(r.after),'green')}${cell('高带TTFT p50',quant(r.highBefore)+' → '+quant(r.highAfter)+'s','blue')}${cell('低带TTFT p50',quant(r.lowBefore)+' → '+quant(r.lowAfter)+'s','amber')}</div><div class="lp-trend"><small>503 · 仅本行baseline相对尺度</small><div><span class="hi" style="width:100%"></span></div><div><span class="lo" style="width:${100*r.after/r.before}%"></span></div></div></div>`).join('')}</div>
 <p class="lp-muted">作者两Router、holdback已有启用、split、20ms sync、约3500请求/run、每臂3次交替。整轮503与各band稳态分母不同；尚未含最终peer计数上限的实验变更，非最终tag全部实测。50ms仍残余503，低带更久；370ms旧值反而较低的原因未知，不跨行推断。无真实GPU/生产结论。</p></div>`;
}
export function renderPeerCapacity(scene:string,id:string,phase:number){return scene==='capacity'?renderCapacity(id,phase):renderPriority(id,phase)}
