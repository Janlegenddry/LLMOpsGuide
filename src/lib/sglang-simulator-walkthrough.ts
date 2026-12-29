/** CPU teaching reproduction of the checked pure-source fixtures.
 * No SGLang import, model weights, actual predictor training/inference or devices. */
export const simulatorScenes=[
 {id:'intent',title:'① 原生部署意图 → CPU mock → 预测器',phases:['解析原始 CLI/YAML','冻结 TargetExecutionConfig','计算 EP / CPU neutralization','Meta 参数与 dtype 分离','目标 Graph 优先级','预测输入而非 GPU 执行']},
 {id:'dp',title:'② 同8请求：DP均衡与峰值偏斜',phases:['固定同一合成请求集合','按 local rank 分配','求请求数及历史KV','计算 total / peak','形成六维特征向量','同步尾部与预测范围']},
 {id:'calibration',title:'③ 作者 Decode-only 标定与独立准入',phases:['锁定模型与目标','校准和 held-out 分离','核对作者实际误差','辨别均值与逐请求误差','目标变化：拒绝使用旧价格','真实设备独立验收']}
] as const;
export const intentCases=[
 {id:'fixture',label:'原始 CPU fixture：Waterfill隐式DeepEP / TP8 / FP8 KV',phase:'decode',a2a:'deepep',mode:null,json:'full',flag:null,disable:false,pp:1},
 {id:'normal',label:'DeepEP normal + JSON full：强制禁止',phase:'decode',a2a:'deepep',mode:'normal',json:'full',flag:null,disable:false,pp:1},
 {id:'json',label:'全局 disable + 明确 JSON full：JSON覆盖',phase:'decode',a2a:'none',mode:null,json:'full',flag:null,disable:true,pp:1},
 {id:'flag',label:'PP2 Prefill + 明确 breakable：阶段选择覆盖',phase:'prefill',a2a:'none',mode:null,json:null,flag:'breakable',disable:false,pp:2},
 {id:'pp-default',label:'PP2 Prefill 默认：禁止（未明确覆盖）',phase:'prefill',a2a:'none',mode:null,json:null,flag:null,disable:false,pp:2},
 {id:'fp4',label:'NVFP4：只有逻辑枚举，不证明物理池',phase:'decode',a2a:'deepep',mode:null,json:'full',flag:null,disable:false,pp:1}
] as const;
export const dpCases=[{id:'balanced',label:'每 rank 两请求：均衡 [2,2,2,2]'},{id:'skewed',label:'八请求集中一 rank：偏斜 [8,0,0,0]'},{id:'draft1',label:'同偏斜，draft width=1（不改变Decode计数）'}] as const;
export const calibrationCases=[{id:'matched',label:'同受测范围：匹配目标与已标定 Decode-only'},{id:'device',label:'负控：目标设备/软件变化，旧价格不可直接使用'},{id:'load',label:'负控：更高并发/长上下文超出校准'},{id:'phase',label:'负控：新增 Prefill / RDMA P/D 负载'}] as const;
export type IntentCase=typeof intentCases[number];
export function graphState(c:IntentCase){
 if(c.a2a==='deepep'&&c.mode==='normal')return{enabled:false,reason:'DeepEP normal 先禁止',level:0};
 if(c.json!==null)return{enabled:String(c.json).toLowerCase()!=='disabled',reason:'明确 JSON',level:1};
 if(c.flag!==null)return{enabled:String(c.flag).toLowerCase()!=='disabled',reason:'每阶段 backend',level:2};
 if(c.disable)return{enabled:false,reason:'disable flag',level:3};
 return{enabled:!(c.phase==='prefill'&&c.pp>1),reason:'默认：PP>1 Prefill禁用',level:4};
}
export const fixtureIntent=[
 ['attention_backend','flashinfer','flashinfer','torch_native'],
 ['sampling_backend','flashinfer','flashinfer','pytorch'],
 ['moe_a2a_backend','none（Waterfill开）','deepep（有效）','none'],
 ['Waterfill / EPLB','true / true','true / true','false / false'],
 ['冗余专家','8','8','0'],
 ['quantization / KV dtype','fp8 / fp8_e4m3','fp8 / fp8_e4m3','不以 CPU mock 推断目标 dtype'],
 ['Graph · Decode','JSON full','JSON full（目标）','disable=true；清空显式选择'],
 ['disaggregation mode','decode','另按原生拓扑保留','fake transfer（模拟KV metadata）']
] as const;
const requests=Array.from({length:8},(_,i)=>({id:'Q'+(i+1),past:100}));
export function dpState(id:string){
 const balanced=id==='balanced',width=id==='skewed'?4:1,ranks=Array.from({length:4},(_,i)=>balanced?requests.slice(2*i,2*i+2):i===0?requests:[]);
 const count=ranks.map(r=>r.length),work=ranks.map(r=>r.reduce((n,x)=>n+x.past,0));
 const vector=[count.reduce((a,b)=>a+b,0),Math.max(...count),work.reduce((a,b)=>a+b,0),Math.max(...work),count.reduce((a,b)=>a+b,0),1];
 return{ranks,count,work,width,vector};
}
export const dtypeBytes={bfloat16:2,fp8_e4m3:1,fp8_e5m2:1,nvfp4:.5} as const;
export const authorMetrics=[
 {model:'Qwen3.8-Flash-Next-FP8',gpu:10.464,old:11.941,next:10.601,requestOld:16.99,requestNext:3.62,meanOld:14.12,meanNext:1.31},
 {model:'DeepSeek-V4-Flash-FP8',gpu:11.277,old:12.587,next:11.378,requestOld:12.78,requestNext:5.45,meanOld:11.62,meanNext:.90},
 {model:'GLM-5.3 Flash',gpu:13.547,old:16.333,next:13.345,requestOld:22.27,requestNext:8.58,meanOld:20.57,meanNext:1.49}
] as const;
const cell=(name:string,value:string,tone='pending')=>`<div class="si-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="si-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="si-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
function renderIntent(c:IntentCase,p:number){
 const g=graphState(c),kv=c.id==='fp4'?'nvfp4':'fp8_e4m3',bytes=dtypeBytes[kv],shown=p>=1;
 return `<div class="si-intent" data-case="${c.id}" data-graph="${p>=4?g.enabled:''}" data-level="${g.level}" data-kv-bytes="${bytes}">
 <h4>01 · 固定 CPU fixture 的原对象 → 冻结快照 → CPU mock</h4><p class="si-muted">表中是固定95ad0d4源码AST局部函数实际断言使用的 SimpleNamespace，不是服务器运行记录或新部署建议。下方 Graph 独立对照只变选择门。未运行真实 ServerArgs、拓扑fold、权重或模型。</p>
 <div class="si-flow"><div class="${p===0?'blue':'pending'}"><b>原始 ServerArgs</b><small>CLI / YAML parsed</small></div><span>→</span><div class="${p===1?'blue':'teal'}"><b>冻结 execution</b><small>_simulator_execution</small></div><span>→</span><div class="${p===2?'blue':'pending'}"><b>CPU neutralized</b><small>mock / fake</small></div></div>
 <div class="si-table"><header>${['字段','原始fixture','目标快照','CPU侧替换'].map(x=>`<b>${x}</b>`).join('')}</header>${fixtureIntent.map(([field,raw,target,cpu])=>`<div class="si-field"><b>${field}</b><span>${raw}</span><span class="${shown?'teal':'pending'}">${shown?target:'等待捕获'}</span><span class="${p>=2?'blue':'pending'}">${p>=2?cpu:'等待 CPU 替换'}</span></div>`).join('')}</div>
 <div class="si-two">${cell('原始并行字段','TP=8 / EP=1','pending')}${cell('有效 EP-spanning backend','Waterfill → DeepEP → EP=TP=8',p>=2?'green':'pending')}</div><div class="si-rank-strip">${Array.from({length:8},(_,i)=>`<div class="${p>=2?'teal':'pending'}"><small>TP${i}</small><b>${p>=2?'EP'+i:'?'}</b></div>`).join('')}</div><p class="si-muted">EP 解析来自有效 A2A 与并行字段，不是 TargetExecutionConfig 持有 ep_size；实际 native/folded Parallel 只在对应拓扑另行校验。8个格是逻辑位置，不代表已启动8张卡或8个进程。</p>
 <h4>02 · Meta 模型：shape / 参数信息与逻辑dtype，不是物理显存</h4><div class="si-meta"><div><b>自有教学参数 W[2,4]</b><div class="si-tensor">${Array.from({length:8},(_,i)=>`<span>W${Math.floor(i/4)}${i%4}</span>`).join('')}</div><small>8个逻辑元素；仅形状示意，没有真实权重或GPU buffer。</small></div><div>${cell('模型 dtype（独立示例）','BF16 = 2 B / 元素','blue')}${cell('KV dtype（教学独立选择）',kv+' = '+bytes+' B / 元素','teal')}${cell('同8元素逻辑计量','16 B vs '+(8*bytes)+' B','amber')}</div></div><p class="si-muted">模型 dtype 从显式值或 model_config.dtype 解析，不从 quantization=fp8 直接反推；KV dtype 映射失败/auto 才回退模型 dtype。正式旧版未识别 fp8_e4m3，新版1-byte枚举；NVFP4=0.5 byte仅逻辑枚举，不包括 scale、alignment、额外区域或实际分配。Meta 构造不证明真实 kernel、驻留或物理缓存。</p>
 <h4>03 · 目标 Graph 优先级（独立选择条件，不是上方fixture变更）</h4><div class="si-identity">${cell('阶段 / PP',c.phase+' / PP'+c.pp,'blue')}${cell('DeepEP mode',c.a2a+' / '+(c.mode??'未明确'), 'pending')}${cell('JSON / per-phase / disable',String(c.json??'—')+' / '+String(c.flag??'—')+' / '+String(c.disable),'pending')}</div>
 <div class="si-priority">${['DeepEP normal','明确 JSON','每阶段 backend','阶段/全局 disable','默认：PP>1 Prefill禁用'].map((name,i)=>`<div class="${p>=4&&g.level===i?'green':'pending'}" data-priority="${i}" data-selected="${p>=4&&g.level===i}"><small>${i+1}</small><b>${name}</b>${badge(p>=4&&g.level===i?'命中':'—',p>=4&&g.level===i?'green':'pending')}</div>`).join('')}</div>
 ${result(p>=4?'目标 Graph = '+String(g.enabled)+' · '+g.reason:'等待 Graph 解析','CPU mock禁用真实graph并清除显式graph选项；目标布尔值经SchedulerConfig进入预测，不等于真实 CUDA Graph capture 成功。',p>=4?'blue':'pending')}
 <div class="si-flow"><div><b>ModelInfo / Meta</b><small>形状、配置、dtype</small></div><span>→</span><div><b>SchedulerConfig</b><small>native执行快照 / Parallel</small></div><span>→</span><div class="${p===5?'green':'pending'}"><b>预测器输入</b><small>目标字段、workload、标定表；本页不执行</small></div></div>
 </div>`;
}
function renderDP(id:string,p:number){
 const s=dpState(id),base=dpState('balanced'),skew=dpState('skewed'),features=['total count','peak count','total attention work','peak attention work','batch size','is_decode'];
 return `<div class="si-dp" data-case="${id}" data-vector="${s.vector.join(',')}" data-width="${s.width}">
 <h4>01 · 八个合成请求（每条历史KV=100 tokens）</h4><div class="si-rank-strip">${requests.map(x=>`<div class="blue"><b>${x.id}</b><small>KV100</small></div>`).join('')}</div><p class="si-muted">均衡和偏斜使用同一请求集合。固定源码 extract_step_features（实测CPU抽取函数）：Decode 按请求计数，而非每条验证宽度；本例无 CUDA Graph bucket 参数。</p>
 <h4>02 · 同步 step 的局部 rank 对象（idle 也进入组）</h4><div class="si-dp-ranks">${s.ranks.map((rs,i)=>`<div class="si-dp-rank ${p>=3&&s.count[i]===Math.max(...s.count)?'peak':''}" data-dp-rank="${i}" data-count="${s.count[i]}" data-work="${s.work[i]}"><header><b>DP rank ${i}</b>${badge(p>=1?rs.length?'活动 '+rs.length:'idle 0':'待分配',p>=1&&rs.length?'blue':'pending')}</header><div class="si-requests">${p>=1?rs.length?rs.map(x=>`<div class="blue" data-request="${x.id}"><b>${x.id}</b><small>KV ${x.past}</small></div>`).join(''):'<div class="pending">idle · 0 请求</div>':'<div class="pending">等待分配</div>'}</div><div class="si-two">${cell('局部请求数',p>=2?String(s.count[i]):'?',p>=2?'teal':'pending')}${cell('局部历史KV work',p>=2?String(s.work[i]):'?',p>=2?'teal':'pending')}</div></div>`).join('')}</div>
 <div class="si-two">${cell('Decode总请求数 / batch','8 / 8','blue')}${cell('合成每请求 extend 宽度',String(s.width)+'（不乘入Decode count/work）','amber')}</div>
 <h4>03 · total / peak 特征严格分开</h4><div class="si-vector">${features.map((x,i)=>`<div class="${p>=4?(i===1||i===3?'amber':'teal'):'pending'}" data-feature="${i}" data-value="${p>=4?s.vector[i]:''}"><small>${x}</small><b>${p>=4?s.vector[i]:'?'}</b></div>`).join('')}</div><div class="si-two">${cell('均衡向量','['+base.vector.join(', ')+']','blue')}${cell('偏斜向量','['+skew.vector.join(', ')+']','amber')}</div>
 <p class="si-muted">源函数定义：total=sum(count)、peak=max(count)；Decode count=len(exts)，work=sum(pasts)，batch_size=sum(len(exts))。width=4或1的偏斜输入均得相同向量。若带Graph bucket，最忙rank count可被桶化；本例不造显存或实算GPU时延。</p>
 ${result('同步尾部标签 = max(rank forward latency)','训练按同 step_id 收齐所有 rank（含 idle），最慢rank作为监督值。这里只观察 peak work/count，没执行预测器，不能由4倍peak推导4倍TPOT；通信、graph、kernel与实际时延需标定。',p>=5?'blue':'pending')}
 </div>`;
}
function renderCalibration(id:string,p:number){
 const matched=id==='matched';
 return `<div class="si-calibration" data-case="${id}" data-matched="${matched}" data-order-eligible="${p>=4&&matched}">
 <h4>01 · 作者 #58772：held-out 的确切观测边界</h4><div class="si-identity">${cell('设备','4×H20（作者）','blue')}${cell('负载','Decode-only · 每模型812请求','blue')}${cell('匹配trace','58会话×14轮，最多40活跃 · seed42','blue')}</div><p class="si-muted">作者TP4/EP4/attention-DP4、MTP、CUDA Graph、fake KV transfer、关闭overlap；输出16–4743，median输入103808。TPOT按首末内容chunk间隔/(输出token数−1)。GLM两组seed43未纳入，其中一组在759个请求时因retract停止。不是任意业务或完整P/D实验。</p>
 <h4>02 · 平均 TPOT（ms）与逐请求 MAPE 是不同误差</h4><div class="si-author-metrics">${authorMetrics.map(m=>`<div class="si-model"><header><b>${m.model}</b>${badge('作者固定 held-out','blue')}</header><div class="si-metrics"><div><small>实际 GPU 平均 ms</small><b>${m.gpu.toFixed(3)}</b></div><div><small>旧 → 新预测均值 ms</small><b>${m.old.toFixed(3)} → ${m.next.toFixed(3)}</b></div><div><small>逐请求 MAPE</small><b>${m.requestOld.toFixed(2)}% → ${m.requestNext.toFixed(2)}%</b></div><div><small>均值相对误差</small><b>${m.meanOld.toFixed(2)}% → ${m.meanNext.toFixed(2)}%</b></div></div><div class="si-err-bar"><small>逐请求 MAPE · 同30%尺度</small><div><span style="width:${100*m.requestOld/30}%"></span></div><div><span class="new" style="width:${100*m.requestNext/30}%"></span></div></div>${m.model.startsWith('GLM')?'<p class="si-muted">新均值低估；逐请求 MAPE 仍8.58%，并非全部≤5%。</p>':''}</div>`).join('')}</div>
 <h4>03 · 独立准入证据合同（教学门，不是生产资格）</h4><div class="si-checks">${cell('软件/模型/设备身份',id==='device'?'不同：需要重新校准':'假设已匹配',id==='device'?'red':'green')}${cell('形状/并发/上下文',id==='load'?'超出训练域':'假设在已标定域',id==='load'?'red':'green')}${cell('阶段/传输方式',id==='phase'?'加入 Prefill/真实网络':'Decode-only',id==='phase'?'red':'green')}${cell('held-out / 价格表','分别保存；不过拟合单次','teal')}</div>
 ${result(p<4?'等待域匹配':matched?'合同匹配：仅进入离线排序、随后真卡验证':'合同不匹配：旧预测不可直接准入',p<4?'必须独立固定 commit、模型config、dtype、布局、负载、Graph/价格表。':matched?'本文没有训练或运行时间模型、没有执行生产变更；目标H20 96GB/910均未验证。':'缺目标版本/模型/设备/工作负载证据时优先重新标定或真实设备试验，不把预测输出当作实测SLO。',p<4?'pending':matched?'green':'red')}
 <div class="si-two">${cell('OFFLINE','虚拟时间 · 不等于 wall','blue')}${cell('BLOCKING','预测等待 + 实际主机开销','amber')}</div>
 </div>`;
}
export function renderSimulator(scene:string,id:string,phase:number){return scene==='dp'?renderDP(id,phase):scene==='calibration'?renderCalibration(id,phase):renderIntent(intentCases.find(c=>c.id===id)??intentCases[0],phase)}
