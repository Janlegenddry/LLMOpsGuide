/** CPU arithmetic for the report fixture only. No scheduler, device, service or provider. */
export const nimbusScenes=[
{id:'plan',title:'① 本地准入：必须保护全部承诺',phases:['固定到达与已生成token','检查KV预留','拟计划新Prefill','检查旧Decode节拍','检查已承诺待执行','通过或显式不承诺']},
{id:'cutoff',title:'② 原deadline、备池cutoff与实际结果',phases:['原请求截止','独立远端P95与余量','最迟转出点','本地重新估计','选择等/承诺/备池/拒绝','终态须独立核验']},
{id:'evidence',title:'③ 全路径分母与作者不同证据窗口',phases:['1000个合成原attempt','本地已知终态','20个远端未知','上下界而非精确成功率','作者真实和mock回放','生产与任务回放分开']}
] as const;
export const planCases=[
{id:'warm',label:'warm 8ms：全部必要条件通过',p:8,kv:20,other:false,actual:10},
{id:'cold',label:'cold 70ms：自身按时，旧Decode超期',p:70,kv:20,other:false,actual:10},
{id:'kv',label:'warm但KV预留不够',p:8,kv:40,other:false,actual:10},
{id:'queued',label:'warm但已承诺的待执行请求超期',p:8,kv:20,other:true,actual:10},
{id:'error',label:'预测通过但实际Decode更慢',p:8,kv:20,other:false,actual:65}
] as const;
type PlanCase=typeof planCases[number];
export function plan(c:PlanCase){
 const t=30,first=20,k=2,tpot=40,deadline=first+k*tpot,newFirst=t+c.p,oldNext=newFirst+10,queuedDone=oldNext+25,actualNext=newFirst+c.actual,kvTotal=70+c.kv;
 const pass=kvTotal<=100&&newFirst<=100&&oldNext<=deadline&&(!c.other||queuedDone<=70);
 return{t,first,k,tpot,deadline,newFirst,oldNext,queuedDone,actualNext,kvTotal,pass,actualPass:actualNext<=deadline};
}
export const cutoffCases=[
{id:'wait',label:'t30，暂未可行：等待至事件重评估',t:30,local:false,provider:true},
{id:'local',label:'t40，已过远端cutoff，本地仍可行',t:40,local:true,provider:true},
{id:'remote',label:'t35，本地不可行，备池有资格',t:35,local:false,provider:true},
{id:'reject',label:'t40，本地不可行且已过远端cutoff',t:40,local:false,provider:true},
{id:'no-provider',label:'备池无资格：无有限cutoff',t:35,local:false,provider:false}
] as const;
type CutoffCase=typeof cutoffCases[number];
export function cutoff(c:CutoffCase){
 const deadline=100,p95=60,margin=5,last=c.provider?deadline-p95-margin:null;
 const action=c.local?'local':last===null?'reject':c.t<last?'wait':c.t===last?'remote':'reject';
 return{deadline,p95,margin,last,action,remoteFinish:c.t+p95+margin,localFinish:c.t+8};
}
export const evidenceCases=[{id:'ledger',label:'本地980 / 远端20：同分母上下界'}] as const;
export function ledger(){return{total:1000,local:980,fail:2,unknown:20,localRate:2/980,lower:2/1000,upper:22/1000}}
const cell=(title:string,txt:string,tone='pending')=>`<div class="nb-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="nb-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="nb-badge ${tone}">${txt}</span>`;
/* Static accessible track with numeric endpoints; positions normalized to 130ms. */
const marker=(ms:number,label:string,tone='blue')=>`<span class="nb-marker ${tone}" style="--x:${ms/130*100}%" title="${label}">${ms}</span>`;
const segment=(lo:number,hi:number,label:string,tone:string)=>`<span class="nb-segment ${tone}" style="--x:${lo/130*100}%;--w:${(hi-lo)/130*100}%" title="${label}"></span>`;
const track=(label:string,values:string,summary:string)=>`<div class="nb-trackrow"><b>${label}</b><div class="nb-track">${values}</div><small>${summary}</small></div>`;
function renderPlan(c:PlanCase,p:number){
 const a=plan(c);
 return `<div data-case="${c.id}" data-pass="${a.pass}" data-actual="${a.actualPass}" data-old-next="${a.oldNext}" data-new-first="${a.newFirst}" data-kv="${a.kvTotal}">
 <h4>01 · 已承诺的旧请求 O1 与合成新请求 N7</h4>
 <div class="nb-two"><div class="nb-pool"><header><b>O1 · Decode</b>${pill('已承诺','amber')}</header><div class="nb-pods">${pill('t1 @20','blue')}${pill('t2 @30','blue')}${pill('t3 ≤100','amber')}</div><p>f=20，已生成 k=2，TPOT预算40ms。下一token累计截止 f+k×TPOT=100ms；并非每相邻ITL都必须≤40。</p></div><div class="nb-pool"><header><b>N7 · Prefill</b>${pill('拟新增','teal')}</header><p>原到达0，TTFT预算100ms；当前t=30。候选prefill ${c.p}ms，首token预测 ${p>=2?a.newFirst:'?'}ms（教学）</p>${cell('自身TTFT门',p>=2?a.newFirst+' ≤ 100ms':'待计算',p>=2?'green':'pending')}</div></div>
 <h4>02 · KV预留独立于时间：100个教学slot</h4><div class="nb-capacity" aria-label="100个教学slot，每格10"><div class="nb-grid">${Array.from({length:10},(_,i)=>pill(String(i*10)+'–'+(i*10+9),i<7?'blue':p>=1&&i<7+c.kv/10?'teal':'pending')).join('')}</div></div>
 ${result(p>=1?'70 + '+c.kv+' = '+a.kvTotal+' / 100':'已有预留70 / 100',p>=1&&a.kvTotal>100?'另有10超容量，不因时间可行而允许。':'教学reservation，非实际KV页、显存或并发承载。实际源码约束含prompt和生成allowance。',p>=1&&a.kvTotal>100?'red':'blue')}
 <h4>03 · 同一时间轴 0–130ms · 数字是合成计划，不是实测</h4><div class="nb-time">
 ${track('已有 O1 token',marker(20,'第一token')+marker(30,'第二token')+marker(100,'下一截止','amber'),'f=20；k=2；截止100')}
 ${track('候选 N7 Prefill',p>=2?segment(30,a.newFirst,'prefill','teal')+marker(a.newFirst,'首token','green'):marker(30,'当前时刻'),p>=2?'30 + '+c.p+' = '+a.newFirst+'ms':'起点30ms')}
 ${track('旧 O1 next',p>=3?segment(a.newFirst,a.oldNext,'下一Decode','blue')+marker(a.oldNext,'预测下一token',a.oldNext>100?'red':'green'):marker(100,'截止','amber'),p>=3?'完成 '+a.oldNext+'ms / 截止100ms':'待计算')}
 ${track('已承诺待执行 O2',c.other&&p>=4?segment(a.oldNext,a.queuedDone,'已承诺待执行','amber')+marker(70,'截止','amber')+marker(a.queuedDone,'完成','red'):'',c.other?p>=4?'旧承诺完成 '+a.queuedDone+' > 70ms':'承诺待验证':'本对照无额外旧承诺')}
 </div>${result(p>=5?a.pass?'预测计划通过':'拟计划不得承诺':'逐项核对全部承诺',p>=5?(a.pass?'只通过这条简化必要条件；不等于真实执行。':'候选自身TTFT与KV不够，还要保护已生成与待执行承诺。'):'保护全部已承诺请求，不假设resident提前结束释放资源。',p>=5?a.pass?'green':'red':'pending')}
 ${c.id==='error'&&p>=5?result('预测 '+a.oldNext+'ms，实际教学反例 '+a.actualNext+'ms','将Decode10替换为合成65，实际超出100；证书不保证真实执行。','red'):''}
 <p>此图只复算原CPU fixture的串行必要条件，不能重现批处理、真实时延或调度器；拒绝本地新承诺并不等于立即最终拒绝，后续可在原预算与授权内等待/备池，终态另记。</p></div>`;
}
function renderCutoff(c:CutoffCase,p:number){
 const a=cutoff(c),name={local:'本地承诺',wait:'等待重评估',remote:'备池候选',reject:'明确拒绝'}[a.action];
 return `<div data-case="${c.id}" data-action="${a.action}" data-cutoff="${a.last}"><h4>01 · 用原到达时间计算，不重置客户时钟</h4><div class="nb-identity">${cell('原到达','0ms','blue')}${cell('原deadline','100ms','amber')}${cell('当前时刻',c.t+'ms','blue')}</div>
 <div class="nb-two">${cell('备池P95预测',c.provider?'60ms':'无合格预测','teal')}${cell('合成margin','5ms','amber')}</div>
 ${result(p>=2?a.last===null?'无有限cutoff':'cutoff = 100 − 60 − 5 = '+a.last+'ms':'独立计算远端cutoff','P95不是硬上界；版本、协议、授权、远端TPOT和容量都必须另核对。无资格不向备池发送。','blue')}
 <div class="nb-time">${track('原deadline',marker(100,'deadline','amber'),'100ms不改变')}${track('远端预测窗',a.last!==null&&p>=2?marker(a.last,'cutoff','amber')+segment(c.t,Math.min(130,a.remoteFinish),'远端预测+margin','teal')+marker(a.remoteFinish,'预测完成',a.remoteFinish>100?'red':'green'):'',a.last===null?'没有可用范围':'当前转出预测完成 '+a.remoteFinish+'ms')}${track('本地候选',c.local&&p>=3?segment(c.t,a.localFinish,'本地预测','blue')+marker(a.localFinish,'本地首token','green'):marker(c.t,'现在'),c.local?'t'+c.t+'+8='+a.localFinish+'ms，自身时间仍可行':'当前本地计划不可行')}</div>
 ${result(p>=4?name:'等待重新评估',a.action==='local'?'超过远端cutoff不等于本地deadline超限；本地候选还需完整承诺检查。':a.action==='wait'?'事件或截止前重评估，不盲目重试。':a.action==='remote'?'假设备池有资格，尚未生成前可选；实际终态未知。':'无获准可行路径，保留原始明确失败而非隐藏在本地统计外。',p>=4?a.action==='reject'?'red':'green':'pending')}
 <p>这里是简化的入口教学决策，不代表Nimbus所有政策的精确行为。未生成前才评估备池；不能拼接不同供应方已经发出的输出。真实服务未调用。</p></div>`;
}
function renderEvidence(p:number){
 const a=ledger(),rows=[['论文 H100 真实Parasail回放','50.3% → 0.23% 全部违约','同回放；非线上'],['论文 H100 mock远端','82.83% → 0.08%','target load 1.0，非真实远端'],['生产 2×H200 连续48h','本地 1.18%→0.16%；p99 TPOT 73.2→36.7ms','先24h全本地后24h Nimbus，转出2.03%总请求；远端终态未知，非全路径成功率'],['SWE任务回放','均值25.4→12.0min；整批62.5→29.4min','按记录工具时长和turn回放，非解题成功率或质量']];
 return `<div data-case="ledger" data-lower="${a.lower}" data-upper="${a.upper}"><h4>01 · 1000原attempt（合成），10×100不等于真实生产样本</h4><div class="nb-two">${cell('本地980',p>=1?'978已知成功 + 2违约':'待核对','blue')}${cell('远端20',p>=2?'20未知':'待核对','amber')}</div><div class="nb-grid">${Array.from({length:10},(_,i)=>pill(i===9?'80本地+20未知':'100本地',i===9?'amber':'blue')).join('')}</div>
 ${result(p>=3?'全路径违约只能界定 2–22 / 1000':'未知不得当成功','本地2/980≈0.204%；全部未知均无违约是0.2%，均违约是2.2%。没有远端终态不能给精确全路径率。',p>=3?'amber':'pending')}
 <h4>02 · 各作者窗口独立：不是上述合成1000</h4><div class="nb-evidence">${rows.map((r,i)=>`<div class="nb-pool ${p===4&&i<2||p===5&&i>=2?'blue':''}"><header><b>${r[0]}</b></header><b>${r[1]}</b><p>${r[2]}</p></div>`).join('')}</div><p>论文12月16预印本，PyPI 0.4.1 是12月25公开制品静态源码，不确认论文实际运行此版；未安装/运行公开制品，未做设备或用户线上实验。</p></div>`;
}
export function renderNimbus(scene:string,id:string,p:number){return scene==='cutoff'?renderCutoff(cutoffCases.find(c=>c.id===id)??cutoffCases[0],p):scene==='evidence'?renderEvidence(p):renderPlan(planCases.find(c=>c.id===id)??planCases[0],p)}
