/** Fixed formal batch_exists CPU fixture, and independently synthetic placement
 * and service evidence contracts. No allocator, engine, network or fault injection. */
type Page=[string,string];
export const striped:Page[]=Array.from({length:12},(_,i)=>{const s=['B','A','C'][i%3];return[s,s]});
export const cohort:Page[]=Array.from({length:12},(_,i)=>{const s=['A','C','B'][Math.floor(i/4)];return[s,s]});
export const split:Page[]=[['A','B'],['A','A'],['A','A'],['A','A']];
export const localMulti:Page[]=[['A1','A2'],['A2','A1'],['C1','C1'],['C1','C1']];
export function prefixState(pages:Page[],lost:Set<string>){
 const objects=pages.flatMap(([k,v],i)=>[{page:i,type:'K',segment:k,alive:!lost.has(k)},{page:i,type:'V',segment:v,alive:!lost.has(v)}]);
 const complete=pages.map(([k,v])=>!lost.has(k)&&!lost.has(v)),hole=complete.findIndex(x=>!x),prefix=hole===-1?pages.length:hole;
 return{objects,complete,prefix,alive:objects.filter(x=>x.alive).length,total:objects.length,pages:pages.length};
}
export const placementScenes=[
 {id:'prefix',title:'① 单段故障：尚存对象与连续前缀',phases:['同一逻辑页集合','映射到实际物理K/V对象','教学失去一个虚拟段','数仍存在的物理对象','按页从头找到首缺口','核对连续前缀边界']},
 {id:'local',title:'② LOCAL_FIRST：host 优先 ≠ segment 一致',phases:['核对writer host与条件','按每key教学hash选择起点','显式preferred先行','容量约束与回退','输出逐对象选择','检查段级/host级边界']},
 {id:'service',title:'③ 缓存恢复、重算与业务SLO是三份账',phases:['固定合成请求','独立核对连续页','核验读或回退重算','核对请求完整终态','对照目标SLO','区别作者实验与服务资格']}
] as const;
export const prefixCases=[{id:'compare',label:'12页条带 vs 成组：同失B段'},{id:'normal',label:'正控：全部虚拟段可读'},{id:'split',label:'4页首个K/V分放：缺一个对象也断前缀'},{id:'host',label:'同host两个segment，单段缺失仍断前缀'}] as const;
export const localCases=[{id:'host',label:'LOCAL_FIRST：同host不同key hash起点'},{id:'overflow',label:'LOCAL_FIRST：本地容量耗尽后选远端'},{id:'preferred',label:'显式 preferred 远端段领先本地host'},{id:'replicas',label:'replica_num非1：不进入此host优先分支'},{id:'unknown',label:'writer host identity未解析：不能推断本地优先'}] as const;
export const serviceCases=[
 {id:'zero-good',label:'0缓存 + 全部及时正确重算 → 可合格',exists:0,read:0,recompute:true,terminal:true,correct:true,latency:1},
 {id:'partial',label:'8连续页 + 重算剩余4页 → 可合格',exists:8,read:8,recompute:true,terminal:true,correct:true,latency:1},
 {id:'slow',label:'0缓存 + 重算完成但3s超SLO → 不合格',exists:0,read:0,recompute:true,terminal:true,correct:true,latency:3},
 {id:'bad-terminal',label:'12连续页 + 请求未完整结束 → 不合格',exists:12,read:12,recompute:false,terminal:false,correct:true,latency:1},
 {id:'bad-read',label:'12页存在但内容/身份未核验 → 不合格',exists:12,read:0,recompute:false,terminal:true,correct:false,latency:1}
] as const;
export const sourceExperiment=[{name:'默认放置',survived:188547,total:281171,prefix:0,sessions:0,p90:.305},{name:'关闭候选批次亲和',survived:197642,total:281171,prefix:39.5,sessions:17,p90:.516}] as const;
export const expectedSeven=Array.from({length:7},(_,i)=>(2/3)**(i+1)).reduce((a,b)=>a+b,0)/7;
const keyResidues=[{key:'p0·K',residue:0},{key:'p0·V',residue:1},{key:'p1·K',residue:1},{key:'p1·V',residue:0}] as const;
export function localityState(id:string){
 const active=id!=='unknown'&&id!=='replicas',capacities:Record<string,number>={A1:id==='overflow'?1:2,A2:id==='overflow'?1:2,C1:4};
 const remaining={...capacities};const placements=keyResidues.map(({key,residue})=>{
  const local=residue===0?['A1','A2']:['A2','A1'],order=active?[...new Set([...(id==='preferred'?['C1']:[]),...local,'C1'])]:[];
  const chosen=order.find(x=>remaining[x]>0)??null;if(chosen)remaining[chosen]--;
  return{key,residue,order,chosen,remaining:{...remaining}};
 });
 return{active,capacities,placements,remaining};
}
type ServiceCase=typeof serviceCases[number];
export function serviceState(c:ServiceCase){
 const restored=c.read+(c.recompute?12-c.read:0);
 return{restored,recomputed:c.recompute?12-c.read:0,qualified:restored===12&&c.terminal&&c.correct&&c.latency<=2};
}
const cell=(name:string,value:string,tone='pending')=>`<div class="hp-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="hp-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="hp-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
function layout(label:string,id:string,pages:Page[],lost:Set<string>,phase:number){
 const state=prefixState(pages,phase>=2?lost:new Set()),mapping=phase>=1,segments=[...new Set(pages.flat())].sort();
 return `<div class="hp-layout" data-layout="${id}" data-alive="${state.alive}" data-total="${state.total}" data-prefix="${state.prefix}"><header><b>${label}</b>${badge('虚拟页 · '+pages.length,'blue')}</header>
 <div class="hp-segments">${segments.map(seg=>`<div class="hp-segment ${phase>=2&&lost.has(seg)?'lost-segment':''}" data-segment="${seg}"><header><b>Segment ${seg}</b>${badge(phase>=2&&lost.has(seg)?'缺失':'可发现',phase>=2&&lost.has(seg)?'red':'green')}</header><small>${id==='host'?(seg.startsWith('A')?'Host H0（共宿）':'Host H1'):'独立虚拟段'}</small><div class="hp-object-grid">${state.objects.filter(o=>o.segment===seg).map(o=>`<div class="hp-object ${!mapping?'pending':o.alive?o.type==='K'?'blue':'teal':'red'}" data-object="p${o.page}${o.type}" data-alive="${o.alive}"><small>${mapping?'p'+o.page:'?'}</small><b>${mapping?o.type:'—'}</b></div>`).join('')}</div></div>`).join('')}</div>
 <div class="hp-two">${cell('存在物理对象',phase>=3?state.alive+'/'+state.total:'待计数',phase>=3?'blue':'pending')}${cell('连续完整前缀页',phase>=4?state.prefix+'/'+state.pages:'待扫描',phase>=4?'green':'pending')}</div>
 <div class="hp-pages" aria-label="从p0开始扫描逻辑页">${pages.map(([k,v],i)=>{const complete=state.complete[i],pre=phase>=4&&i<state.prefix,first=phase>=4&&i===state.prefix;return `<div class="${pre?'green':first?'red':'pending'}" data-page="${i}" data-complete="${complete}" data-prefix-page="${pre}"><header><b>p${i}</b><small>${phase>=4?pre?'可连续':first?'首缺':'缺口后':'待扫描'}</small></header><div class="hp-kv-pair"><span class="${phase>=2&&lost.has(k)?'red':'blue'}">K·${mapping?k:'?'}</span><span class="${phase>=2&&lost.has(v)?'red':'teal'}">V·${mapping?v:'?'}</span></div></div>`}).join('')}</div>
 </div>`;
}
function renderPrefix(id:string,p:number){
 const normal=id==='normal',lost=new Set(normal?[]:id==='host'?['A2']:['B']);
 return `<div class="hp-prefix" data-case="${id}">
 <h4>同一个教学失段事件：${normal?'无缺失（正控）':id==='host'?'A2（同host的另一个A1仍在）':'B（仅虚拟段）'}</h4>
 <p class="hp-muted">以下4个虚拟布局精确复用固定v1.0.1 batch_exists 的AST局部函数fixture。K/V为本教学MHA的两个必需对象；MLA、split-head、unified布局的每页物理对象数可能不同，不从这里推出真实模型布局。</p>
 ${id==='split'?layout('首个K/V分在A/B','split',split,lost,p):id==='host'?layout('同一Host下A1/A2不是同一segment','host',localMulti,lost,p):`<div class="hp-layouts">${layout('条带：B / A / C 周期','stripe',striped,lost,p)}${layout('成组：A×4 / C×4 / B×4','cohort',cohort,lost,p)}</div>`}
 ${result(p<4?'连续性不是对象计数':normal?'正控：所有24对象与12页可连续':id==='split'?'7/8对象仍在，但首个V丢失 → 0/4连续页':id==='host'?'6/8对象仍在，但同host的A2丢失 → 0/4连续页':'同16/24存在对象 → 条带0/12 vs 成组8/12','形式化逻辑：任一必需对象存在性非1时，按每页required对象数确定首个不完整页。这里是存在性/连续性边界，不是已经读出、内容校验或业务成功。',p>=4?'blue':'pending')}
 </div>`;
}
function renderLocal(id:string,p:number){
 const s=localityState(id),n=p<3?0:p===3?2:4;
 return `<div class="hp-local" data-case="${id}" data-active="${s.active}" data-placements="${s.placements.map(x=>x.chosen??'?').join(',')}">
 <h4>01 · 正式 v0.3.14 主机优先分支（局部源码条件）</h4><div class="hp-identity">${cell('LOCAL_FIRST 或 prefer_same_node','开启（教学条件）','blue')}${cell('memory replica_num',id==='replicas'?'非1':'1',id==='replicas'?'red':'green')}${cell('writer_host_id',id==='unknown'?'未解析':id==='replicas'?'此分支未解析':'H0',!s.active?'red':'green')}</div>
 ${result(s.active?'进入有条件的host顺序':'不推断这条host优先路线',s.active?'config.host_id 优先，否则已登记host；从writer host开始有序host环绕。':'非1副本或writer身份为空时，本站不模拟其余正式分配规则。',s.active?'teal':'red')}
 <h4>02 · 每个key有独立起始segment，容量逐对象扣除</h4><div class="hp-hosts"><div><header><b>Host H0 · writer</b></header><div class="hp-segments"><div class="hp-segment"><b>Segment A1</b>${cell('教学容量',String(s.capacities.A1)+' slots','blue')}<div class="hp-object-grid">${s.placements.slice(0,n).filter(x=>x.chosen==='A1').map(x=>`<div class="hp-object blue"><b>${x.key}</b></div>`).join('')}</div></div><div class="hp-segment"><b>Segment A2</b>${cell('教学容量',String(s.capacities.A2)+' slots','blue')}<div class="hp-object-grid">${s.placements.slice(0,n).filter(x=>x.chosen==='A2').map(x=>`<div class="hp-object teal"><b>${x.key}</b></div>`).join('')}</div></div></div></div><div><header><b>Host H1 · 后续远端</b></header><div class="hp-segment"><b>Segment C1</b>${cell('教学容量',String(s.capacities.C1)+' slots','amber')}<div class="hp-object-grid">${s.placements.slice(0,n).filter(x=>x.chosen==='C1').map(x=>`<div class="hp-object amber"><b>${x.key}</b></div>`).join('')}</div></div></div></div>
 <div class="hp-order">${s.placements.map((x,i)=>`<div><header><b>${x.key}</b><small>预设 hash%2 = ${x.residue}</small></header><div class="hp-candidates">${p>=1&&s.active?x.order.map((seg,j)=>`<span class="${i<n&&x.chosen===seg?'green':'pending'}">${j+1}·${seg}</span>`).join('<b>→</b>'):'<span class="pending">顺序未推断</span>'}</div><small>${i<n?x.chosen?'选 '+x.chosen+' · 剩余 A1/A2/C1 = '+Object.values(x.remaining).join('/'):'未知：不模拟其他分配器':'待逐候选分配'}</small></div>`).join('')}</div>
 <p class="hp-muted">固定正式代码 host 内按 std::hash(key)%segment数取起始位置。这里只指定合成余数0/1，不计算具体C++哈希或运行正式分配器；每对象假设1slot。显式preferred领先并去重，随后处理容量、排除等真实约束（本例只算容量）。</p>
 ${result(p<4?'等待逐key选择结果':!s.active?'无可证host顺序，不推断放置':id==='overflow'?'H0容量耗尽 → 后续对象选择C1':id==='preferred'?'显式preferred C1领先 → 可先落远端':'同一Host H0，仍分散 A1 / A2','LOCAL_FIRST是有条件的host locality，不是段级批次一致性、复制或失段恢复。',p>=4?'blue':'pending')}
 <h4>03 · 历史候选与正式版本不可混</h4><div class="hp-two">${cell('正式 Mooncake v0.3.14','LOCAL_FIRST · host顺序','green')}${cell('历史 #6070 / #55072','已关闭 · 未合并','red')}</div><p class="hp-muted">关闭候选采用相同非空affinity ID的段排序、显式偏好优先；新写缺失对象才put，旧对象不迁移；不同写批、跨rank与容量依然可打散。它不等于当前正式版本支持段级批次原子性。</p></div>`;
}
function renderService(c:ServiceCase,p:number){
 const s=serviceState(c);
 return `<div class="hp-service" data-case="${c.id}" data-qualified="${p>=4?s.qualified:''}" data-recomputed="${s.recomputed}" data-restored="${s.restored}">
 <h4>01 · 自有合成请求：需要12页，SLO=2s（教学值）</h4><div class="hp-service-pages">${Array.from({length:12},(_,i)=>`<div class="${p>=2&&i<c.read?'green':p>=2&&c.recompute?'amber':'pending'}" data-service-page="${i}" data-state="${p>=2?i<c.read?'read':c.recompute?'recompute':'unknown':'pending'}"><b>p${i}</b><small>${p>=2?i<c.read?'校验读':c.recompute?'重算':'未核验':'待核验'}</small></div>`).join('')}</div>
 <div class="hp-identity">${cell('连续存在性边界',p>=1?c.exists+'/12':'?','blue')}${cell('独立实际有效读页',p>=2?c.read+'/12':'?',p>=2&&c.read===c.exists?'green':'pending')}${cell('回退重算页',p>=2?String(s.recomputed):'?',p>=2?'amber':'pending')}</div>
 <div class="hp-identity">${cell('恢复后的完整页',p>=2?s.restored+'/12':'?',p>=2&&s.restored===12?'green':'pending')}${cell('独立完整终态/正确性',p>=3?(c.terminal&&c.correct?'通过':'未通过'):'?',p>=3?(c.terminal&&c.correct?'green':'red'):'pending')}${cell('教学延迟 / SLO',p>=4?c.latency+'s / 2s':'?',p>=4?(c.latency<=2?'green':'red'):'pending')}</div>
 ${result(p<4?'等待三份独立收据':s.qualified?'合格：正确完整 + 数据恢复 + 达到教学SLO':'不合格：任一必要证据缺失','这里只比较合成布尔和整数，不模拟真实TTFT/TPOT；实际验收另需完整输出、客户端观测同口径、业务正确性、取消/回收及资源成本。',p>=4?(s.qualified?'green':'red'):'pending')}
 <h4>02 · 作者 B300 单次实验：对象存在与L3连续命中分开</h4>
 <div class="hp-author">${sourceExperiment.map(x=>`<div><header><b>${x.name}</b>${badge('作者单次对照','blue')}</header><div class="hp-two">${cell('存在对象',x.survived+'/'+x.total+'（'+(100*x.survived/x.total).toFixed(2)+'%）','blue')}${cell('故障后连续 L3 hit',x.prefix.toFixed(1)+'%','teal')}${cell('会话命中数',x.sessions+'/20','blue')}${cell('control P90 prefetch',x.p90.toFixed(3)+'s','amber')}</div><div class="hp-bars"><small>物理对象存在比例 / 连续 L3 hit（100%同尺度）</small><div><span style="width:${100*x.survived/x.total}%"></span></div><div><span class="continuous" style="width:${x.prefix}%"></span></div></div></div>`).join('')}</div><p class="hp-muted">作者 MiniMax-M3.1-Flash、一B300节点、单次单segment失段对照；两组 control 暖态L3为98.95%，无重复置信区间、完整请求质量或业务goodput。0→39.5%仅关闭未合并批次affinity候选，不是 LOCAL_FIRST 或正式版结果。</p>
 <div class="hp-two">${cell('7等长独立批次 · 假设 q=2/3','Σ qⁱ/7 = '+(expectedSeven*100).toFixed(4)+'%','blue')}${cell('作者单次观察','39.5%（不是理论期望）','amber')}</div><p class="hp-muted">数学期望假设独立、等长、单副本且每批共同生存；不外推真实拓扑、写批长度、混合KV池或生产恢复。</p></div>`;
}
export function renderHiCachePlacement(scene:string,id:string,phase:number){return scene==='local'?renderLocal(id,phase):scene==='service'?renderService(serviceCases.find(c=>c.id===id)??serviceCases[0],phase):renderPrefix(id,phase)}
