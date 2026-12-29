// Independent Chat Completions-compatible text-only teaching fixtures.
// No network calls, real prompts, tokenizer, API keys or service tracing.
type Delta={role?:string;content?:string;reasoning_content?:string;tool_calls?:{index:number;id?:string;type?:string;function?:{name?:string;arguments?:string}}[]};
type Chunk={id?:string;object?:string;model?:string;created?:number;choices?:{index:number;delta:Delta;finish_reason:string|null}[];usage?:{prompt_tokens:number;completion_tokens:number;total_tokens:number};error?:{message:string;type:string}};
export type Packet={time:number;wire:string;label:string;end?:true};
type Scenario={name:string;prompt:string;expect:'text'|'tool'|'cap';packets:Packet[]};
const chunk=(delta:Delta,finish_reason:string|null=null):Chunk=>({id:'chatcmpl-demo',object:'chat.completion.chunk',created:0,model:'teaching-fixture',choices:[{index:0,delta,finish_reason}]});
const p=(time:number,label:string,value:Chunk|string,closed=true):Packet=>({time,label,wire:'data: '+(typeof value==='string'?value:JSON.stringify(value))+(closed?'\n\n':'\n')});
const end=(time:number):Packet=>({time,wire:'',label:'EOF · 连接关闭',end:true});
const role=p(30,'role',chunk({role:'assistant'})),reason=p(90,'reasoning',chunk({reasoning_content:'换算百分比。'})),visible=p(160,'content',chunk({content:'结果是 '})),visible2=p(230,'content',chunk({content:'36。'}));
const finish=(time:number,reason:string)=>p(time,'finish_reason: '+reason,chunk({},reason));
const done=(time:number)=>p(time,'[DONE]','[DONE]');
const usage=(time:number,n:number)=>p(time,'usage（示例值）',{id:'chatcmpl-demo',object:'chat.completion.chunk',model:'teaching-fixture',created:0,choices:[],usage:{prompt_tokens:10,completion_tokens:n,total_tokens:10+n}});
const tool1=p(110,'tool · id/name/args',chunk({tool_calls:[{index:0,id:'call_demo',type:'function',function:{name:'lookup_weather',arguments:'{"city":'}}]}));
const tool2=p(190,'tool · args',chunk({tool_calls:[{index:0,function:{arguments:'"杭州"}'}}]}));
export const streamScenarios:Record<string,Scenario>={
 normal:{name:'正常回答 · stop',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,visible,visible2,finish(250,'stop'),usage(260,13),done(270),end(280)]},
 errorDone:{name:'错误后仍 [DONE]',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,visible,p(190,'error',{error:{type:'server_error',message:'synthetic downstream failure'}}),done(240),end(250)]},
 reasoningOnly:{name:'只有 reasoning · length',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,finish(160,'length'),done(180),end(190)]},
 eof:{name:'只收到半句 · EOF',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,visible,end(180)]},
 partial:{name:'终帧少了空行 · EOF',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,visible,visible2,p(260,'未完整分隔的终帧',chunk({},'stop'),false),end(270)]},
 capped:{name:'有意限长 · length',prompt:'仅演示短前缀，允许被 token 上限截断。',expect:'cap',packets:[role,p(90,'content',chunk({content:'示例前缀'})),finish(140,'length'),usage(150,4),done(160),end(170)]},
 tool:{name:'工具参数分两帧 · tool_calls',prompt:'调用 lookup_weather，city 必须为字符串。',expect:'tool',packets:[role,tool1,tool2,finish(230,'tool_calls'),done(240),end(250)]},
 brokenTool:{name:'不完整参数 · tool_calls',prompt:'调用 lookup_weather，city 必须为字符串。',expect:'tool',packets:[role,tool1,finish(170,'tool_calls'),done(180),end(190)]},
 missingDone:{name:'stop 已到 · 缺 [DONE]',prompt:'240 的 15% 是多少？',expect:'text',packets:[role,reason,visible,visible2,finish(250,'stop'),end(260)]},
};
// SSE data-only parser for complete packet prefix. UTF-8 decoding assumed;
// dispatch only at blank line, ignores comments/id/event/retry fields.
export function parseDataSSE(wire:string):string[]{
 const lines=wire.replace(/^\uFEFF/,'').replace(/\r\n|\r/g,'\n').split('\n');
 // split's final empty member is not itself a terminated blank line.
 lines.pop();
 const events:string[]=[],data:string[]=[];
 for(const line of lines){
  if(line===''){if(data.length)events.push(data.join('\n'));data.length=0;continue;}
  if(line.startsWith(':'))continue;
  const colon=line.indexOf(':'),field=colon<0?line:line.slice(0,colon);
  let value=colon<0?'':line.slice(colon+1);if(value.startsWith(' '))value=value.slice(1);
  if(field==='data')data.push(value);
 }
 return events;
}
export function inspectStream(key:string,packetCount:number){
 const s=streamScenarios[key];if(!s)throw Error('unknown fixture');
 let wire='',seen=0,finish:string|null=null,error='',doneSeen=false,eof=false,reasoning='',text='',firstPayload:number|null=null,firstVisible:number|null=null,firstTool:number|null=null,usage:number|null=null,choices=0;
 const tools=new Map<number,{id:string;name:string;args:string}>();
 const history:{label:string;time:number;dispatch:number;status:string}[]=[];
 for(const packet of s.packets.slice(0,packetCount)){
  wire+=packet.wire;eof=Boolean(packet.end)||eof;
  const events=parseDataSSE(wire);
  const added=events.slice(seen);seen=events.length;
  for(const raw of added){
   if(doneSeen){error=error||'DONE 后仍有事件';continue;}
   if(raw==='[DONE]'){doneSeen=true;continue;}
   let obj:Chunk;try{obj=JSON.parse(raw)}catch{error='JSON event 无法解析';continue}
   if(obj.error){error=obj.error.message;continue}
   if(obj.usage)usage=obj.usage.completion_tokens;
   for(const c of obj.choices||[]){
    if(c.index!==0){error='该教学模型仅支持单 choice';continue;}
    choices++;
    const d=c.delta||{};
    if(firstPayload===null&&(d.reasoning_content||d.content||d.tool_calls?.length))firstPayload=packet.time;
    if(d.reasoning_content)reasoning+=d.reasoning_content;
    if(d.content){text+=d.content;firstVisible??=packet.time}
    for(const t of d.tool_calls||[]){firstTool??=packet.time;const item=tools.get(t.index)||{id:'',name:'',args:''};if(t.id)item.id=t.id;if(t.function?.name)item.name+=t.function.name;if(t.function?.arguments)item.args+=t.function.arguments;tools.set(t.index,item)}
    if(c.finish_reason){if(finish!==null)error='重复终态';finish=c.finish_reason}
   }
  }
  history.push({label:packet.label,time:packet.time,dispatch:added.length,status:packet.end?'连接关闭':added.length?'派发 '+added.length+' 事件':'未派发：缺空行'});
 }
 const toolValid=tools.size===1&&[...tools.values()].every(x=>{try{const a=JSON.parse(x.args);return x.id!==''&&x.name==='lookup_weather'&&typeof a.city==='string'}catch{return false}});
 let protocol='等待',business='等待';
 if(error){protocol='失败：error';business='失败'}
 else if(eof||doneSeen){
  if(!finish){protocol='不完整：缺 choice 终态';business='未交付'}
  else if(!doneSeen){protocol='不完整：缺 [DONE]（本例契约）';business='待确认'}
  else{protocol='协议终态齐全';business=s.expect==='tool'?(finish==='tool_calls'&&toolValid?'工具请求可验收，尚未执行':'工具请求不合格'):s.expect==='cap'?(finish==='length'&&text?'有意限长，符合本例目标':'不符合有意限长目标'):finish==='stop'&&text?'文本可验收，语义另验':finish==='length'?'达到上限，未完成本例文本目标':'未交付本例文本目标';}
 }
 return {s,history,events:seen,choices,finish,error,doneSeen,eof,reasoning,text,tools:[...tools.values()],toolValid,usage,firstPayload,firstVisible,firstTool,protocol,business,naive:doneSeen?'通过':eof?'未见标记':'等待'};
}
const esc=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const formatTime=(t:number|null)=>t===null?'未出现':t+' ms';
export function renderStreamBoard(key:string,count:number){
 const x=inspectStream(key,count),last=x.s.packets[count-1],complete=count===x.s.packets.length;
 const categories=(label:string)=>label.includes('reasoning')?'reason':label.includes('content')?'content':label.includes('tool')?'tool':label.includes('error')?'error':label.includes('finish')||label==='[DONE]'?'terminal':label.includes('EOF')?'end':'neutral';
 const rows=x.s.packets.map((packet,i)=>`<li class="sg-frame ${categories(packet.label)} ${i===count-1?'current':''}" data-seen="${i<count}"><time>${packet.time}ms</time><span class="sg-frame-dot"></span><div><b>${esc(packet.label)}</b><small>${i<count?esc(x.history[i]?.status):'尚未到达'}</small></div><button type="button" data-jump="${i+1}" aria-label="查看第${i+1}步" disabled>${i+1}</button></li>`).join('');
 const raw=last?(last.end?'EOF：底层连接结束，不是 SSE data 事件':last.wire.replaceAll('\n','\\n\n')):'尚未接收任何 data 帧';
 const tool=x.tools.length?x.tools.map(t=>`<div><b>${esc(t.name||'待接收工具名')}</b><code>${esc(t.id||'待接收 id')}</code><pre>${esc(t.args)}</pre><small>${x.toolValid?'参数可解析，符合示例 schema':'参数尚不完整或不符合示例 schema'}</small></div>`).join(''):'<span>没有接收到工具调用</span>';
 const checks=[['HTTP status','200（预设）','neutral'],['choice 终态',x.finish||'未到达',x.finish?'ok':'neutral'],['error',x.error||'未见',x.error?'bad':'neutral'],['[DONE]',x.doneSeen?'已到达':'未到达',x.doneSeen?'ok':'neutral'],['EOF',x.eof?'已关闭':'连接中','neutral']];
 return `<div class="sg-board-title"><div><small>合成请求 / 单 choice / SSE</small><h2>${esc(x.s.name)}</h2><p>${esc(x.s.prompt)}</p></div><div class="sg-progress"><strong>${count}/${x.s.packets.length}</strong><span>${last?last.time:0} ms · 教学时钟</span></div></div>
 <div class="sg-pipeline"><section class="sg-timeline"><h3>① 接收顺序</h3><ol>${rows}</ol></section><section class="sg-wire"><h3>② 当前 SSE 字节 <small>教学构造</small></h3><pre>${esc(raw)}</pre><p>${last&&x.history[count-1]?esc(x.history[count-1].status):'等候第一帧'}。末尾显示 \\n，两个换行才构成此例的事件边界。</p><div class="sg-stats"><div><small>已派发 SSE 事件</small><strong>${x.events}</strong></div><div><small>choice 帧</small><strong>${x.choices}</strong></div><div><small>usage completion_tokens</small><strong>${x.usage===null?'未知':x.usage}</strong></div></div></section><section class="sg-client"><h3>③ 客户端状态</h3><div class="sg-output reason"><small>reasoning_content（扩展字段）</small><p>${esc(x.reasoning||'尚无 reasoning')}</p></div><div class="sg-output content"><small>content（最终文本缓冲）</small><p>${esc(x.text||'尚无最终文本')}</p></div><div class="sg-output tool"><small>tool_calls（按 index 拼接）</small>${tool}</div></section></div>
 <div class="sg-clock"><div><small>第一有效 delta</small><strong>${formatTime(x.firstPayload)}</strong></div><div><small>首个 content 文本</small><strong>${formatTime(x.firstVisible)}</strong></div><div><small>首个 tool delta（非有效调用）</small><strong>${formatTime(x.firstTool)}</strong></div><div><small>当前时钟</small><strong>${last?last.time:0} ms</strong></div></div>
 <div class="sg-terminal"><h3>④ 合约检查</h3><div class="sg-checks">${checks.map(([name,v,type])=>`<div class="${type}"><small>${name}</small><b>${esc(v)}</b></div>`).join('')}</div><div class="sg-verdict"><div><small>错误示范：仅看 HTTP200</small><b>通过（不可采信）</b></div><div><small>错误示范：仅看 [DONE]</small><b>${x.naive}</b></div><div class="${x.protocol==='协议终态齐全'?'ok':x.protocol==='等待'?'neutral':'bad'}"><small>本例协议终态</small><b>${esc(x.protocol)}</b></div><div><small>按请求目标验收</small><b>${esc(x.business)}</b></div></div></div>
 <details class="sg-raw-full"><summary>查看截至当前的完整 SSE 原始数据（合成）</summary><pre>${esc(x.s.packets.slice(0,count).map(p=>p.wire).join(''))||'尚未接收数据'}</pre></details><p class="sg-note">${complete?'本条教学轨迹已结束。':'回放尚未结束；不要把当前缺失直接判作最终失败。'} 帧数、文本长度、usage 与引擎 token 数是不同量；这里的毫秒为构造时钟，usage 仅是示例给定值而非本机分词。</p>`;
}
