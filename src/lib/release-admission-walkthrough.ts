/** Fixed-tag static evidence and pure teaching decisions. No real CLI/router/Engine starts. */
export const releaseScenes=[
{id:'router',title:'① Router默认与旧参数：路径不等价',phases:['制品/入口身份','选reorg或legacy','解释policy与旧参数','判参数兼容','请求attempt独立计数','保留回退证据']},
{id:'lora',title:'② LoRA三个入口：alias不等于字段',phases:['父进程真实入口','旧/新字段对象','转换或拒绝','查看警告与新名','固定结构字段','独立验收与回退']},
{id:'entry',title:'③ gRPC、benchmark与实际通信制品',phases:['原入口身份','新旧协议或脚本','固定tag兼容检查','真实运行路径未知','冷态完整性证据','独立准出与回退']}
] as const;
export const routerCases=[
{id:'default',label:'裸初始化：reorg / power_of_two'},
{id:'reject',label:'reorg + cache_aware + 旧uncached字段：拒绝'},
{id:'legacy',label:'显式legacy + 同一旧参数组合：静态测试通过'},
{id:'pre-response',label:'首响应前可重试：原请求与两次attempt'},
{id:'mid-stream',label:'已开始输出：不能用重试续流'}
] as const;
export function router(id:string){const legacy=id==='legacy',old=id==='reject'||legacy,ok=id!=='reject',stream=id==='mid-stream',retry=id==='pre-response';return{legacy,old,ok,stream,retry,mode:legacy?'legacy':'reorg',policy:old?'cache_aware':'power_of_two',attempts:!ok?0:retry?2:1}}
export const loraCases=[
{id:'cli',label:'CLI旧alias：转换及警告'},
{id:'engine',label:'Engine旧kwargs：转换及警告'},
{id:'direct',label:'直接ServerArgs旧字段：不兼容'},
{id:'duplicate',label:'Engine新旧同一参数重复：TypeError'},
{id:'new',label:'直接ServerArgs新字段：字段名匹配'}
] as const;
const mappings=[['max_loaded_loras','max_host_loras','12'],['max_loras_per_batch','max_device_loras','3'],['lora_eviction_policy','device_lora_eviction_policy','fifo']] as const;
export function lora(id:string){return{ok:id!=='direct'&&id!=='duplicate',warnings:id==='engine'||id==='cli'?3:0,converted:id==='engine'||id==='cli',duplicate:id==='duplicate',direct:id==='direct',newOnly:id==='new'}}
export const entryCases=[
{id:'python',label:'旧Python native gRPC bridge：移除'},
{id:'rust',label:'native gRPC Rust路径：仍需准入与协议'},
{id:'encoder',label:'encoder gRPC是另一入口'},
{id:'bench',label:'三个benchmark旧入口：暂时shim'},
{id:'removed',label:'offline_throughput入口：已移除'},
{id:'tent-old',label:'TENT旧加载库：字段不改变选路'},
{id:'tent-new',label:'TENT支持库：字段可改变候选不证明物理端口'}
] as const;
const cell=(title:string,txt:string,tone='pending')=>`<div class="ra-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="ra-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="ra-badge ${tone}">${txt}</span>`;
function renderRouter(id:string,p:number){const a=router(id);
 return `<div data-case="${id}" data-allowed="${a.ok}" data-mode="${a.mode}" data-attempts="${a.attempts}">
 <h4>01 · 固定v1.0.1入口选择，不是所有网关默认</h4><div class="ra-two"><div class="ra-pool"><header><b>父进程/CLI输入对象</b>${pill('仅参数名，不是部署命令','blue')}</header><div class="ra-pods">${pill(a.legacy?'explicit legacy':'default reorg','teal')}${pill(a.policy,'blue')}${a.old?pill('route-by-uncached-tokens','amber'):''}</div><p>裸入口默认PowerOfTwo与max_attempts=2。</p></div><div class="ra-pool"><header><b>固定解析器分支</b>${pill(p>=1?a.mode:'待解析','blue')}</header>${cell('旧参数合同',p>=2?a.old?'需legacy路径':'无旧组合':'待解析',p>=2&&a.old&&!a.legacy?'red':'pending')}${cell('CLI验证',p>=3?a.ok?'局部条件符合':'hard reject':'待核对',p>=3?a.ok?'green':'red':'pending')}</div></div>
 ${result(p>=3?a.ok?a.legacy?'显式legacy兼容对照':'默认/该条件符合':'reorg拒绝旧uncached参数组合':'待判参数兼容','固定tag内Rust CLI测试源码断言：reorg旧组合拒绝、显式legacy对照通过，未执行cargo；legacy将未来移除。不要把有语义的旧参数一律删除，或把局部合格视为实际线上可用。',p>=3?a.ok?'green':'red':'pending')}
 <h4>02 · 同一客户请求 Q17，attempt独立收据（教学）</h4><div class="ra-flow"><div class="blue"><b>Q17</b><small>原始deadline</small></div><span>→</span><div class="${a.retry||a.stream?'amber':'blue'}"><b>Worker A · #1</b><small>${p>=4?a.retry?'首响应前失败':a.stream?'已开始输出后失败':a.ok?'初始尝试':'未运行':'待判'}</small></div><span>→</span><div class="${p>=4&&a.retry?'teal':'pending'}"><b>Worker B · #2</b><small>${p>=4?a.retry?'可重试，继承原截止':a.stream?'不能续流':'未触发':'待判'}</small></div></div>
 ${result('max_attempts=2 = 首尝试 + 最多一次重试',a.retry?'原请求仍只有一个，attempt账本2；作者条件：未发送首响应、未尝试worker、原deadline，实际失败类型和预算还须验证。':a.stream?'已发送响应后不能靠此功能续跑或拼出完整流。':'默认尝试上限不等于每请求实际2次，也不直接适用于外层网关。','blue')}
 <p>准出需要实际父进程路径、镜像digest、解析日志、原始请求完整终态与旧版本回退；这里未启动任何进程。</p></div>`;
}
function renderLora(id:string,p:number){const a=lora(id);
 return `<div data-case="${id}" data-allowed="${a.ok}" data-warnings="${a.warnings}" data-converted="${a.converted}">
 <h4>01 · 三个入口看到相同字段名，处理顺序不同</h4><div class="ra-three">${cell('CLI alias',id==='cli'?'当前入口':'另一路径',id==='cli'?'blue':'pending')}${cell('Engine kwargs',id==='engine'||id==='duplicate'?'当前入口':'另一路径',id==='engine'||id==='duplicate'?'blue':'pending')}${cell('直接ServerArgs',id==='direct'||id==='new'?'当前入口':'另一路径',id==='direct'||id==='new'?'amber':'pending')}</div>
 <h4>02 · 旧字段 → 新结构字段（值是AST fixture的教学对象，非上线配置）</h4><div class="ra-mapping">${mappings.map((m,i)=>`<div><div class="ra-cell ${a.newOnly?'pending':'amber'}"><small>输入对象</small><b>${a.newOnly?m[1]:m[0]}</b><small>${m[2]}${a.duplicate&&i===0?' + 新字段13':''}</small></div><span>→</span><div class="ra-cell ${p>=2?a.ok?'teal':'red':'pending'}"><small>解析后</small><b>${p>=2?a.ok?m[1]:a.duplicate&&i===0?'TypeError':'不进入结构':'待转换'}</b><small>${p>=2&&a.ok?m[2]:'不构造真实Engine'}</small></div></div>`).join('')}</div>
 ${result(p>=3?a.ok?a.converted?'转换为3个新名；各自警告':'新字段名匹配':a.duplicate?'重复新旧字段 → TypeError':'直接ServerArgs旧字段不接受':'检查真实入口',a.duplicate?'实际局部AST translator拒绝同时存在同一参数的新旧名；不是以新值覆盖旧值。':'固定CLI alias静态与Engine translator局部AST执行是不同证据；直接ServerArgs结构是新字段，CLI兼容不能推出结构兼容。',p>=3?a.ok?'green':'red':'pending')}
 <h4>03 · 入口证据范围</h4><div class="ra-two">${cell('实际局部AST','旧三项转换/3警告；重复拒绝；新名原样','blue')}${cell('未执行','完整ServerArgs、Engine、Rust CLI、GPU与真实父进程','amber')}</div><p>需要锁定目标制品与父进程入口，再保留旧配置制品+脚本，匹配请求终态与真实回退。字段匹配不是模型能运行或容量可用。</p></div>`;
}
function renderEntry(id:string,p:number){
 const native=['python','rust','encoder'].includes(id),bench=['bench','removed'].includes(id),tent=!native&&!bench;
 return `<div data-case="${id}">
 ${native?`<h4>01 · native gRPC与encoder入口独立</h4><div class="ra-two"><div class="ra-pool"><header><b>旧Python bridge</b>${pill('sglang.runtime.v1','amber')}</header><p>#52996已移除；native grpc-port / SGLANG_GRPC_PORT没有Rust server时拒绝。</p>${cell('当前对照',id==='python'&&p>=2?'拒绝':'非该入口',id==='python'?'red':'pending')}</div><div class="ra-pool"><header><b>Rust native</b>${pill('sglang.api.v1','teal')}</header><p>独立native协议；Ray、encoder-only和API key组合另有明确约束，不能撤销鉴权规避。</p>${cell('当前对照',id==='rust'&&p>=2?'需独立兼容校验':'非该入口',id==='rust'?'amber':'pending')}</div></div><div class="ra-pool"><b>encoder gRPC · grpc-mode</b><p>只在encoder-only入口成立，是另一协议路径；不能据Python native bridge移除推出所有gRPC删除。</p>${cell('当前对照',id==='encoder'&&p>=2?'独立encoder入口':'非该入口',id==='encoder'?'blue':'pending')}</div>${result('固定serving hook静态校验','没有启动Rust/Python/encoder、连接任何客户端，也不提供规避限制或解除鉴权方案。协议兼容与完整终态各需独立收据。','amber')}`:
 bench?`<h4>01 · benchmark旧入口与当前目标</h4><div class="ra-mapping">${[['serving','server_traffic'],['one_batch_server','server_batch'],['one_batch','model_batch'],['offline_throughput','已移除']].map((m,i)=>`<div><div class="ra-cell amber"><small>原模块</small><b>${m[0]}</b></div><span>→</span><div class="ra-cell ${p>=2?i===3?'red':'teal':'pending'}"><small>v1.0.1</small><b>${p>=2?m[1]:'待核对'}</b><small>${p>=2?i===3?'固定raw 404 + 发布说明':'一版shim / FutureWarning':'固定源码阅读'}</small></div></div>`).join('')}</div>${result(id==='removed'?'旧 offline_throughput 已删除':'三个旧名暂时代理','迁移回归入口及结果解析字段，脚本失败/空输出不记作性能退化；不假定新旧输出同口径。未执行任何benchmark。','amber')}`:
 `<h4>01 · 制品、进程实际加载、物理传输端点三层</h4><div class="ra-flow"><div class="blue"><b>固定Dockerfile</b><small>CUDA 13.4.1 / Mooncake 0.3.14</small></div><span>→</span><div class="${id==='tent-old'?'amber':'teal'}"><b>TENT RDMA</b><small>closest_tier_only</small></div><span>→</span><div class="${id==='tent-old'?'red':'amber'}"><b>${p>=2?id==='tent-old'?'旧库忽略字段':'支持库解释字段':'待核对'}</b><small>实际NIC/rail未证明</small></div></div><p>此逻辑仅opt-in TENT RDMA；未启用TENT不走这些字段，实际可加载独立绑定或Mooncake绑定。新字段存在≠实际库支持；支持库也不保证指定NIC/rail或跨节点性能。</p>${result('作者单节点和硬件证据独立','作者H20微基准在Mooncake main上PFC 161667→0，52.4→48.7 GB/s；已有近端配对4P4D TTFT9020→9034ms。Hopper fusion默认关闭，H200作者2466.5/2686.1 tok/s（开/关）非H20结果。正式PyTorch2.15/CUDA13.4，实际registry digest未验证。','blue')}`}
 <h4>02 · 独立准出与旧制品回退收据（待验证）</h4><div class="ra-two">${cell('候选制品','digest / 真实入口 / 加载库','blue')}${cell('旧制品','预先固定回退版本、脚本、协议与配置','amber')}${cell('运行态收据','冷副本、实际资源与传输端点','pending')}${cell('用户终态收据','原始请求、完整流、SLO及attempt','pending')}</div>
 ${result(p>=5?'本页不授权变更：证据不足则不晋级':'待独立验证','旧制品仍需冷态复验和恢复收据；不能根据CLI静态、作者微基准或配置字段自动修改线上。','amber')}</div>`;
}
export function renderRelease(scene:string,id:string,p:number){return scene==='lora'?renderLora(id,p):scene==='entry'?renderEntry(id,p):renderRouter(id,p)}
