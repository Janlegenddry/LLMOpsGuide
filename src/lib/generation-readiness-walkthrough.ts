import {readinessCapture} from './generation-readiness-traces.ts';
type Case=keyof typeof readinessCapture.cases.head;
export const readinessVersions=['base','v036','head'] as const;
const versionNames={base:'固定 Base · ad1b88f',v036:'正式 v0.36.0 · 770a0d5',head:'Open #70543 · 23e78b1'};
export const readinessCases:Record<Case,{label:string,threshold:number,rank:string[]}>={
 idle:{label:'空闲 · OK',threshold:60,rank:['OK']},
 busy61:{label:'忙碌 · 61 / 60 秒',threshold:60,rank:['BUSY 61s']},
 busy60:{label:'恰等于阈值 · 60 / 60 秒',threshold:60,rank:['BUSY 60s']},
 'busy121/120':{label:'自定义阈值 · 121 / 120 秒',threshold:120,rank:['BUSY 121s']},
 disabled:{label:'阈值0 · 禁用stall',threshold:0,rank:['BUSY 999s']},
 sleeping:{label:'睡眠',threshold:60,rank:['SLEEPING']},
 pending:{label:'尚未答复',threshold:60,rank:['PENDING']},
 failed:{label:'探针失败',threshold:60,rank:['FAILED']},
 dead:{label:'Engine dead',threshold:60,rank:['DEAD']},
 'sleeping+stall+pending+failed':{label:'四Rank · 睡眠/停滞/等待/失败',threshold:60,rank:['BUSY 65s','SLEEPING','PENDING','FAILED']},
 'stall+pending+failed':{label:'三Rank · 停滞/等待/失败',threshold:60,rank:['BUSY 65s','PENDING','FAILED']},
 'pending+failed':{label:'两Rank · 等待/失败',threshold:60,rank:['PENDING','FAILED']}
};
export function readinessResult(caseId:Case,version:typeof readinessVersions[number]){return readinessCapture.cases[version][caseId]}
const textResult=(x:any)=>x.ready?'ready':x.reason;
const tone=(x:string)=>x.startsWith('BUSY')?'amber':x==='OK'?'good':x==='PENDING'?'quiet':'bad';
export function renderReadiness(caseId:string){const key=caseId as Case,scenario=readinessCases[key];return `<div class="gr-case" data-case="${key}"><div class="gr-rank-input"><b>合成 Engine utility 回复（真实 fixture 的 rank 顺序）</b><div class="gr-rank-cells">${scenario.rank.map((v,i)=>`<div class="${tone(v)}" data-rank="${i}" data-input="${v}"><small>Rank ${i}</small><b>${v}</b></div>`).join('')}</div><small>调用者 stall threshold：${scenario.threshold}s${scenario.threshold===0?'（关闭）':''} · probe timeout 字段：20s（聚合参数，不是实际等待时长）</small></div>
 <div class="gr-arrow">↓ 各固定版本独立汇总同一合成输入 ↓</div>
 <div class="gr-version-grid">${readinessVersions.map(v=>{const r=readinessResult(key,v),result=textResult(r),ranks='engine_ranks'in r?r.engine_ranks.join(','):'';return `<article class="gr-version" data-version="${v}" data-result="${result}" data-ranks="${ranks}"><b>${versionNames[v]}</b><small>${v==='head'?'BUSY + age；独立停滞判定':'BUSY 无 age 判定'}</small><div class="gr-verdict ${r.ready?'good':'bad'}"><strong>${result}</strong><small>${r.ready?'聚合通过':ranks?'选中 Rank '+ranks:'独立 engine dead'}</small></div></article>`}).join('')}</div><p class="gr-result-note">${key==='busy60'?'严格大于：60 > 60 为 false。':scenario.threshold===0?'0 关闭该停滞判定，即使 busy age 999s。':key==='sleeping+stall+pending+failed'?'sleeping 优先级高于 stalled、timeout 和 failed；选 Rank 1。':key==='stall+pending+failed'?'正式版无 stall 判定，先报告 Rank 1 timeout；候选先报告 Rank 0 stalled。':key==='pending+failed'?'尚未答复优先于其它普通 probe failure。':key==='dead'?'engine_dead 独立失败。':key==='busy61'||key==='busy121/120'?'仅候选严格比较 age > threshold；正式版 busy 仍 ready。':'同一实际固定 AST 聚合返回。'}</p></div>`;}
export const readinessPhases={
 clock:['idle · forward','busy · 起点','busy · age61','progress · age1','sleep · 清旧年龄','wake · busy age0'],
 flight:['C1/C2 · 共用','C1 · timeout','C2 · timeout','C3 · 加入旧 task','release · C3 ready','C4 · 新 task']
} as const;
const clockLabels=['idle','new busy','busy 61','progress','sleep','wake busy'];
const clockNow=[100,180,241,242,300,400];
export function renderClock(phase:number){
 const rows=readinessCapture.progress_clock,r=rows[phase],ready=r.reply!=='sleeping'&&!(r.reply==='busy'&&r.age>60);
 return `<div class="gr-clock" data-state="${r.state}" data-age="${r.age}" data-probes="${r.idle_probe_calls}" data-ready="${ready}"><div class="gr-timeline">${rows.map((x,i)=>`<div class="${i===phase?'current':''}" data-clock-step="${i}"><small>t=${clockNow[i]}s</small><b>${clockLabels[i]}</b><strong>${x.age}s</strong><small>${x.reply}</small></div>`).join('')}</div><div class="gr-clock-grid"><div><small>EngineCore（假 monotonic）</small><b>${r.reply.toUpperCase()}</b><small>idle forward probe 累计 ${r.idle_probe_calls} 次（mock）</small></div><div><small>busy progress age</small><strong class="gr-big">${r.age}s</strong><div class="gr-agebar"><i style="width:${Math.min(100,r.age/65*100)}%"></i><span style="left:${60/65*100}%"></span></div><small>刻度上限65s · 线为60s 教学对照</small></div><div class="${ready?'good':'bad'}"><small>按候选60s判定（独立教学推导）</small><b>${ready?'ready':r.reply==='sleeping'?'sleeping':'stalled'}</b><small>${r.reply==='busy'?'正式 busy 不判断 age':'实际状态非 busy'}</small></div></div><p>${['idle执行一次 mock forward，之后 busy 不再增加该计数。','空闲转忙：重置起点，不从 idle 累计。','仍返回 BUSY，假时钟差61秒；不等于 probe timeout。','显式 _mark_progress 后再过1秒；不代表已有客户端 token。','sleep 优先且清旧 age；不是旧 stall 延续。','唤醒且仍有 work：新 busy 起点从0计算。'][phase]}</p></div>`;
}
export function flightState(phase:number){return {calls:phase===5?2:1,callers:[phase>=1?'probe_timeout':'等待',phase>=2?'probe_timeout':'等待',phase<3?'未到达':phase<4?'等待':'ready',phase<5?'未到达':'ready'],task1:phase<4?'pending':'completed',task2:phase<5?'未创建':'完成'};}
export function renderFlight(phase:number){const f=flightState(phase);return `<div class="gr-flight" data-calls="${f.calls}" data-task1="${f.task1}" data-task2="${f.task2}"><div class="gr-flight-list">${f.callers.map((s,i)=>`<div data-caller="${i+1}" data-status="${s}" class="gr-caller"><b>Caller ${i+1}</b><small>${i===0?'timeout .01s':i===1?'timeout .025s':'timeout .2s'}</small><strong class="${s==='probe_timeout'?'bad':s==='ready'?'good':'quiet'}">${s}</strong><span> ${s==='未到达'?'—':i===3?'→ Task #2':'→ Task #1'}</span></div>`).join('')}</div><div class="gr-flight-arrow">↓<small>共享每 Rank 的 in-flight task</small></div><div class="gr-tasks"><div data-task="1" class="${f.task1==='pending'?'amber':'good'}"><small>Rank 0 · Utility #1</small><b>${f.task1}</b><small>${phase<4?'caller timeout 不取消底层 task':'release 事件后才完成'}</small></div><div data-task="2" class="${phase===5?'good':'quiet'}"><small>Rank 0 · Utility #2</small><b>${f.task2}</b><small>${phase===5?'新 caller 创建新 probe':'尚未创建'}</small></div><div class="gr-count"><small>底层 utility 调用累计</small><strong>${f.calls}</strong><small>Base / v0.36.0 / Head 一致</small></div></div><p>${['两个 caller 启动，共用同一真实 asyncio Task。','C1 等待超时，但另一个 caller 和底层 Task 仍存在。','C2 也超时，Task #1 未完成；累计1次。','第三 caller 加入仍未完成的旧 task；未追加 utility。','合成 release event 解开阻塞，第三 caller ready；累计仍1。','第四次独立新 probe ready；累计2。'][phase]}</p></div>`;}
export function renderHealthReplay(mode:string,phase:number){return mode==='flight'?renderFlight(phase):renderClock(phase)}
