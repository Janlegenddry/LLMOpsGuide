/** Pure arithmetic and author-attributed historical data. No actual candidate execution. */
export const assayScenes=[
{id:'resource',title:'① 历史资源反例：kernel快不等于整栈快',phases:['局部harness','集成引擎','外部reservation','KV块挤占','独立G2拒绝','区分正式活动窗口']},
{id:'gates',title:'② 独立验收：统计、holdout与累计质量',phases:['提案者/独立验收分离','G0–G5 / V执行顺序','配对样本与均值','单次99%下界','全栈质量/资源/身份','晋级或拒绝']},
{id:'history',title:'③ 人工与自动基线：不能拿总倍率当自动增益',phases:['原始人工基线','人工v1','人工v2','自动v3–v6','12/22当前v9复测','边界：离线不是线上SLO']}
] as const;
export const resourceCases=[{id:'historical',label:'作者历史坏kernel：1.10×但全栈−55%'},{id:'bound',label:'教学上限：局部2×，site只占20%'},{id:'transfer',label:'教学负控：局部1.10×但集成损失为负'}] as const;
export function gain(frac:number,speed:number,rho=1,tax=0){const g=1/(1-frac*(1-1/speed))-1;return(1-tax)*(1+rho*g)-1}
export const gateCases=[
{id:'pass',label:'公开/holdout均通过（教学）',pairs:[.38,.39,.40],held:[.38,.39,.40],quality:[.002,.002,.002],same:true},
{id:'noise',label:'均值过线但单次置信下界失败',pairs:[-.3,.3,1.1],held:[.38,.39,.40],quality:[.002,.002,.002],same:true},
{id:'holdout',label:'公开通过、held-out未达到bar',pairs:[.38,.39,.40],held:[.18,.19,.20],quality:[.002,.002,.002],same:true},
{id:'quality',label:'相邻改动均合格，累计质量预算超限',pairs:[.38,.39,.40],held:[.38,.39,.40],quality:[.004,.004,.004],same:true},
{id:'shape',label:'同制品但shape改变，旧证据不成立',pairs:[.38,.39,.40],held:[.38,.39,.40],quality:[.002,.002,.002],same:false}
] as const;
type GateCase=typeof gateCases[number];
export function paired(xs:readonly number[]){const n=xs.length,mean=xs.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(xs.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)),lower=mean-6.965*sd/Math.sqrt(n);return{mean,lower,pass:mean>.25&&lower>0}}
export function gate(c:GateCase){const main=paired(c.pairs),held=paired(c.held),loss=c.quality.reduce((a,b)=>a+b,0);return{main,held,loss,pass:main.pass&&held.pass&&loss<=.010&&c.same}}
export const historyCases=[{id:'baseline',label:'同报告不同实验窗口与分母'}] as const;
const hist=[['v0','人工起点','—',8506],['v1','人工MXFP8','60.07%',13674],['v2','人工并发/prefix','4.53%',14271],['v3','自动MLP','3.55%',14703],['v4','自动输出头','5.41%',15549],['v5','自动替代MLP','2.84%',16234],['v6','自动GEMM','0.90%',16366]] as const;
export function history(){return{auto:[1.0355,1.0541,1.0284,1.009].reduce((a,b)=>a*b,1)-1,total:16604/6116,remaining:144/456}}
const cell=(title:string,txt:string,tone='pending')=>`<div class="as-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="as-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="as-badge ${tone}">${txt}</span>`;
function renderResource(id:string,p:number){
 const historical=id==='historical',v=history();
 if(!historical){const s=id==='bound'?2:1.1,rho=id==='bound'?1:.62,tax=id==='bound'?0:.03,g=gain(.2,s,rho,tax);
 return `<div data-case="${id}" data-gain="${g}"><h4>合成Amdahl示意 · 20% site占比，其他80%不变</h4><div class="as-grid">${Array.from({length:10},(_,i)=>pill(i<2?'site'+(i+1):'其余'+(i+1),i<2?'teal':'blue')).join('')}</div><div class="as-two">${cell('局部速度',s+'×','teal')}${cell('转移ρ / 集成tax τ',rho+' / '+tax,'amber')}</div>${result('整栈理想 gain=1/[1−f(1−1/S)]−1','再用(1−τ)(1+ρg)−1调整；ρ与tax是假设，非真实设备测量。','blue')}${result(p>=3?'净预测 '+(g*100).toFixed(2)+'%':'等待复算','历史作者反例不是这个公式的线性外推。局部2×不是整栈2×；未达到收益门/噪声须拒绝搜索。',p>=3&&g<0?'red':'green')}</div>`;
 }
 return `<div data-case="historical" data-blocks="144" data-remaining="${v.remaining}" data-g2="historical"><h4>01 · 作者开发期历史观察（非正式7.9h活动门禁）</h4><div class="as-two">${cell('局部harness','1.10×','green')}${cell('整栈吞吐',p>=3?'−55%':'待集成观测',p>=3?'red':'pending')}</div>
 <div class="as-two"><div class="as-pool"><header><b>原基线 · 456 blocks</b>${pill('19组×24','blue')}</header><div class="as-grid">${Array.from({length:19},(_,i)=>pill(String(i*24)+'–'+(i*24+23),'blue')).join('')}</div></div><div class="as-pool"><header><b>候选 · ${p>=3?'144':'456'} blocks</b>${pill(p>=3?'6组×24':'待测','amber')}</header><div class="as-grid">${Array.from({length:19},(_,i)=>pill(String(i*24)+'–'+(i*24+23),p>=3&&i>=6?'red':'teal')).join('')}</div></div></div>
 <p>每格24块是本图计数分组，不是实际分配位置。红色13组=312块差额；留存144/456≈31.58%，不能据此线性推出吞吐下降。</p>
 ${result(p>=2?'driver 外部额外reservation 3.05GiB':'集成真实引擎后核对资源收据','作者历史观察：额外保留挤占KV容量；没有本站GPU运行或重现缺陷。','amber')}
 <h4>02 · 历史门禁与正式活动的分母分开</h4><div class="as-two">${cell('历史开发反例',p>=4?'G2约1.5s拒绝':'待核对','red')}${cell('正式首7.9h活动',p>=5?'0正式gate失败 / undo':'另一个观测窗口','blue')}</div>${result('独立G2早拦的动机，不是拦截率','作者50个kernel中46 harness usable、9进入候选池、实际3首选通过，余6未尝试。不能将历史G2拒绝混入正式窗口，也不能说候选全通过。','amber')}</div>`;
}
const kernelG=[['G0','构建'],['G1','harness'],['G2','图replay / 内存'],['G3','真实activation shadow'],['G4','equivalence / 累计text loss'],['G5','配对A/B + KV块']] as const;
const changeV=[['V0','形式/制品'],['V1','真实能力与声明'],['V2','drift'],['V5','全栈质量'],['V6','保留kernel正确性'],['V3','公开与holdout speed'],['V4','token audit'],['V7','封存hash']] as const;
function renderGates(c:GateCase,p:number){
 const g=gate(c),block=(label:string,values:readonly number[],a:ReturnType<typeof paired>)=>`<div class="as-pool"><header><b>${label}</b>${pill(p>=3?a.pass?'单组通过':'不通过':'待算',p>=3?a.pass?'green':'red':'pending')}</header><div class="as-pods">${values.map((n,i)=>pill('pair'+(i+1)+' · '+n.toFixed(2)+'%',n<0?'red':'teal')).join('')}</div>${cell('平均（>0.25%）',p>=2?a.mean.toFixed(3)+'%':'?','blue')}${cell('单次99%下界（>0）',p>=3?a.lower.toFixed(3)+'%':'?',p>=3&&a.lower<=0?'red':'pending')}</div>`;
 return `<div data-case="${c.id}" data-pass="${g.pass}" data-main="${g.main.pass}" data-held="${g.held.pass}" data-loss="${g.loss.toFixed(3)}">
 <h4>01 · 提案Agent → 冻结候选 → 独立测量（作者设计）</h4><div class="as-two">${cell('Agent测量','仅建议，不计入验收','amber')}${cell('独立runner','重建、测量、门禁收据','blue')}</div>
 <div class="as-two"><div class="as-pool"><header><b>kernel G0–G5</b></header><div class="as-gates">${kernelG.map(x=>pill(x.join(' · '),p>=1?'blue':'pending')).join('')}</div></div><div class="as-pool"><header><b>change V0–V7 · 实际执行顺序</b></header><div class="as-gates">${changeV.map(x=>pill(x.join(' · '),p>=1?'teal':'pending')).join('')}</div></div></div><p>原文Table2/3执行顺序；既有kernel重查正确性，不逐个重新测速。声明放弃prefix/KV有条件可接受不代表生产能力合同允许，研究验收仍非安全沙箱证明。</p>
 <h4>02 · 三对合成AB/BA增量，标准与held-out独立</h4><div class="as-two">${block('公开样本',c.pairs,g.main)}${block('held-out',c.held,g.held)}</div><p>本图t df2=6.965，单次下界 mean−t×sd/√3。均值须严格大于0.25%且下界>0，不要求下界>bar。论文至少3最多8对，bar另受噪声约束；每look 99%并非全序贯99%。实际numerics门槛3%，此图仅教学same/kernel示意。</p>
 <h4>03 · 固定质量原点，而非每步清零</h4><div class="as-grid">${c.quality.map((x,i)=>pill('v'+(i+1)+' +'+x.toFixed(3),p>=4?'amber':'pending')).join('')}${pill('累计 '+g.loss.toFixed(3),p>=4&&g.loss>.010?'red':'blue')}${pill('总预算 .010','green')}</div>
 ${result(p>=4?c.same?'制品/负载身份不变':'shape64 → 192：旧证据失效':'核对身份',p>=4?'逐次质量小于预算不代表累计；真实资源和质量门另外保留。作者旧接受项换工作点收益改变。':'规则只展示必要合取，不执行模型。',p>=4&&!c.same?'red':'blue')}
 ${result(p>=5?g.pass?'教学门均通过；不可直接上线':'教学合取拒绝':'等待全部独立证据',p>=5?'真实生产还需完整流、SLO、冷态与授权发布。':'不是实际Assay源码运行或真实统计样本。',p>=5?g.pass?'green':'red':'pending')}</div>`;
}
function renderHistory(p:number){const h=history();return `<div data-case="baseline" data-auto="${h.auto}" data-total="${h.total}"><h4>01 · 12/18 首7.9h · 同表作者单session与配对增量各列</h4><div class="as-history">${hist.map((r,i)=>`<div class="as-pool ${p<Math.min(3,i)?'pending':i>=3?'teal':i>0?'amber':'blue'}"><header><b>${r[0]} · ${r[1]}</b>${pill(i<3?'人工':'自动',i<3?'amber':'teal')}</header><div class="as-hbar"><span style="width:${p>=Math.min(3,i)?r[3]/17000*100:0}%"></span><b>${p>=Math.min(3,i)?r[3]+' tok/s':'待评估'}</b></div><small>paired增量 ${p>=Math.min(3,i)?r[2]:'待记录'}</small></div>`).join('')}</div>
 ${result(p>=3?'自动四项复合 +'+(h.auto*100).toFixed(1)+'%':'等待累计自动配对结果','人工+60.07%/+4.53%不算自动；未配对v2→v6约14.7%不是统计确认值。','teal')}
 <h4>02 · v2论文新增12/22单session复测（独立于首7.9h）</h4><div class="as-three">${cell('默认 · context262144',p>=4?'6116 tok/s':'待复测','amber')}${cell('原始 · context4096',p>=4?'8456 tok/s':'待复测','blue')}${cell('当前v9 · context4096',p>=4?'16604 tok/s':'待复测','teal')}</div>
 ${result(p>=4?'当前 / 默认 ≈ '+h.total.toFixed(2)+'×':'另一窗口待复测','包含人工原点与不同context约束；不能称纯自动算法收益。v9新增3项paired +1.20/+0.27/+0.53%；两轮不同测量不能混成同窗。','amber')}
 <p>单RTX5090 32GB / Qwen3.5-4B / 1536 ShareGPT离线固定输出128，全部同时到达。延迟只记录，非SLO门；不是企业线上或H20/910实测。全栈质量数据并非v6重新跑所有准确率；旧已接受kernel只逐一复查正确性而非速度。</p></div>`;}
export function renderAssay(scene:string,id:string,p:number){return scene==='gates'?renderGates(gateCases.find(c=>c.id===id)??gateCases[0],p):scene==='history'?renderHistory(p):renderResource(id,p)}
