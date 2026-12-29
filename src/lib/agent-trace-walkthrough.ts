/** Didactic fixed-state reconstruction of selected v0.7.1 CPU observations.
 * All outputs/phase delays are synthetic; no model, real tool, API or tokenizer. */
export type TraceScene='fan-in'|'partial'|'failure'|'tools'|'prefix';
export const traceScenes:{id:TraceScene;title:string;phases:string[]}[]=[
 {id:'fan-in',title:'① 双父 exact：A/B 可并行，C 等全部',phases:['推断两条 exact 边','A/B 已发，C 等待','A 成功，B 未到','B 成功，双父就绪','按 exact cache 替换 C 消息','C 可发送（质量未知）']},
 {id:'partial',title:'② partial：建边不等于消息替换',phases:['匹配 recorded 子串','A 已发，P 等待','A 输出到达 registry','依赖就绪','无 exact cache：保留原消息','P 可发送（质量未知）']},
 {id:'failure',title:'③ A 失败：session 传播，不等于取消全部',phases:['两个 session 与独立 D','A/B 已发，C 等待','A 失败信号，无输出','C skip / 本 session 首因','D preflight skip，E独立','E 可发送，B仍未确认终态']},
 {id:'tools',title:'④ tool_calls 重排：live ID + recorded 结果',phases:['录制 assistant 和工具结果','live 工具调用次序反转','按工具名匹配','替换 tool_call_id','重建消息：保留记录工具输出','可提交消息，不执行外部工具']},
 {id:'prefix',title:'⑤ session marker：共享前缀的隔离对照',phases:['原session相同 system/tool','普通 session 默认不插','重复 session _dup1','unique system/user 前插 marker','工具目录未改变，序列化未知','对比实际token公共前缀，非命中预测']},
];
type EventState='ready'|'waiting'|'sent'|'success'|'failed'|'skipped'|'preflight';
type EventNode={id:string;state:EventState;note:string;};
const states:Record<EventState,string>={ready:'可调度',waiting:'等前驱',sent:'已发 / 未知终态',success:'输出已登记',failed:'失败信号',skipped:'未发 / skip',preflight:'未发 / 待 preflight'};
export function traceFrame(scene:TraceScene,phase:number){
 if(!['fan-in','partial','failure'].includes(scene))throw Error('Not a scheduler scene');
 const partial=scene==='partial',fail=scene==='failure',child=partial?'P':'C',a:EventState=phase===0?'ready':phase===1?'sent':fail?'failed':'success';
 const b:EventState=phase===0?'ready':phase===1||phase===2||fail?'sent':'success';
 const childState:EventState=fail?(phase>=3?'skipped':'waiting'):(phase===5?'sent':phase>=3?'ready':'waiting');
 const parentNodes:EventNode[]=[{id:'A',state:a,note:'s:A · 根请求 / 无父边'},...partial?[]:[{id:'B',state:b,note:'s:B · 独立根 / 无父边'}]];
 const childNode:EventNode={id:child,state:childState,note:partial?'s:P · substring causal':'s:C · 双父 fan-in'};
 const d:EventNode|null=fail?{id:'D',state:phase>=4?'skipped':'preflight',note:'s:D · 本例无父边，尚未发'}:null;
 const e:EventNode|null=fail?{id:'E',state:phase>=5?'sent':'ready',note:'t:E · 另一个 session'}:null;
 const successParents=parentNodes.filter(n=>n.state==='success').length,failedParents=parentNodes.filter(n=>n.state==='failed').length,total=parentNodes.length;
 const substituted=!partial&&!fail&&phase>=4,original=partial?['prefix aaa suffix']:['aaa','bbb'];
 const messages=substituted?['AAA*','BBB*']:original;
 const nodes=[...parentNodes,childNode,...(d?[d]:[]),...(e?[e]:[])];
 return{partial,fail,child,parentNodes,childNode,d,e,total,successParents,failedParents,substituted,original,messages,
   exactIndices:partial?[]:[0,1],sessionFailed:fail&&phase>=3,notifications:fail&&phase>=3?1:0,
   sent:nodes.filter(n=>['sent','success','failed'].includes(n.state)).length,
   skipped:nodes.filter(n=>n.state==='skipped').length};
}
export function toolFrame(phase:number){
 const recorded=[{name:'read',id:'old-a',result:'REC_READ'},{name:'list',id:'old-b',result:'REC_LIST'}];
 const live=[{name:'list',id:'new-b'},{name:'read',id:'new-a'}];
 const mapped=recorded.map(r=>({...r,liveId:live.find(l=>l.name===r.name)!.id}));
 const result=recorded.map(r=>({role:'tool',tool_call_id:phase>=3?mapped.find(x=>x.name===r.name)!.liveId:r.id,content:r.result}));
 return{recorded,live,mapped,result,matched:phase>=2,replaced:phase>=3,executed:0};
}
export function prefixFrame(phase:number){
 const base={system:'COMMON SYSTEM',user:'session task',tools:'相同工具目录'};
 return{original:base,duplicate:{...base,system:phase>=3?'[SESS:two] COMMON SYSTEM':base.system,user:phase>=3?'[SESS:two] session task':base.user},marker:phase>=3,toolSchemaChanged:false,tokenizerRun:false};
}
function node(n:EventNode){
 return '<div class="at-node '+n.state+'" data-event="'+n.id+'" data-event-state="'+n.state+'"><div><b>'+n.id+'</b><small>'+(n.state==='ready'&&['C','P'].includes(n.id)?'依赖就绪 / 待提交':states[n.state])+'</small></div><p>'+n.note+'</p></div>';
}
function registry(f:ReturnType<typeof traceFrame>,phase:number){
 const items=f.parentNodes.map(n=>'<div class="at-reg-item '+n.state+'"><b>'+n.id+'</b><span>'+(n.state==='success'?(n.id==='A'?'AAA*':'BBB*'):n.state==='failed'?'failure · output=None':n.state==='sent'?'未登记': '等待发出')+'</span></div>');
 return '<section class="at-registry"><h4>EventOutputRegistry · 实际消费前驱信号</h4><div class="at-reg-grid">'+items.join('')+'</div><div class="at-gate '+(f.failedParents?'failed':f.successParents===f.total?'success':'waiting')+'"><strong>成功信号 '+f.successParents+' / '+f.total+'</strong><span>'+ (f.failedParents?'失败信号触发异常 · 不造空 output':f.successParents===f.total?'全部成功 → 可继续（实际还需 wait_ms / substitution）':'任一成功信号尚未到，不发送 '+f.child)+'</span></div></section>';
}
function scheduler(scene:TraceScene,phase:number){
 const f=traceFrame(scene,phase),a=f.parentNodes[0],b=f.parentNodes[1];
 const tone=(n:EventNode)=>n.state==='failed'?'#bc5245':n.state==='success'?'#21846d':'#90a9b8';
 // The lines are graph topology; positions are relative to the two event columns. No numeric timings.
 const routes=f.partial?'<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0 V29" stroke="'+tone(a)+'" stroke-width="1.1" fill="none"/><path d="M48 25 L50 31 52 25" stroke="'+tone(a)+'" stroke-width="1" fill="none"/></svg>':'<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M25 0 V13 H50 V29" stroke="'+tone(a)+'" stroke-width="1.1" fill="none"/><path d="M75 0 V13 H50 V29" stroke="'+tone(b)+'" stroke-width="1.1" fill="none"/><path d="M48 25 L50 31 52 25" stroke="#476b82" stroke-width="1" fill="none"/></svg>';
 const edgeText=f.partial?'A → P · substring causal；contains 整段 aaa；不进入 exact cache':'A → C.m0 · exact　/　B → C.m1 · exact';
 const record=f.partial?'<div><b>A recorded</b><code>aaa</code></div><div><b>P 原输入</b><code>prefix aaa suffix</code></div>':'<div><b>A recorded</b><code>aaa</code></div><div><b>B recorded</b><code>bbb</code></div>';
 const cache=f.partial?'无 exact cache：A→P 未记录替换索引':'(A,C) → [0]；(B,C) → [1]';
 const messages=f.fail&&f.sessionFailed?'<div class="at-input-failed">C 不发HTTP；失败信号不是 assistant 空字符串，不能用于替换。</div>':f.messages.map((m,i)=>'<div class="at-message"><small>'+f.child+'.m'+i+' · '+(f.substituted?'live 替换':phase<4?'录制输入 / 待判定':'保留 recorded')+'</small><code>'+m+'</code></div>').join('');
 const extra=f.fail?'<div class="at-islands"><section><h4>同 session · 无父边的后续工作</h4>'+node(f.d!)+'<p>进入 preflight 时看到 s 已失败，仍可能 skip。</p></section><section><h4>独立 session</h4>'+node(f.e!)+'<p>t 没有继承 s 的失败状态。</p></section></div>':'';
 const condition=scene==='failure'?(phase>=3?'本教学分支 s 已失败，首次通知1次。B 早已发出：不宣称取消、成功或失败。':'A/B并行已经发出的状态与尚未preflight的D不同。'):scene==='partial'?'边用于等待，只有完全相等记录才进入 exact substitution cache；存在子串不能直接改写原消息。':'两个根请求可重叠，C 的两个父信号都到才继续；这里没有真实毫秒值。';
 return '<div class="at-scheduler" data-session-failed="'+f.sessionFailed+'" data-sent="'+f.sent+'" data-skipped="'+f.skipped+'" data-success-parents="'+f.successParents+'" data-exact-substitution="'+f.substituted+'" data-notifications="'+f.notifications+'">'+
 '<div class="at-source"><h4>从 recorded assistant 内容推断边（不是业务因果标注）</h4><div class="at-record">'+record+'</div><div class="at-edge"><b>'+edgeText+'</b><code>'+cache+'</code></div></div>'+
 '<div class="at-main"><section class="at-graph"><h4>Session s · 依赖图</h4><div class="at-roots '+(f.partial?'single':'')+'">'+f.parentNodes.map(node).join('')+'</div><div class="at-routes">'+routes+'<span>'+ (f.partial?'partial / 不替换':'两个父节点 · 等待全部')+'</span></div><div class="at-child">'+node(f.childNode)+'</div></section>'+registry(f,phase)+'</div>'+
 '<section class="at-input"><h4>'+f.child+' 消息缓冲区 · '+(f.substituted?'已替换':f.fail&&f.sessionFailed?'本事件不发':'录制 / 等待替换')+'</h4><div class="at-message-grid">'+messages+'</div></section>'+extra+
 '<div class="at-account"><div><small>本图已发（含已完成/失败）</small><strong>'+f.sent+'</strong></div><div><small>本图未发 / skip</small><strong>'+f.skipped+'</strong></div><div><small>session s tracker</small><strong>'+ (f.sessionFailed?'failed':'未标失败')+'</strong></div><div><small>本地首因通知</small><strong>'+f.notifications+'</strong></div></div><p class="at-verdict">'+condition+'</p></div>';
}
function tools(phase:number){
 const f=toolFrame(phase),visibleLive=phase>=1;
 return '<div class="at-tools" data-tools-executed="0" data-tool-replaced="'+f.replaced+'"><div class="at-tool-columns"><section><h4>Recorded assistant（原顺序）</h4>'+f.recorded.map(r=>'<div class="at-tool-call"><b>'+r.name+'()</b><code>'+r.id+'</code></div>').join('')+'<h4>记录的 tool 消息</h4>'+f.recorded.map(r=>'<div class="at-tool-result"><small>tool_call_id: '+r.id+'</small><code>'+r.result+'</code></div>').join('')+'</section><section><h4>Live assistant（次序反转）</h4>'+(visibleLive?f.live.map(r=>'<div class="at-tool-call live"><b>'+r.name+'()</b><code>'+r.id+'</code></div>').join(''):'<p class="at-muted">尚未收到 live assistant</p>')+'<h4>按函数名而不是列表位置匹配</h4>'+(f.matched?f.mapped.map(r=>'<div class="at-tool-map"><code>'+r.id+' → '+r.liveId+'</code><small>'+r.name+' 同名匹配</small></div>').join(''):'<p class="at-muted">待匹配</p>')+'</section></div>'+
 '<section class="at-input"><h4>重建 tool 消息（依然使用录制结果）</h4><div class="at-message-grid">'+f.result.map(r=>'<div class="at-message" data-tool-id="'+r.tool_call_id+'"><small>tool_call_id = '+r.tool_call_id+'</small><code>'+r.content+'</code></div>').join('')+'</div></section><p class="at-verdict">工具真实执行次数：<strong>0</strong>。这里只是重建回放消息的 ID 关联；不证明工具参数 schema、语义、外部动作或真实任务成功。</p></div>';
}
function prefix(phase:number){
 const f=prefixFrame(phase);
 const panel=(name:string,x:typeof f.original,dup:boolean)=>'<section class="at-prefix-card"><h4>'+name+'</h4><div class="at-prefix-segment shared"><small>独立工具目录（序列化顺序未知）</small><code>'+x.tools+'</code></div><div class="at-prefix-segment '+(dup&&f.marker?'marked':'shared')+'"><small>unique system 文本</small><code>'+x.system+'</code></div><div class="at-prefix-segment '+(dup&&f.marker?'marked':'')+'"><small>unique user 文本</small><code>'+x.user+'</code></div></section>';
 return '<div class="at-prefix" data-marker="'+f.marker+'" data-tokenizer-run="false">'+
 '<div class="at-prefix-pair">'+panel('普通 session · 未开启随机标记',f.original,false)+panel('重复 session _dup1 · 同一记录',f.duplicate,true)+'</div><div class="at-prefix-compare"><b>比较文本层的相等关系，不是 token 命中率</b><div class="at-message-grid"><div class="at-message"><small>独立工具目录</small><strong>未改动 · 仍可能共享</strong></div><div class="at-message"><small>unique system/user</small><strong>'+(f.marker?'前插 marker，文本不再相等':'原文本相等')+'</strong></div><div class="at-message"><small>实际 tokenizer / KV</small><strong>未执行 · 不可推断全 miss</strong></div></div></div><p class="at-verdict">复制 session 扩大样本可能改变共享前缀形态。必须检查实际 chat template、tokenization 和 cache 命中；相同工具目录是这个隔离对照的教学假设，CPU marker fixture 只检查 unique system/user 文字。工具定义仍可能位于相同前缀部分。这里的字符串不是 token 序列。</p></div>';
}
export function renderTrace(scene:TraceScene,phase:number){return scene==='tools'?tools(phase):scene==='prefix'?prefix(phase):scheduler(scene,phase)}
