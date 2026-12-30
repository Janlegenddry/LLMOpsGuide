type Frame={label:string,request:string,pause:'UNPAUSED'|'PAUSED_NEW',callback:'none'|'pending'|'done'|'guarded',memory:'resident'|'released',wake:'none'|'true'|'rejected',note:string}
const f=(label:string,request:string,pause:Frame['pause'],callback:Frame['callback'],memory:Frame['memory'],wake:Frame['wake'],note:string):Frame=>({label,request,pause,callback,memory,wake,note})
export const sleepCases=[
{id:'early',label:'错误路径 · Level 1 提前 Wake',focus:3,frames:[
 f('运行请求1','生成中','UNPAUSED','none','resident','none','初始GPU权重、KV均驻留。'),
 f('Sleep(wait) 开始','排空中','PAUSED_NEW','pending','resident','none','已有请求继续运行；等待Future和idle callback。'),
 f('Wake 提前返回','生成中','UNPAUSED','pending','resident','true','当前没有休眠，因此fully awake=true，但旧的回调仍在。'),
 f('旧 idle callback 完成','请求1结束','UNPAUSED','done','released','true','Level 1旧sleep释放内存；此前Wake恢复调度，状态冲突。'),
 f('请求2到达','新请求进入','UNPAUSED','done','released','true','作者真实请求2 HTTP 500并退出；本图仅回放冲突状态，不运行GPU。')]},
{id:'serial',label:'正控 · 等Sleep完成再Wake',focus:3,frames:[
 f('运行请求1','生成中','UNPAUSED','none','resident','none','起始状态与错误路径相同。'),
 f('Sleep(wait) 开始','排空中','PAUSED_NEW','pending','resident','none','不抢跑Wake，等待原Future完成。'),
 f('旧请求排空，Sleep完成','请求1结束','PAUSED_NEW','done','released','none','Scheduler暂停期间释放权重与KV，状态自洽。'),
 f('Wake 完成','等待新请求','UNPAUSED','done','resident','true','恢复必要内存后再恢复调度。'),
 f('请求2探针','新请求进入','UNPAUSED','done','resident','true','作者main串行控制成功；生产仍要核验完整输出。')]},
{id:'level0',label:'负控 · Level 0 不释放显存',focus:3,frames:[
 f('运行请求1','生成中','UNPAUSED','none','resident','none','Level 0只做调度暂停，不释放权重或KV物理内存。'),
 f('Sleep(wait) Level 0','排空中','PAUSED_NEW','pending','resident','none','等待排空Future。'),
 f('Wake 提前返回','生成中','UNPAUSED','pending','resident','true','相同的提前Wake；旧暂停Future仍未完成。'),
 f('排空Future完成','请求1结束','UNPAUSED','done','resident','true','无Level 1的executor.sleep释放步骤，故不会出现此内存冲突。')]},
{id:'dp',label:'DP保护 · pending pause 拒绝Resume',focus:1,frames:[
 f('DP pending pause','等待在途暂停','PAUSED_NEW','pending','resident','none','教学起始状态；现有DP子类guard检查pending_pause与wave。'),
 f('Resume 被guard拒绝','仍需等待','PAUSED_NEW','guarded','resident','rejected','真实固定AST guard抛RuntimeError；只验证拒绝分支，不模拟DP全体恢复。')]},
{id:'patched',label:'新候选 #78937 · 普通 Wake 先拒绝',focus:2,frames:[
 f('Sleep(wait) 提交','仍有在途请求','PAUSED_NEW','pending','resident','none','普通EngineCoreProc记录idle callback。'),
 f('检查未决 callback','排空中','PAUSED_NEW','pending','resident','none','新_has_pending_pause读取callback列表，不是只查is_sleeping。'),
 f('Wake / Resume 拒绝','仍需等待','PAUSED_NEW','guarded','resident','rejected','RuntimeError在executor.wake与scheduler unpause之前；reject_new_requests保留。'),
 f('原Future完成','已排空','PAUSED_NEW','done','released','rejected','先等旧sleep真正完成，不能根据提前wake提供服务。'),
 f('重试Wake成功','可进入探针','UNPAUSED','done','resident','true','回调清空后真实源码允许正常唤醒；完整请求另验。')]},
{id:'patched-dp',label:'新候选 #78937 · DP Wake 先拒绝',focus:1,frames:[
 f('DP guard检查','等待在途暂停','PAUSED_NEW','pending','resident','none','新谓词合并普通callback、pending_pause与running且ignore_start_dp_wave。'),
 f('Wake 被guard拒绝','未决rank状态','PAUSED_NEW','guarded','resident','rejected','在访问executor.wake_up前拒绝；旧DP仅resume已有专门保护。'),
 f('全局完成证据','等待全rank一致','PAUSED_NEW','done','released','rejected','教学状态，真实DP consensus/memory仍需独立确认。'),
 f('一致状态后Wake','允许完整探针','UNPAUSED','done','resident','true','本站局部AST模拟已停止engine和一致pause wave，非真实DP集成。')]}
] as const
export function sleepFrame(id:string,phase:number){const c=sleepCases.find(x=>x.id===id)||sleepCases[0],i=Math.min(c.frames.length-1,Math.max(0,phase|0)),x=c.frames[i];return{c,i,x,conflict:x.pause==='UNPAUSED'&&x.memory==='released',pending:x.callback==='pending'||x.callback==='guarded'}}
export function renderSleepFrame(id:string,phase:number){const {c,i,x,conflict,pending}=sleepFrame(id,phase),label=x.callback==='pending'?'未完成 · callback仍在':x.callback==='done'?'完成 · callback已触发':x.callback==='guarded'?'在途操作仍受保护':'尚无管理操作';const w=x.wake==='true'?'TRUE（调用时）':x.wake==='rejected'?'拒绝 / wait':'尚未调用';return `<div class="sw-scene" data-case="${c.id}" data-phase="${i}" data-scheduler="${x.pause}" data-memory="${x.memory}" data-callback="${x.callback}" data-conflict="${conflict}" data-wake="${x.wake}"><div class="sw-current ${conflict?'bad':''}"><strong>${i+1} · ${x.label}</strong><span>${x.note}</span></div><ol class="sw-timeline">${c.frames.map((s,n)=>`<li class="${i===n?'now':i>n?'past':''}"><b>${n+1}</b>${s.label}</li>`).join('')}</ol><div class="sw-rows"><div class="sw-row"><div><b>控制面</b><small>未决操作和Future</small></div><div class="sw-state ${pending?'pending':''}"><span class="sw-op">${x.callback==='none'?'∅':'Sleep Future'}</span><span class="sw-arrow">→</span><b>${label}</b></div><div class="sw-chip">Wake 返回: ${w}</div></div><div class="sw-row"><div><b>Scheduler</b><small>是否允许新请求</small></div><div class="sw-state"><span class="sw-request">${x.request}</span><span class="sw-arrow">→</span><b class="${x.pause==='UNPAUSED'?'open':'hold'}">${x.pause}</b></div><div class="sw-chip">${x.pause==='UNPAUSED'?'允许新调度':'新调度暂停'}</div></div><div class="sw-row"><div><b>Executor</b><small>权重 / KV 物理内存</small></div><div class="sw-memory ${x.memory==='released'?'released':''}"><div><b>GPU 权重</b><span>${x.memory==='resident'?'驻留':'已卸载至CPU'}</span></div><div><b>KV Cache</b><span>${x.memory==='resident'?'驻留':'已丢弃'}</span></div><div><b>CPU</b><span>${x.memory==='released'?'Level 1权重':'非本图数据'}</span></div></div><div class="sw-chip">${x.memory==='resident'?'memory resident':'sleeping'}</div></div></div><div class="sw-invariant ${conflict?'bad':''}"><b>${conflict?'✕ 冲突：UNPAUSED × memory未驻留':'✓ 当前未出现本例内存冲突'}</b><span>${pending?'但还有未决操作；不准用瞬时readiness证明终态。':conflict?'旧回调把已授权的新调度变成不安全。':'这只是局部不变量，不能代替完整输出与真实硬件验收。'}</span></div></div>`}
