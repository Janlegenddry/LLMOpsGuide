import{traces}from'./think-tool-traces.ts';
export const thinkScenes=[
{id:'nonstream',title:'① 完整响应：字面标记与真实opener',phases:['同一decoded字符串','按位置识别边界','旧完整响应字段','新完整响应字段','逐字核对结果','下游契约仍待验']},
{id:'stream',title:'② 跨chunk工具边界：最多10字符lookbehind',phases:['同一自有输入','接收chunk1','接收chunk2 / 工具边界','接收chunk3 / literal','重组reasoning与normal','下游工具与SSE另验']},
{id:'evidence',title:'③ 四detector真实CPU结果与范围',phases:['正式tag与main合并','完整响应负控','流式36条件','真实opener控制','作者独立输入流','尚未执行下游']}
] as const;
export const nonstreamCases=[{id:'nonstream',label:'工具后literal：旧visible误归reasoning'},{id:'opener-tool',label:'真实工具前opener：两版仍正常抽取'},{id:'opener',label:'原fixture显式opener正控（无工具）'}] as const;
export const streamCases=[{id:'split',label:'显式结束后工具marker分两chunk'},{id:'implicit',label:'无显式结束，工具隐式结束thinking'},{id:'no-prefix',label:'thinking未启用，工具marker分块'},{id:'one-chunk',label:'所有原文一个chunk'}] as const;
export const evidenceCases=[{id:'matrix',label:'4类 × 10条件与独立控制'}] as const;
type Trace=typeof traces[keyof typeof traces];
type Row={reasoning:string,normal:string,tail:string|null,stripped:boolean|null};
const detectors=['Glm45','Ling3','Qwen3','Nemotron3'];
export function outputs(id:keyof typeof traces,version:'old'|'new',count=Infinity){const rows=traces[id][version].slice(0,count);return{reasoning:rows.map(r=>r.reasoning).join(''),normal:rows.map(r=>r.normal).join('')}}
export const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const code=(s:string)=>s?esc(s).replaceAll('&lt;think&gt;','<mark class="tt-literal">&lt;think&gt;</mark>').replaceAll('&lt;/think&gt;','<mark class="tt-literal">&lt;/think&gt;</mark>').replaceAll('&lt;tool_call&gt;','<mark class="tt-tool">&lt;tool_call&gt;</mark>'):'<span class="tt-empty">∅（空）</span>';
const cell=(title:string,txt:string,tone='pending')=>`<div class="tt-cell ${tone}"><small>${title}</small><b>${esc(txt)}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="tt-result ${tone}"><b>${esc(title)}</b><p>${esc(txt)}</p></div>`;
const field=(title:string,value:string,tone='pending')=>`<div class="tt-field ${tone}"><small>${title}</small><code>${code(value)}</code></div>`;
function compare(v:'old'|'new',r:{reasoning:string,normal:string},ready:boolean){return `<div class="tt-pool"><header><b>${v==='old'?'v1.0.1 正式旧类':'main 2c06b7e 新类'}</b></header>${field('reasoning_text',ready?r.reasoning:'',v==='old'?'amber':'blue')}${field('normal_text · 尚待下游工具解析',ready?r.normal:'',v==='old'?'pending':'teal')}</div>`;}
function renderNonstream(id:keyof typeof traces,p:number){
 const t=traces[id],raw='raw'in t.input?t.input.raw:'',old=outputs(id,'old'),n=outputs(id,'new'),positive=id!=='nonstream',tool=raw.indexOf('<tool_call>'),opener=raw.indexOf('<think>');
 return `<div data-case="${id}" data-old-reasoning="${esc(old.reasoning)}" data-new-reasoning="${esc(n.reasoning)}" data-same="${old.reasoning===n.reasoning&&old.normal===n.normal}">
 <h4>01 · 实际固定类接收的自有合成decoded字符串（不执行工具）</h4>${field('raw decoded text',raw,'blue')}
 <p>蓝色工具标识、琥珀think字形只用于定位；同一字形的语义取决于位置，不是所有think都是真实推理边界。</p>
 <div class="tt-two">${cell('第一个 opener 字符索引',p>=1?String(opener):'待定位','amber')}${cell('第一个 tool marker 字符索引',p>=1?tool<0?'无工具':String(tool):'待定位','teal')}</div>
 ${result(p>=1?positive?'真正opener在工具之前（或无工具）':'已识别工具边界早于首个literal opener':'比较位置','固定新类完整响应仅在thinking未启用且工具边界更早时保留原普通文本；真opener仍走既有语义。','blue')}
 <h4>02 · 实际CPU detector输出（逐字，不是推测）</h4><div class="tt-two">${compare('old',old,p>=2)}${compare('new',n,p>=3)}</div>
 ${result(p>=4?positive?'控制：两版保持真实reasoning与normal':'旧visible误归reasoning；新普通原文完整':'等待两臂字段','这里只是第一层字符串分配；tool parser、JSON/schema、SSE、HTTP、应用执行和模型质量没有运行。',p>=4?positive?'green':'amber':'pending')}</div>`;
}
function renderStream(id:keyof typeof traces,p:number){
 const t=traces[id],chunks='chunks'in t.input?t.input.chunks:[],seen=p===0?0:p===1?1:p===2?Math.min(2,chunks.length):chunks.length;
 const o=outputs(id,'old',seen),n=outputs(id,'new',seen),steps=(variant:'old'|'new')=>t[variant].slice(0,seen).map((r,i)=>`<div class="tt-pool"><header><b>chunk ${i+1}</b><span class="tt-badge ${r.stripped?'teal':'pending'}">stripped=${r.stripped}</span></header>${field('reasoning Δ',r.reasoning,'amber')}${field('normal Δ',r.normal,'blue')}${variant==='new'?field('lookbehind（最多10字符；识别用）',r.tail??'','teal'):''}</div>`).join('');
 const prev=seen>1?t.new[seen-2]?.tail??'':'',current=seen?chunks[seen-1]:'',already=seen>1&&t.new[seen-2]?.stripped===true,pending=already?'':prev+current;
 return `<div data-case="${id}" data-seen="${seen}" data-old-reasoning="${esc(o.reasoning)}" data-new-reasoning="${esc(n.reasoning)}" data-new-normal="${esc(n.normal)}">
 <h4>01 · 实际输入chunk（原始文本，非网络时序）</h4><div class="tt-chunks">${chunks.map((c,i)=>field('chunk '+(i+1)+(i<seen?' · 已送入':' · 待输入'),c,i<seen?'teal':'pending')).join('')}</div><p>force_reasoning = ${t.input.force}；split示例工具名拆为 &lt;to 与 ol_call&gt;。这里只运行固定纯detector类，不运行实际引擎或工具。</p>
 <h4>02 · 新边界上下文 · tool_start_token长度11，因此保留最多10字符</h4><div class="tt-two">${field('前一chunk尾部（新类）',prev,'blue')}${field('当前chunk',current,'teal')}</div>${field(already?'此前已标记：本chunk不再计算pending':'pending 判定上下文（不重新输出此串）',pending,'blue')}
 ${result('stripped_think_start：识别工具开始后避免字面 opener 重开',seen&&t.new[seen-1].stripped?'新类已记住边界，后续literal保留。注意尾部只在尚未标记时更新，不是累计输出缓冲。':'等待足够上下文；保留识别尾部而不是重复生成字符。','blue')}
 <h4>03 · 两版本真实逐chunk输出轨迹</h4><div class="tt-two"><div><h4>旧 v1.0.1 · 没有该tail</h4>${steps('old')}</div><div><h4>新 main · bounded lookbehind</h4>${steps('new')}</div></div>
 <h4>04 · 已处理chunk字段重组</h4><div class="tt-two">${compare('old',o,seen>0)}${compare('new',n,seen>0)}</div>
 ${result(p>=4?'实际数据：新版本保留literal并保持原有reasoning':'按chunk逐个收据','normal_text不是最终tool_calls；字段正确不证明完整工具JSON、schema、SSE重组或真实HTTP请求。','amber')}</div>`;
}
function renderEvidence(p:number){return `<div data-case="matrix"><h4>01 · 原报告实际AST局部矩阵，每类10项</h4><div class="tt-evidence">${detectors.map(name=>`<div class="tt-pool"><header><b>${name}</b></header><div class="tt-two">${cell('旧 tag · 非流式1+流式9',p>=1?'0/10':'待列','red')}${cell('main · 同条件',p>=2?'10/10':'待列','green')}</div>${cell('显式opener正控',p>=3?'两版1/1':'待列','blue')}</div>`).join('')}</div>${result('0/40 → 40/40；显式opener两版4/4','固定源AST实际运行。额外展示7条trace，四个detector逐步输出完全一致；未把新增展示计入原40项矩阵。','blue')}
 <h4>02 · 作者不同数据来源</h4><div class="tt-two">${cell('作者CPU选择','388 / 391 不同版本','pending')}${cell('每detector作者输入流','127 → 461 / 461','teal')}${cell('作者GLM离线回放','22拦截；余62中58→62','amber')}${cell('合并页checks','250 / 251通过','pending')}</div>
 <p>固定main合并2c06b7e，不是v1.0.1正式发布。仅工具结束thinking的格式，Granite等通用类不全局改；Qwen3/GLM/Nemotron3共享类、Ling3继承GLM。独立#60569 plaintext prefix问题仍有，Rust #62456 Open。作者输入流与本地局部统计不相加。</p>${result('端到端仍未知','工具解析、SSE、HTTP200/stop/[DONE]、应用执行、真实模型质量及生产完整请求率均未由此矩阵证明。','amber')}</div>`;}
export function renderThink(scene:string,id:string,p:number){return scene==='evidence'?renderEvidence(p):scene==='stream'?renderStream((id in traces?id:'split') as keyof typeof traces,p):renderNonstream((id in traces?id:'nonstream') as keyof typeof traces,p)}
