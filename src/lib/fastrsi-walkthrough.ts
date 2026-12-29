/** Fixed FastRSI v1 report facts and separate, synthetic finite-state teaching
 * examples. Not author code, a GPU model, or production deployment. */
export const fastScenes=[
 {id:'lifecycle',title:'① 候选代际：逻辑父节点、R2/R3 与独立 R4',phases:['固定 DAG 与实际已安装快照','兼容性 / Drain 门','旧图、IPC、KV 先退役','完整变更 / 新代际构造','全 rank 发布或前向恢复','独立冷态 R4 晋级']},
 {id:'reva',title:'② RevaFX：真实赢家为什么不能被预测否决？',phases:['请求描述符与预算','原生调度器虚拟时钟','批次与 KV 分配事实','估计关键路径与排序','切换吞吐否决条件','核对硬件赢家分母']},
 {id:'budget',title:'③ 固定回放与三种分母：速度不等于 goodput',phases:['P0：串行冷启动','P1：R0/R2 与 Vault','P2：串行 Pre-stage','P3：异步重叠','Active search / 总预留','请求级 SLO goodput']}
] as const;
export const lifeCases=[
 {id:'pass',label:'资产兼容、全 rank Ready、独立 R4 通过',assets:true,rebind:true,ready:true,cold:110,clean:true,correct:true},
 {id:'init-fail',label:'R2 构造 rank1 失败 → R3 前向恢复安全 A',assets:true,rebind:true,ready:false,cold:null,clean:true,correct:true},
 {id:'layout',label:'布局改变 → R3 新进程组（兼容 Vault）',assets:false,rebind:true,ready:true,cold:110,clean:true,correct:true},
 {id:'native',label:'Native / loader 变更不可重绑定 → R3',assets:true,rebind:false,ready:true,cold:110,clean:true,correct:true},
 {id:'drift',label:'暖态 120，但 fresh R4=98 → 不晋级',assets:true,rebind:true,ready:true,cold:98,clean:true,correct:true},
 {id:'dirty',label:'R4 有实验依赖 → 拒绝独立证据',assets:true,rebind:true,ready:true,cold:110,clean:false,correct:true},
 {id:'wrong',label:'R4 正确性/SLO 未通过 → 拒绝',assets:true,rebind:true,ready:true,cold:110,clean:true,correct:false}
] as const;
export const revaCases=[{id:'rank',label:'作者策略：仅预排序，保留可行候选'},{id:'veto2',label:'反事实：预测下降 ≥2% 即拒绝'},{id:'veto5',label:'反事实：预测下降 ≥5% 即拒绝'},{id:'veto10',label:'反事实：预测下降 ≥10% 即拒绝'},{id:'capacity',label:'独立容量负控：教学布局 headroom=0'}] as const;
export const budgetCases=[{id:'base',label:'20 合格观察 · 2h active + 0.5h R4（教学）'},{id:'extra',label:'同20观察、相同 active，R4 延长至1h（教学）'}] as const;
export const replayRows=[
 {id:'P0',label:'串行冷启动 · 8 次 stock boots',wall:1564.1,switchSum:1023.6,mean:24.1,p50:0},
 {id:'P1',label:'串行 R0/R2 + Vault',wall:889.9,switchSum:338,mean:34.8,p50:7.1},
 {id:'P2',label:'预置但串行、不重叠',wall:892.3,switchSum:337.7,mean:34.7,p50:6.1},
 {id:'P3',label:'异步主机准备与 GPU 试验重叠',wall:691.3,switchSum:278.8,mean:43.3,p50:48.1}
] as const;
export const winnerFractions={rank:0,veto2:18,veto5:13,veto10:12,capacity:0} as const;
export type LifeCase=typeof lifeCases[number];
export function lifecycleState(c:LifeCase,phase:number){
 const route=c.assets&&c.rebind?'R2':'R3',retired=phase>=2,built=phase>=3,checked=phase>=4,failed=checked&&!c.ready;
 const published=checked&&c.ready,restored=failed,cert=phase===5&&published,passing=cert&&c.clean&&c.correct&&c.cold!==null&&c.cold>100;
 const installed=phase<3?'C':phase===3?'B（构造中）':restored?'A（新进程组）':'B';
 const group=phase<3?'proc1':restored||route==='R3'?'proc2':'proc1';
 const epoch=phase<3?'a1':restored||route==='R3'?'a2':'a1';
 const generation=phase<2?'g2':phase===2?'—':restored?'g4':'g3';
 return{route,retired,built,checked,failed,published,restored,cert,passing,installed,group,epoch,generation,oldActive:phase===0,activeCandidate:published?'B':restored?'A':phase===0?'C':'none',scored:published};
}
export function observationBudget(extra:boolean){const search=2,r4=extra?1:.5,observations=20,cards=8,total=search+r4;return {search,r4,observations,cards,total,activeRate:observations/search,totalRate:observations/total,cardRate:observations/(cards*total),cardHours:cards*total,goodput:80/100};}
const cell=(label:string,value:string,tone='pending')=>`<div class="fr-cell ${tone}"><small>${label}</small><b>${value}</b></div>`;
const badge=(label:string,tone='pending')=>`<span class="fr-badge ${tone}">${label}</span>`;
const result=(title:string,desc:string,tone='pending')=>`<div class="fr-result ${tone}"><b>${title}</b><p>${desc}</p></div>`;
function renderLife(c:LifeCase,p:number){
 const s=lifecycleState(c,p),done=p===5;
 const entries=[['A','逻辑父 · 已认证',100],['B','目标候选',120],['C','物理前一候选',150]] as const;
 return `<div class="fr-life" data-case="${c.id}" data-route="${s.route}" data-active="${s.activeCandidate}" data-generation="${s.generation}" data-group="${s.group}" data-epoch="${s.epoch}" data-scored="${s.scored}" data-promoted="${done?s.passing:''}">
 <h4>01 · 同一个 B，逻辑 DAG 与实际执行顺序不同</h4><div class="fr-dag"><div class="fr-dag-root">S0 → A（100）</div><div class="fr-branches">${entries.slice(1).map(([id,desc,v])=>`<div class="fr-node ${id==='B'?'blue':'amber'}"><small>A ↓ ${desc}</small><b>${id} · ${v}</b><small>${id==='B'?'加入 patch-B':'加入 patch-C'}</small></div>`).join('')}</div><div class="fr-physical">${['A','C','B'].map((id,i)=>`<div class="${i===1&&p<3?'amber':i===2&&p>=3?'blue':''}"><small>${i+1} · 物理执行</small><b>${id}</b></div>`).join('<span>→</span>')}</div><div class="fr-two">${cell('逻辑归因 B/A−1','+20%','green')}${cell('错误归因 B/C−1','−20%','red')}</div></div>
 <p class="fr-muted">100/120/150 为独立归因教学反例，不是当前选中候选的实测；失败 B 不产生计分。论文 Fig.5 的分支反例原理，不是作者 tok/s。当前 C → 目标 B 的完整执行 diff 必须撤掉 patch-C、加入 patch-B；逻辑父仍是 A。</p>
 <h4>02 · 资产身份和执行路线（SGLang retire-before-construct）</h4><div class="fr-identity">${cell('会话 Vault v','v1（内容签名）','teal')}${cell('Resident asset epoch a',s.epoch,'teal')}${cell('执行快照 / 已提交 b',p===3?'B构造中 / C未更新':s.installed,'blue')}${cell('逻辑目标 c / 父 p(c)','B / A','blue')}</div><div class="fr-check">${cell('布局 / 资产兼容',c.assets?'相同':'不兼容',p>=1?(c.assets?'green':'red'):'pending')}${cell('完整 diff 可重绑定',c.rebind?'允许':'不可',p>=1?(c.rebind?'green':'red'):'pending')}${cell('门禁路线',p>=1?s.route:'待判',p>=1?'blue':'pending')}</div>
 <div class="fr-process"><header><b>独占实验 GPU · 当前进程组 ${s.group}</b>${badge(p===0?'C运行':p===1?'已Drain · 不再接流':p===2?'已退役 · 空窗':p===3?'构造中 · 未发布':s.restored?'R3前向恢复A':'全rank发布B',p===1||p===2?'amber':s.restored?'red':'blue')}</header><div class="fr-resource">${cell('权重 / resident 绑定',s.route==='R3'&&p===2?'旧绑定释放':s.group==='proc2'?'v1相容复用 / 新绑定':'v1 / a1','teal')}${cell('进程 / 通信组',s.route==='R3'&&p===2?'旧组释放':s.group==='proc2'?'proc2 / comm2':'proc1 / comm1','teal')}${cell('Generation',s.generation,p===2?'red':'blue')}</div><div class="fr-ranks">${[0,1].map(rank=>`<div class="fr-rank"><header><b>教学 Rank ${rank}</b>${badge(p<2?(p===0?'C运行':'已排空'):p===2?'已释放':p===3?'构造中':s.restored?'A · 新组 Ready':'B · Ready',p===2?'red':p>=4?'green':'pending')}</header><div class="fr-objects">${['Graph','IPC','KV pool','Scheduler/workspace'].map((o,i)=>`<div class="${p===2?'gone':p>=4?'new':p===3?'building':'old'}"><small>${o}</small><b>${p===2?'∅':p===3?'g3-'+i:s.generation+'-'+i}</b></div>`).join('')}</div></div>`).join('')}</div></div>
 ${p===2?result('先释放 Graph/IPC，再释放 KV pool；旧 g2 已不存在','R2保留兼容进程和资产，不会保留旧请求状态；R3旧进程资源释放后才允许新GPU分配。本文不模拟真实CUDA内存。','amber'):''}
 ${p>=3?result('完整执行 Diff：− patch-C，+ patch-B',s.route==='R2'?'在允许的可重绑定合同内，恢复资产属性且原生构造新代际。':'新进程组、重建通信和resident epoch；示例假设Vault内容已验证能复用，不保证所有R3均能复用。','blue'):''}
 ${p>=4&&s.restored?`<div class="fr-two">${cell('失败的 g3 / Rank0','局部准备完成（未发布）','amber')}${cell('失败的 g3 / Rank1','构造错误 · 不计分','red')}</div>`:''}
 ${p>=4?result(s.restored?'B 的 Rank1 构造失败：B 不计分，R3 前向恢复 A（g4 / proc2）':'Rank0 ✓ + Rank1 ✓：B / g3 发布后才可计分',s.restored?'旧 g2 已退役，不能原地回滚。此教学反例假设R3安全候选恢复成功；现实失败仍不能宣称 Ready。':'暖态120高于既有认证100，进入独立冷态判卷；暖赢不等于上线。',s.restored?'red':'green'):''}
 <h4>03 · R4 独立冷态，不从实验进程继承缓存或 graph</h4><div class="fr-cert"><div>${cell('导出制品','patch-B + 启动配置','blue')}${badge('无 Vault 租约 / 实验代码依赖','pending')}</div><b aria-hidden="true">→</b><div>${cell('全新 upstream 进程',s.cert?'fresh / stock R4':'未开启',s.cert?'blue':'pending')}${cell('冷态合格分数',s.cert?String(c.cold):'—',s.cert?(s.passing?'green':'red'):'pending')}</div></div>
 ${result(done?(s.passing?'晋级：fresh 110 > 已认证100；合同通过':s.restored?'未评估：候选失败，不启动 R4':!c.clean?'拒绝：R4 非干净独立环境':!c.correct?'拒绝：正确性/SLO未通过':'拒绝：fresh 98 < 已认证100，暖态增益漂移'):'等待独立 R4',done?'教学结果不是已部署生产制品；实际晋级仍需独立流量、正确性、SLO与发布审批。':'仅导出补丁与配置；不继承实验权重映射、CUDA context、通信组、旧KV或图。',done?(s.passing?'green':'red'):'pending')}
 </div>`;
}
function renderReva(id:string,p:number){
 const misses=winnerFractions[id as keyof typeof winnerFractions]??0,capacity=id==='capacity',head=capacity?0:2;
 const slots=p>=2?['R1·前缀','R1·chunk','R2·chunk','空']:['空','空','空','空'];
 return `<div class="fr-reva" data-case="${id}" data-miss="${p>=4?misses:0}" data-capacity="${head}" data-submit="${p>=4?!capacity:''}">
 <h4>01 · RevaFX 看到的是原生 Scheduler 的描述符与虚拟钟</h4><div class="fr-replay"><div class="fr-request"><h4>教学请求队列（非原始 trace）</h4>${cell('R1','到达 · 2 KV 槽','blue')}${cell('R2','到达 · 1 KV 槽','amber')}</div><div class="fr-arrow">→</div><div class="fr-task"><h4>虚拟时钟 / 原生 Scheduler</h4>${cell('当前步骤',p===0?'装载描述符':p===1?'虚拟到达 / 调度':p===2?'分配 batch / KV':'估计路径', 'blue')}${cell('可行性预检',capacity?'headroom = 0':'headroom = 2',capacity?'red':'green')}</div></div>
 <div class="fr-kv"><b>教学 KV 池 · 四个可视槽（不是实测容量）</b><div>${slots.map((x,i)=>`<div class="${x==='空'?'pending':x.startsWith('R1')?'blue':'amber'}"><small>slot ${i}</small><b>${capacity?'不可入场':x}</b></div>`).join('')}</div></div>
 <p class="fr-muted">四槽仅展示描述符→批次/分配，headroom 是独立布局预检的教学输入，不由四槽图推算。作者两条参考 trace 的 scheduler steps 匹配 277/277、273/273；并不等于时延实测一致。</p>
 <div class="fr-two">${cell('已对照方向一致率','120 / 164 = 73.2%','blue')}${cell('原始试验 → 有效父 → |变化|≥1%','282 → 250 → 164','pending')}</div>
 <h4>02 · 77 个作者实际硬件赢家：假想吞吐硬否决会错删多少？</h4><div class="fr-winner-grid" aria-label="77个匿名赢家计数">${Array.from({length:77},(_,i)=>`<span class="${p>=4&&i<misses?'lost':'kept'}" data-winner="${p>=4&&i<misses?'lost':'kept'}" aria-hidden="true">${i+1}</span>`).join('')}</div><div class="fr-two">${cell('硬件赢家样本','77（250个有效父）','green')}${cell('反事实错删',p>=4?`${misses}/77 = ${(misses/77*100).toFixed(1)}%`:'待核对',p>=4&&misses?'red':'pending')}</div><p class="fr-muted">匿名分格仅按作者报告 Table 5A 与 Fig.7a 的计数排布，不对应真实候选编号、顺序或每候选预测；不同阈值集合的真实交集未披露。−2% / −5% / −10% 分别为 18/77、13/77、12/77。</p>
 ${result(p<4?'等待策略对照':capacity?'拒绝容量不可行布局（独立预检）':misses?'吞吐硬否决会丢失真实赢家':'作者策略：吞吐只预排序，不做硬否决',p<4?'先区分容量可行性证据与预测方向。':capacity?'教学headroom≤0，拒绝该布局，不等于77个真实赢家被剪。':'可行候选仍需要实测和R4。排序不代表所有77个都会被提交、也不承诺全部晋级。',p<4?'pending':capacity||misses?'red':'green')}
 </div>`;
}
function renderBudget(id:string,p:number){
 const a=observationBudget(id==='extra');
 return `<div class="fr-budget" data-case="${id}" data-active-rate="${a.activeRate}" data-total-rate="${a.totalRate}" data-card-hours="${a.cardHours}" data-goodput="${a.goodput}">
 <h4>01 · 作者 Table 5C 同 8 候选回放，四组实际 Wall Time</h4>
 <div class="fr-bars">${replayRows.map((r,i)=>`<div class="fr-time ${p===i?'active':''}" data-pipeline="${r.id}" data-wall="${r.wall}"><header><b>${r.id} · ${r.label}</b><strong>${r.wall.toFixed(1)} s</strong></header><div class="fr-track"><div style="width:${(r.wall/replayRows[0].wall*100).toFixed(3)}%"></div></div><small>Switch Sum ${r.switchSum.toFixed(1)}s · 作者 GPU Util mean ${r.mean}% / P50 ${r.p50}%</small></div>`).join('')}</div><div class="fr-two">${cell('P0 / P3 · 试验速率',(replayRows[0].wall/replayRows[3].wall).toFixed(2)+'×','green')}${cell('P2 / P3 · 异步相对串行',(replayRows[2].wall/replayRows[3].wall).toFixed(2)+'×','blue')}</div><p class="fr-muted">只画总 wall 的同尺度比例；Switch Sum 是作者独立统计，不能直接拆成彼此不重叠的时段。P2 比 P1 略慢；上述不是模型在线吞吐或卡时收益。</p>
 <h4>02 · 分母分开：作者 511GB 的另一组四小时试验</h4><div class="fr-two">${cell('合格观察 / active search h','3.75 → 5.54/h (+47.7%)','blue')}${cell('最终 R4 online tok/s','1033.7 → 1101.6 (+6.6%)','teal')}</div><p class="fr-muted">作者 active search 钟在独占 R4 时暂停，R4 仍进入总卡时。两项不是同一分母，不从上述数字推算用户线上收益。</p>
 <h4>03 · 自有教学账：20 合格观察、8 卡预留</h4><div class="fr-reservation"><div style="flex:${a.search}"><b>Active search</b><small>${a.search}h · 20观察</small></div><div style="flex:${a.r4}"><b>R4</b><small>${a.r4}h</small></div></div><div class="fr-check">${cell('20 / active 2h',a.activeRate.toFixed(2)+' 观察/h','blue')}${cell('20 / 总预留 '+a.total+'h',a.totalRate.toFixed(2)+' 观察/h','amber')}${cell('20 / '+a.cardHours+' GPU·h',a.cardRate.toFixed(3)+' 观察/GPU·h','teal')}</div>
 <h4>04 · 另一个单位：合格完成请求 / 服务观测秒</h4><div class="fr-goodput" aria-label="100个教学请求，80符合完整与SLO">${Array.from({length:20},(_,i)=>`<span class="${i<16?'green':'red'}">5</span>`).join('')}</div><div class="fr-two">${cell('100次请求 · 完整且 SLO 合格','80 / 100','green')}${cell('100s 服务观察窗口',a.goodput.toFixed(2)+' 合格 req/s','blue')}</div>${result('不能把合格观察/h、卡时效率与合格 req/s 相乘','这些全部是明确教学假设（非作者实际流量）；完整与SLO合格项不含超时、失败或不达标。它衡量服务结果而非Agent试次数。','blue')}
 </div>`;
}
export function renderFastRSI(scene:string,id:string,phase:number){return scene==='reva'?renderReva(id,phase):scene==='budget'?renderBudget(id,phase):renderLife(lifeCases.find(c=>c.id===id)??lifeCases[0],phase)}
