/** Fixed-source extracted group splitter fixture and independent synthetic readback
 * evidence sets. No actual addresses, weights, NPU, Memcache or requests. */
export const ascendWritebackScenes=[
 {id:'ownership',title:'① PP物理层 → 每组真实descriptor → owner key',phases:['全局PP物理层区间','组内physical layer IDs','真实descriptor累积offset','旧均匀切片与新owner切片','PUT / existence key parity','非空owner与完整性门']},
 {id:'trigger',title:'② 三段证据：P→D、D增量PUT、P再读',phases:['本次P→D交接','D提交输出与完成block','核对作者四个边界试验','真实PUT有无（非总token机械阈值）','两rank key / 8并发作者证据','独立后续GET尚未验证']},
 {id:'reuse',title:'③ 两轮同token：存在性、匹配键、真实GET',phases:['第一次P自己的prefix','D新增KV的共享池写回','下一次P声明必要key集合','检查格式/所有必需组和rank','独立GET与内容身份','完整终态及SLO资格']}
] as const;
export const ownerCases=[
 {id:'main',label:'4物理层 [3,19,20,39]，descriptor 7（固定fixture）',partitions:[20,20],layers:[3,19,20,39],offsets:[0,1,3,6,7]},
 {id:'sparse0',label:'仅PP rank0有group层 [3,7]',partitions:[20,20],layers:[3,7],offsets:[0,2,3]},
 {id:'mtp',label:'仅最后stage [23,39,80]，含MTP extra层80',partitions:[20,20],layers:[23,39,80],offsets:[0,2,5,6]},
 {id:'uneven',label:'非均衡PP分区 [8,12,20]',partitions:[8,12,20],layers:[3,19,20,39],offsets:[0,1,3,6,7]},
 {id:'edge',label:'非均衡 [3,37]；layer3恰为下一stage',partitions:[3,37],layers:[3,19,20,39],offsets:[0,1,3,6,7]}
] as const;
export const triggerCases=[{id:'1151',label:'作者1151总token · 无D PUT'},{id:'1152',label:'作者1152总token · 无D PUT'},{id:'1153',label:'作者1153总token · 无D PUT'},{id:'1167',label:'作者1167总token · 两rank key / rc0'}] as const;
export const reuseCases=[
 {id:'layerwise',label:'作者第一轮：D whole-block，下一P per-layer匹配0'},
 {id:'bulk',label:'作者第二轮：组1双rank可查，缺其他组/PP rank1状态'},
 {id:'exists',label:'教学负控：全部必要key存在，但实际GET证据不足'},
 {id:'terminal',label:'教学负控：实际GET匹配，但完整终态不合格'},
 {id:'positive',label:'教学正控：全部必要key、GET、内容、终态均通过'}
] as const;
type OwnerCase=typeof ownerCases[number];
type Range={rank:number,start:number,end:number,desc:number[]};
export function ownerState(c:OwnerCase){
 const total=c.offsets.at(-1)!,descriptors=Array.from({length:total},(_,i)=>i),boundaries=c.partitions.slice(0,-1).map((_,i)=>c.partitions.slice(0,i+1).reduce((a,b)=>a+b,0));
 const cp=Math.max(1,Math.floor(total/c.layers.length));let start=0;
 const old=c.partitions.map((part,rank)=>{const end=rank===c.partitions.length-1?total:start+part*cp;const range={rank,start,end,desc:descriptors.slice(start,end)};start=end;return range;});
 const cuts=[0,...boundaries.map(b=>{const index=c.layers.findIndex(l=>l>=b);return c.offsets[index===-1?c.layers.length:index]}),total];
 const candidate=cuts.slice(0,-1).map((start,rank)=>({rank,start,end:cuts[rank+1],desc:descriptors.slice(start,cuts[rank+1])})).filter(r=>r.start<r.end);
 const key=(r:Range)=>'demo@pp_rank:'+r.rank;
 return{total,cp,boundaries,cuts,old,candidate,putKeys:candidate.map(key),probeKeys:candidate.map(key),oldKeys:old.map(key)};
}
export function triggerState(id:string){const total=Number(id),put=total===1167;return{total,put,keys:put?['demo@pp_rank:0','demo@pp_rank:1']:[]};}
const groupKeys=['whole-g1-r0','whole-g1-r1'] as const;
const allKeys=[...groupKeys,'whole-g2-r0','state-r1'];
export function reuseState(id:string){
 const layer=id==='layerwise',bulk=id==='bulk',stored=layer||bulk?[...groupKeys]:[...allKeys];
 const required=layer?['layer-g1-r0','layer-g1-r1']:allKeys;
 const found=required.filter(k=>stored.includes(k)),matched=found.length===required.length;
 const get=matched&&(id==='terminal'||id==='positive'),terminal=id==='positive';
 return{stored,required,found,matched,get,terminal,qualified:matched&&get&&terminal,ownPrefix:layer?1152:null};
}
const cell=(name:string,value:string,tone='pending')=>`<div class="aw-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="aw-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="aw-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
const keyRow=(r:Range,old:boolean)=>`<div class="aw-key-row ${r.desc.length?'':'red'}" data-rank="${r.rank}" data-count="${r.desc.length}" data-key="demo@pp_rank:${r.rank}"><header><code>demo@pp_rank:${r.rank}</code>${badge(r.desc.length+' descriptors',r.desc.length?'blue':'red')}</header><small>${old?'旧 raw slice':'真实owner offset'} [${r.start},${r.end})</small><div class="aw-descriptors">${r.desc.length?r.desc.map(d=>`<span class="${r.rank%2?'teal':'blue'}" data-descriptor="${d}">d${d}</span>`).join(''):'<span class="red">∅（空owner仍生成key）</span>'}</div></div>`;
function renderOwnership(c:OwnerCase,p:number){
 const s=ownerState(c),visible=p>=3,layers:readonly number[]=c.layers;
 return `<div class="aw-ownership" data-case="${c.id}" data-old="${s.old.map(x=>x.desc.length).join(',')}" data-candidate="${s.candidate.map(x=>x.desc.length).join(',')}" data-put="${s.putKeys.join(',')}" data-probe="${s.probeKeys.join(',')}">
 <h4>01 · 全局物理层编号与每组层归属不同</h4><div class="aw-partitions">${c.partitions.map((n,i)=>{const start=i?s.boundaries[i-1]:0,end=start+n;return `<div class="${i%2?'teal':'blue'}" style="flex:${n}"><b>PP rank${i}</b><small>global [${start},${end})</small></div>`}).join('')}</div><div class="aw-physical-grid">${Array.from({length:40},(_,i)=>{const on=layers.includes(i),rank=s.boundaries.filter(b=>i>=b).length;return `<span class="${p>=1&&on?rank%2?'teal':'blue':'pending'}" data-layer="${i}" data-group="${p>=1&&on}">${i}</span>`}).join('')}${c.layers.filter(l=>l>=40).map(l=>`<span class="${p>=1?'amber':'pending'}" data-layer="${l}" data-group="${p>=1}">${l}*</span>`).join('')}</div>
 <p class="aw-muted">40格是教学全局物理主层编号0–39，有色数字属于当前group；*是额外MTP物理层，不按stage-local编号切全局区间，额外层留最后stage。不是模型真实权重安排或实际地址。</p>
 <h4>02 · 组内层 [${c.layers.join(', ')}] 对应非均匀descriptor条带</h4><div class="aw-layer-blocks">${c.layers.map((l,i)=>`<div class="${p>=2?(s.boundaries.filter(b=>l>=b).length%2?'teal':'blue'):'pending'}"><b>layer ${l}</b><small>offset [${c.offsets[i]},${c.offsets[i+1]})</small><div class="aw-descriptors">${Array.from({length:c.offsets[i+1]-c.offsets[i]},(_,n)=>`<span>d${c.offsets[i]+n}</span>`).join('')}</div></div>`).join('')}</div><div class="aw-two">${cell('累计 offsets','['+c.offsets.join(', ')+']','blue')}${cell('global partitions / boundaries','['+c.partitions.join(', ')+'] → ['+s.boundaries.join(', ')+']','teal')}</div>
 <h4>03 · 同一group，旧全局平均切片 vs 真实physical层→offset</h4><div class="aw-compare"><div><header><b>正式rc1旧splitter</b>${badge('全局partition × 平均','amber')}</header><p class="aw-muted">caches_per_layer = max(⌊${s.total}/${c.layers.length}⌋,1) = ${s.cp}；按全局partition sizes切每组，仍生成所有rank key。</p>${visible?s.old.map(r=>keyRow(r,true)).join(''):'<div class="aw-empty">等待切片</div>'}${cell('每rank descriptor数',visible?'['+s.old.map(r=>r.desc.length).join(', ')+']':'?',visible&&s.old.some(r=>!r.desc.length)?'red':'pending')}</div>
 <div><header><b>开放#29240候选</b>${badge('physical IDs / offsets','green')}</header><p class="aw-muted">对每个boundary做bisect_left，取真实offset；cuts [${s.cuts.join(', ')}]，只保留 start&lt;end 的owner。</p>${visible?s.candidate.map(r=>keyRow(r,false)).join(''):'<div class="aw-empty">等待owner切片</div>'}${cell('非空owner descriptor数',visible?'['+s.candidate.map(r=>r.desc.length).join(', ')+']':'?',visible?'green':'pending')}</div></div>
 <h4>04 · PUT与existence同一key扩张合同，probe的buffer可为空</h4><div class="aw-two">${cell('PUT key集合',p>=4?s.putKeys.join(' · '):'待验证',p>=4?'blue':'pending')}${cell('probe key集合（无payload）',p>=4?s.probeKeys.join(' · '):'待验证',p>=4?'teal':'pending')}</div>
 ${result(p>=4?'候选仅非空owner生成key；PUT/probe key集合一致':'等待全部owner映射证据',p>=4?'固定局部函数fixture的合成descriptor编号，仅在KV组真实ranges存在时走该分支，其他情况仍有旧fallback。probe存在性不等于实际GET内容。':'组内逐层descriptor的差别不能由全局层数平均推算。',p>=4?'green':'pending')}
 </div>`;
}
const handoff=(step:string,desc:string,tone:string)=>`<div class="aw-hop ${tone}"><b>${step}</b><small>${desc}</small></div>`;
function renderTrigger(id:string,p:number){
 const s=triggerState(id),known=p>=2;
 return `<div class="aw-trigger" data-case="${id}" data-put="${known?s.put:''}" data-keys="${known?s.keys.length:0}">
 <h4>01 · P→D 交接成功 ≠ D 写回 ≠ 下一次 P 读回</h4><div class="aw-hops">${handoff('本轮 P → D','作者日志：P→D transfer成功','green')}<span>→</span>${handoff('D 的增量 PUT',known?s.put?'本选定作者试验有PUT':'本选定作者试验无PUT':'等待实际可保存block',known?s.put?'green':'pending':'pending')}<span>→</span>${handoff('下轮 P GET','必须独立核对D独有KV','amber')}</div><div class="aw-identity">${cell('模型输出HTTP状态','作者多个请求HTTP200','blue')}${cell('D实际完成可保存block','需观察scheduler实际commit/metadata','amber')}${cell('下一P复用资格','不能从PUT或HTTP推导','red')}</div>
 <h4>02 · 作者固定边界试验（总token，不是内部commit计数）</h4><div class="aw-threshold-grid">${triggerCases.map(x=>{const a=triggerState(x.id);return `<div class="${x.id===id?'selected':''}" data-trial="${x.id}" data-put="${a.put}"><header><b>${a.total} total tokens</b>${badge(a.put?'有PUT':'无PUT',a.put?'green':'pending')}</header><div class="aw-two">${cell('实际日志观察',a.put?'2 rank key':'0 PUT','blue')}${cell('返回码',a.put?'rc0':'未执行PUT',a.put?'green':'pending')}</div></div>`}).join('')}</div>
 <p class="aw-muted">作者案例混合组block size含8及1152、LCM1152；只说明相关布局的共同整块长度，不是客户端总token≥1152就必然触发的阈值。固定作者边界1151/1152/1153均无D PUT，1167出现两rank key且rc0；本页不生成实际请求或模拟真实保存调度。</p>
 <div class="aw-store"><header><b>共享池写回收据（抽象key标签，非真实key）</b>${badge(known?s.put?'有两rank写回收据':'本试验无PUT':'待核对',known&&s.put?'green':'pending')}</header><div class="aw-descriptors">${known&&s.put?s.keys.map(k=>`<span class="green">${k}</span>`).join(''):'<span class="pending">∅ · 不把没有触发写回当成功</span>'}</div></div>
 ${result(known?s.put?'作者1167总token：两个rank的PUT rc0':'该作者试验没有D PUT，不能证明写回成功':'等待实际PUT日志','是否出现写回由实际可保存block、组owner及作业结果决定；不由HTTP状态或客户端输出长度自动决定。',known&&s.put?'green':'amber')}
 <h4>03 · 另一组作者并发试验：8/8 HTTP200、0写错日志</h4><div class="aw-two">${cell('8并发长请求','8/8 HTTP200','blue')}${cell('Decode写错日志','0（作者候选试验）','green')}${cell('D独有KV实际GET','未证明','red')}${cell('完整输出/正确性/SLO','未独立验证','red')}</div><p class="aw-muted">仅候选作者在旧v0.35.0rc1镜像手工应用的受测结果（需调整一处hunk），不能归于最终merge版或生产故障率；未验证后续复用或性能收益。</p></div>`;
}
function renderReuse(id:string,p:number){
 const s=reuseState(id),known=p>=3,read=p>=4,done=p===5;
 return `<div class="aw-reuse" data-case="${id}" data-matched="${s.matched}" data-found="${s.found.length}" data-required="${s.required.length}" data-get="${read?s.get:''}" data-qualified="${done?s.qualified:''}">
 <h4>01 · 两轮相同token序列，必须证明D独有块来自共享池</h4><div class="aw-reuse-flow"><div><b>Run1 · P自己prefill</b><div class="aw-token-ribbon">${Array.from({length:8},(_,i)=>`<span class="blue">P${i}</span>`).join('')}</div><small>合成P片段 · 作者实际P自身1152</small></div><div><b>Run1 · D新增KV</b><div class="aw-token-ribbon">${Array.from({length:4},(_,i)=>`<span class="teal">D${i}</span>`).join('')}</div><small>合成D独有片段；与P自己的旧块不同</small></div><div><b>Run2 · P恢复</b><div class="aw-token-ribbon">${Array.from({length:8},(_,i)=>`<span class="blue">P${i}</span>`).join('')}${Array.from({length:4},(_,i)=>`<span class="${read&&s.get?'teal':'pending'}">D${i}</span>`).join('')}</div><small>${read&&s.get?'教学正读取验证':'D独有块未证实读回'}</small></div></div>
 <p class="aw-muted">色块是自有抽象片段，非真实token个数或模型输入。作者第二轮3152 tokens且P/D本地prefix cache reset，P可在共享池命中自己此前1152，不能证明D独有新增KV得到恢复。</p>
 <h4>02 · 写成功的集合与下轮P必要集合（抽象key，不是真实命名）</h4><div class="aw-two"><div class="aw-store"><header><b>D已写入集合</b>${badge('教学抽象','blue')}</header><div class="aw-key-list">${s.stored.map(k=>`<div class="${p>=1?'teal':'pending'}" data-stored="${k}">${p>=1?k:'等待写回收据'}</div>`).join('')}</div></div><div class="aw-store"><header><b>下一P所需集合</b>${badge('严格按身份比较','blue')}</header><div class="aw-key-list">${s.required.map(k=>`<div class="${known?s.stored.includes(k)?'green':'red':'pending'}" data-required="${k}" data-match="${known?s.stored.includes(k):''}">${p>=2?k:'等待需求'}${known?(s.stored.includes(k)?' ✓':' ×'):''}</div>`).join('')}</div></div></div>
 ${id==='layerwise'?result('作者 layerwise：per-layer 与D whole-block exact match=0','教学两种抽象key集合完全不相交；作者P只命中自己原先1152，未命中D独有块。','red'):id==='bulk'?result('作者 whole-block：组1两rank key可查，但P还需要其他组与PP rank1 boundary state','固定fixture的whole-g2-r0缺组反例，另加state-r1教学缺项；作者实际P要求组1–5，且PP rank1缺transfer buffers。PP rank1为stage编号，不是拓扑PP=1。','red'):result('教学对照：所有必需key集合均在存储中','存在性通过只是必要条件，继续核对实际GET与内容身份。','blue')}
 <h4>03 · 完整证据门（作者反例与教学正控分开）</h4><div class="aw-identity">${cell('必要key exact match',known?s.found.length+'/'+s.required.length:'?',known?(s.matched?'green':'red'):'pending')}${cell('D独有KV实际GET / 内容',read?(s.get?'教学通过':'未证明 / 没有GET'):'?',read?(s.get?'green':'red'):'pending')}${cell('完整输出/正确性/SLO',done?(s.terminal?'教学通过':'未证明/不合格'):'?',done?(s.terminal?'green':'red'):'pending')}</div>
 ${result(done?s.qualified?'教学正控全部通过；不是作者实验成功':'未完成可验证的D独有复用': '仍需独立GET和最终请求证据',done&&s.qualified?'合成存在、GET、内容、终态/SLO均为明确假设；真实业务需对应身份、全部必要组/rank与独立读回。':'作者候选 writeback 成功不能推出第二轮D独有GET，存在性和HTTP200也不证明输出完整与正确。',done?(s.qualified?'green':'red'):'pending')}</div>`;
}
export function renderAscendWriteback(scene:string,id:string,phase:number){return scene==='trigger'?renderTrigger(id,phase):scene==='reuse'?renderReuse(id,phase):renderOwnership(ownerCases.find(c=>c.id===id)??ownerCases[0],phase)}
