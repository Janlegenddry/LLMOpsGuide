/** Own synthetic token timeline + fixed-source pure metadata helper semantics.
 * No actual model, serving, weight updates, GPU or NPU. */
export const attributionScenes=[
 {id:'single',title:'① 单次更新：旧 forward / pending / 已提交 / span',phases:['旧版本已经提交','旧 forward 完成，结果待提交','全局版本更新（只见已提交长度）','候选给在途结果保存旧版本','按实际保留token提交','独立逐token核对返回span']},
 {id:'multiple',title:'② 同暂停两次更新与 grammar 截断',phases:['旧输出及真实计算版本','候选槽入队，未提交','第一次版本事件 v2','第二次更新 v3（保留首次标签）','真实保留行提交 / 丢弃候选','检查零长度版本与最终标签']},
 {id:'evidence',title:'③ 作者A100、CPU与独立review证据',phases:['固定公开版本与来源','独立实际版本界标','同文本不同归属反例','控制组与结论','实验规模及适用范围','正确性/SLO仍须独立验收']}
] as const;
export const singleCases=[{id:'one',label:'旧已提交4 + 旧pending1 + 新2',initial:4,pending:1,slots:1,updates:1,next:2},{id:'none',label:'无pending输出（正确控制）',initial:4,pending:0,slots:0,updates:1,next:2}] as const;
export const multipleCases=[{id:'two',label:'同pause v1→v2→v3；旧pending1',initial:4,pending:1,slots:1,updates:2,next:2},{id:'grammar',label:'grammar四槽只保留101/102；新1',initial:0,pending:2,slots:4,updates:2,next:1},{id:'middle',label:'middle chunk 旧输出0（正确控制）',initial:4,pending:0,slots:0,updates:2,next:2}] as const;
export const evidenceCases=[{id:'a100',label:'原作者 A100：实际边界与声明边界'},{id:'cpu',label:'候选作者 CPU：13配对与语法截断回归'},{id:'review',label:'独立review RTX4060 Ti：边界与限制'}] as const;
type Case=typeof singleCases[number]|typeof multipleCases[number];
type Span={version:string,start:number,end:number};
type Event={version:string,end:number};
/** Same observed half-open-span behavior as fixed Python helper for nonempty output. */
export function computeSpans(events:Event[],current:string,count:number):Span[]{
 const spans:Span[]=[];for(const change of [...events,{version:current,end:count}]){
  const end=Math.min(change.end,count),last=spans.at(-1);
  if(last&&end<=last.end)continue;
  if(last&&last.version===change.version){last.end=end;continue}
  spans.push({version:change.version,start:last?.end??0,end});
 }return spans;
}
export function tokenState(c:Case){
 const current=c.updates===1?'v2':'v3';
 const initial=Array.from({length:c.initial},(_,i)=>({id:11+i,index:i,version:'v1'}));
 const slotIDs=Array.from({length:c.slots},(_,i)=>c.id==='grammar'?101+i:15+i);
 const retained=slotIDs.slice(0,c.pending).map((id,i)=>({id,index:c.initial+i,version:'v1'}));
 const next=Array.from({length:c.next},(_,i)=>({id:c.id==='grammar'?201+i:(c.updates===1?21:31)+i,index:c.initial+c.pending+i,version:current}));
 const tokens=[...initial,...retained,...next],oldEnd=c.initial+c.pending;
 const events:Event[]=c.initial?Array.from({length:c.updates},(_,i)=>({version:'v'+(i+1),end:c.initial})):[];
 const retEvent=c.pending>0?[{version:'v1',end:oldEnd}]:[];
 const base=computeSpans(events,current,tokens.length),candidate=computeSpans([...events,...retEvent],current,tokens.length);
 const labels=(ss:Span[])=>ss.flatMap(s=>Array.from({length:s.end-s.start},()=>s.version));
 const expected=tokens.map(t=>t.version),baseLabels=labels(base),candidateLabels=labels(candidate);
 const oracleSpans:Span[]=[];for(const t of tokens){const last=oracleSpans.at(-1);if(last?.version===t.version)last.end=t.index+1;else oracleSpans.push({version:t.version,start:t.index,end:t.index+1});}
 const mismatches=(ls:string[])=>ls.map((v,i)=>v!==expected[i]?i:-1).filter(i=>i>=0);
 const contiguous=(ss:Span[])=>ss[0]?.start===0&&ss.at(-1)?.end===tokens.length&&ss.every((s,i)=>s.end>=s.start&&(i===0||ss[i-1].end===s.start));
 return{initial,slotIDs,retained,next,tokens,current,oldEnd,events,retEvent,base,candidate,oracleSpans,expected,baseLabels,candidateLabels,baseBad:mismatches(baseLabels),candidateBad:mismatches(candidateLabels),baseContiguous:contiguous(base),candidateContiguous:contiguous(candidate)};
}
const caseFor=(id:string)=>[...singleCases,...multipleCases].find(c=>c.id===id)??singleCases[0];
const cell=(name:string,value:string,tone='pending')=>`<div class="wt-cell ${tone}"><small>${name}</small><b>${value}</b></div>`;
const badge=(text:string,tone='pending')=>`<span class="wt-badge ${tone}">${text}</span>`;
const result=(text:string,desc:string,tone='pending')=>`<div class="wt-result ${tone}"><b>${text}</b><p>${desc}</p></div>`;
const textSpans=(spans:Span[])=>spans.map(s=>s.version+'['+s.start+','+s.end+')').join(' ');
const token=(id:number,index:number|string,v:string,kind='',wrong=false)=>`<div class="wt-token ${v} ${kind} ${wrong?'wrong':''}" data-token="${id}" data-index="${index}" data-version="${v}"><small>${typeof index==='number'?'i'+index:index}</small><b>${id}</b><span>${v}</span></div>`;
const lane=(label:string,desc:string,children:string)=>`<div class="wt-lane"><header><b>${label}</b><small>${desc}</small></header><div class="wt-tokens">${children||'<div class="wt-empty">∅ · 暂无输出</div>'}</div></div>`;
function renderTimeline(c:Case,p:number){
 const s=tokenState(c),version=p<2?'v1':p===2?'v2':s.current;
 const launched=p>=1,retired=p>=4,final=p===5,committed=[...s.initial,...(retired?s.retained:[]),...(final?s.next:[])];
 const displaySlots=launched?s.slotIDs.map((id,i)=>token(id,'槽'+(i+1),'v1',retired?(i<c.pending?'kept':'discarded'):'pending-slot')).join(''):'';
 return `<div class="wt-timeline" data-case="${c.id}" data-committed="${committed.length}" data-pending="${launched&&!retired?c.slots:0}" data-global="${version}" data-first-tag="${p>=2&&launched&&c.slots>0?'v1':''}" data-base-bad="${final?s.baseBad.join(','):''}" data-candidate-bad="${final?s.candidateBad.join(','):''}">
 <h4>01 · 同一条自有合成请求 · 零基输出位置 i0 起</h4><div class="wt-identity">${cell('全局当前权重版本',version,version==='v1'?'blue':version==='v2'?'teal':'purple')}${cell('scheduler 已提交长度',String(committed.length),'blue')}${cell('overlap 在途结果槽',String(launched&&!retired?c.slots:0),'amber')}</div>
 <div class="wt-legend">${badge('v1 · 旧forward','v1')}${badge('v2 · 新/中间','v2')}${badge('v3 · 第二次更新','v3')}${badge('未提交 / 丢弃 / 错归属','red')}</div>
 <div class="wt-lanes">
 ${lane('GPU forward · 实际计算版本',p===0?'此前旧token已算完':p>=4?'旧forward已完成；可开始新区间':'旧forward先完成，本例不模拟设备时间',s.initial.map(t=>token(t.id,t.index,t.version)).join('')+displaySlots+(final?s.next.map(t=>token(t.id,t.index,t.version)).join(''):''))}
 ${lane('Pending result queue · 等待 CPU retire',c.id==='middle'?'中间prefill chunk · 0旧输出':c.id==='none'?'无在途输出':retired?'结果已retire，队列为空':'旧结果未加入 output_ids',!launched||retired?'':displaySlots)}
 ${lane('Scheduler committed · output_ids',committed.length+'个真实保留ID（不按候选槽虚算）',committed.map(t=>token(t.id,t.index,t.version)).join(''))}
 ${lane('返回ID · 最终响应快照',final?'共同ID序列；颜色是真实forward oracle，声明span在下方；非客户端ACK':'未到最终响应证据',final?s.tokens.map(t=>token(t.id,t.index,t.version)).join(''):'')}
 </div><div class="wt-identity">${cell('第一次记录 old_version / len',p>=2?(c.initial?'v1 / '+c.initial:'无 output_ids，不记录'):'待更新',p>=2?'amber':'pending')}${cell('第二次记录 old_version / len',c.updates===2&&p>=3?(c.initial?'v2 / '+c.initial:'无 output_ids，不记录'):'无/尚未到','pending')}${cell('候选首次 pending 标签（历史收据）',p>=2&&c.slots?'v1（首次写；后续不覆写）':'无待保留输出 / 未标记',p>=2&&c.slots?'green':'pending')}</div>
 ${c.id==='grammar'?result('4个候选槽 ≠ 4个输出token',retired?'101/102 实际保留，103/104 未提交；retire只记录真实长度2。ID101/102对应固定候选测试，其他ID为教学。':'4个合成槽等待grammar筛选，不能提前给输出span加4。',retired?'green':'amber'):c.id==='middle'?result('middle prefill 不产出旧token','0新增输出不制造非空span；两次更新之间的v2未实际保留token。','blue'):c.id==='none'?result('无待提交旧输出控制','此条件在作者fixture及独立教学中两种span都正确；不能将所有更新泛化为错。','green'):''}
 ${p>=4?result('retire 后才按实际保留行记账',c.pending?'旧保留数 '+c.pending+'，候选使用首次旧版本v1的事件边界 '+s.oldEnd+'；base只有更新时长度 '+c.initial+'。':'无新增旧输出；多次相同end在span构造时不会产生增长区间。','blue'):''}
 <h4>02 · 同一输出ID序列，三种版本归属视图（终态）</h4>
 ${final?`<div class="wt-span-rows">${[{label:'独立真实forward oracle',span:s.tokens.map(t=>t.version),desc:textSpans(s.oracleSpans),kind:'truth'},{label:'固定 base 声明span',span:s.baseLabels,desc:textSpans(s.base),kind:'base'},{label:'开放候选声明span',span:s.candidateLabels,desc:textSpans(s.candidate),kind:'candidate'}].map(row=>`<div class="wt-span-row" data-view="${row.kind}" data-labels="${row.span.join(',')}"><header><b>${row.label}</b><code>${row.desc}</code></header><div class="wt-tokens">${s.tokens.map((t,i)=>token(t.id,i,row.span[i],'',row.span[i]!==t.version)).join('')}</div></div>`).join('')}</div><div class="wt-two">${cell('base 连续、覆盖 / 独立归属',String(s.baseContiguous)+' / '+(s.baseBad.length?'错误位置 '+s.baseBad.join(','):'一致'),s.baseBad.length?'red':'green')}${cell('候选 连续、覆盖 / 独立归属',String(s.candidateContiguous)+' / '+(s.candidateBad.length?'错误':'一致'),'green')}</div>${result(s.baseBad.length?'HTTP 200 / 相同ID / 连续span仍不能证明版本归属':'负控：两者都准确，不能凭HTTP或长度判断','实际计算代际 oracle 与声明span逐位置比较；这里只修输出token标签，不证明旧KV历史、权重事务、rank一致或服务SLO。',s.baseBad.length?'red':'green')}`:'<div class="wt-empty">等待所有保留token的真实归属，不能提前构造最终span。</div>'}
 </div>`;
}
const a100Rows=[{name:'受影响边界组',pairs:[[78,79],[117,118],[120,121]],bad:3},{name:'无overlap对照',pairs:[[125,125],[114,114],[88,88]],bad:0},{name:'retract对照',pairs:[[119,119],[128,128],[127,127]],bad:0}];
const cpuRows=[{name:'overlap decode',before:'3/3',after:'0/3'},{name:'无overlap',before:'0/3',after:'0/3'},{name:'retract',before:'0/1',after:'0/1'},{name:'两次更新',before:'1/1',after:'0/1'},{name:'5类定位',before:'4/5',after:'0/5'}];
function renderEvidence(id:string,p:number){
 return `<div class="wt-evidence" data-case="${id}">
 <h4>01 · 固定证据来源，不把作者设备实验当作本站运行</h4>
 ${id==='a100'? `<div class="wt-identity">${cell('作者受测','A100 · Qwen2.5-1.5B BF16','blue')}${cell('单位','每个请求256输出token','blue')}${cell('独立界标','旧32无特殊界标；新16/16为界标','teal')}</div><p class="wt-muted">不展示复现配置、真实制品、更新内容或生产操作。作者用实际界标首次出现位置与元数据声明边界比较。</p><div class="wt-evidence-table">${a100Rows.map(r=>`<div><header><b>${r.name}</b>${badge('错 '+r.bad+'/3',r.bad?'red':'green')}</header><div class="wt-identity">${r.pairs.map(([meta,truth],i)=>cell('trial '+(i+1)+' · 声明 / 实际',meta+' / '+truth,meta===truth?'green':'red')).join('')}</div></div>`).join('')}</div>${result('3/3错，实际HTTP均200；两个控制各0/3','作者选择的受测边界，非随机生产错误率。此前固定12/15版本亦3/3复现，不等于所有当前部署受影响。','amber')}`:
 id==='cpu'?`<div class="wt-identity">${cell('作者受测','CPU · FP32 合成Qwen3','blue')}${cell('受测规模','4层，TP1；每trial96 token','blue')}${cell('输出匹配','13配对 · 1248 ID相同','teal')}</div><div class="wt-evidence-table">${cpuRows.map(r=>`<div><header><b>${r.name}</b></header><div class="wt-two">${cell('base 错归属数',r.before,r.before.startsWith('0')?'green':'red')}${cell('候选 错归属数',r.after,'green')}</div></div>`).join('')}</div>${result('作者条件汇总 8/13 → 0/13','不是生产概率。另216项CPU tests +134 subtests、21项适用pre-commit；若干CI跳过，开放候选非正式版。','blue')}`:
 `<div class="wt-identity">${cell('独立 reviewer','RTX4060 Ti 8GB / WSL2','blue')}${cell('模型','FP16 OPT-125M','blue')}${cell('范围','非分布式；无 live spec','amber')}</div><div class="wt-two">${cell('受测边界 base','12/12 错','red')}${cell('候选结果','12/12 正确','green')}${cell('retract 控制','双方2/2正确','teal')}${cell('另9条并发row','切换index27；1152 ID与logprob条目匹配','blue')}</div>${result('独立GPU review 不是最终候选全面验证','review基于另一base a856b04998，已核改变文件hash；无live spec、分布式或NPU覆盖，不能据此宣布用户镜像支持。','amber')}`}
 <h4>02 · 归属、传输、KV 与业务资格分别判卷</h4><div class="wt-two">${cell('计算/写入时序','#50717已merge，非此输出归属','teal')}${cell('输出span归属','#62935开放候选（未merge）','amber')}${cell('KV历史来源','不由output version证明','pending')}${cell('客户端及SLO','独立完整终态 / 正确性 / goodput','pending')}</div>${result(p===5?'下一步：真实独立证据，不在生产服务复现':'等待所有独立证据','本站仅固定函数与教学CPU状态机。未运行作者设备、真实权重更新、模型、NPU、服务、分布式，不能从标签修正推断生产无损切换或性能收益。','blue')}</div>`;
}
export function renderWeightAttribution(scene:string,id:string,phase:number){return scene==='evidence'?renderEvidence(id,phase):renderTimeline(caseFor(id),phase)}
