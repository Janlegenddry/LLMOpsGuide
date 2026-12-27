// Independent teaching re-draws: diagrams model one concrete request, not original video frames.
// All numeric counts / timing stages are illustrative and internally consistent.
import {P,text,left,rect,line,arrow,path,chip,dot,move,panel,cellGrid,header,footer,wrap} from './harnessworld-rich-kit.mjs';
const t=(x,y,v,c=P.ink,size=20)=>text(x,y,v,c,size);
const lbl=(x,y,v,c=P.muted,size=19)=>left(x,y,v,c,size,550);
const tag=(x,y,w,v,c=P.gray,fill=P.white,size=19)=>chip(x,y,w,38,v,fill,c,P.ink,size);
const stat=(x,y,w,label,value,color,tint,small)=>rect(x,y,w,87,tint,color,10,1.8)+t(x+w/2,y+27,label,color,19)+t(x+w/2,y+58,value,P.ink,27)+(small?t(x+w/2,y+78,small,P.muted,14):'');
const reqTokens=['42','19','87','11','93','17','21','66'];
const pSlots=['P12','P13','P14','P15'], dSlots=['D04','D11','D07','D18'];
const on=(s,i)=>s>=i;
const frac=(n)=>Math.max(0,Math.min(1,n));
const pdStages=['Prefill 计算：8 个输入 token → 4 个逻辑 KV 块','准备目标槽位：Decode 预留 4 个逻辑块','传输 KV 数据：Mooncake 搬运 K/V，目的槽逐一就绪','检查交接：数据到齐只是必要条件','接管请求：Decode 使用已到 KV 和续写状态生成后续 token'];
function pdState(step,mode,f){
  const s=Math.max(0,Math.min(4,Math.floor(step))), delayed=!!mode;
  const pCount=s===0?Math.min(4,1+Math.floor(f*4)):4;
  const reserved=s>=1;
  const data=s<2?0:s===2?Math.min(4,Math.floor(f*4)):4;
  const control=s>=3&&(!delayed||s>=4);
  const ready=data===4&&control&&reserved;
  const outputs=s===4&&ready?Math.min(3,1+Math.floor(f*3)):0;
  return {s,delayed,pCount,reserved,data,control,ready,outputs};
}
function pd(step,mode=0,f=0){
  const z=pdState(step,mode,f), {s,delayed,pCount,reserved,data,control,ready,outputs}=z;
  f=frac(f);
  let b=header('P/D 分离：Mooncake 如何交接 KV？','8 个输入 token · 4 个逻辑 KV 块 · 独立教学重绘，非真实时延');
  // Top: routing and preparation; router fans same request metadata to distinct P/D components.
  b+=panel(24,112,1232,238,P.gray,P.grayTint,s===0||s===1,'01  请求进入与资源准备','SGLang Router 分配角色；教学顺序不代表真实协议时序');
  b+=rect(46,209,425,116,P.white,P.blue,10,2)+lbl(62,235,'Client   Request R42',P.blue,21);
  reqTokens.forEach((v,i)=>b+=chip(64+i*49,250,43,42,v,'#dfeafb',P.blue,P.ink,19));
  b+=t(259,314,'相同请求 ID / 输入 token',P.muted,17);
  b+=arrow(475,263,520,263,P.gray)+chip(522,231,190,64,'Router',P.white,P.gray,P.ink,25);
  b+=path('M712 263 H744 V225 H778',P.blue,3)+arrow(744,225,778,225,P.blue);
  b+=path('M712 263 H744 V304 H778',P.purple,3)+arrow(744,304,778,304,P.purple);
  b+=chip(782,204,447,51,'Prefill Worker   /   计算输入', '#dce9fb',P.blue,P.ink,21);
  b+=chip(782,276,447,51,reserved?'Decode Worker   /   槽位已预留':'Decode Worker   /   预留待检查',reserved?'#eadcf4':P.white,P.purple,P.ink,21);
  if(s===0)b+=move(475,263,712,263,f,P.blue);
  if(s===1)b+=move(745,304,779,304,f,P.purple);
  // Central: concrete pages, payload vs destination, transport. K/V represented as adjacent per-block payload lanes.
  b+=panel(24,369,1232,534,P.blue,P.blueTint,s===2,'02  数据面：从源 GPU KV 页到目标 GPU KV 页','示例每块承载 2 个输入 token 的 KV；物理页号不必相同');
  b+=rect(43,463,377,386,P.white,P.blue,13,2)+rect(865,463,371,386,P.white,P.green,13,2);
  b+=t(232,493,'Prefill GPU · 源 KV Pool',P.blue,24)+t(1050,493,'Decode GPU · 目标 KV Pool',P.green,24);
  b+=t(644,493,'Mooncake Transfer Engine',P.blue,26)+t(644,520,'可经 RDMA / TCP 等传输',P.muted,18);
  const slotX=60,dstX=882,rowY=542,rowH=70;
  for(let i=0;i<4;i++){
    const y=rowY+i*rowH,computed=i<pCount,arrived=i<data,active=s===2&&i===data;
    b+=chip(slotX,y,78,52,pSlots[i],computed?'#c9dcf8':P.white,P.blue,P.ink,19);
    b+=chip(slotX+86,y,117,52,'K'+i,computed?'#dce9fb':P.white,computed?P.blue:'#c6cdd7',P.ink,21);
    b+=chip(slotX+211,y,117,52,'V'+i,computed?'#dce9fb':P.white,computed?P.blue:'#c6cdd7',P.ink,21);
    b+=arrow(420,y+26,860,y+26,arrived?P.green:active?P.blue:'#aab5c2',active?'8 6':'4 8');
    b+=t(642,y+17,[reqTokens[2*i],reqTokens[2*i+1]].join(' / '),arrived?P.green:active?P.blue:P.muted,17);
    b+=t(642,y+48,arrived?'已接收':active?'传输中':computed?'待发':'待计算',arrived?P.green:active?P.blue:P.muted,17);
    b+=chip(dstX,y,76,52,dSlots[i],reserved?'#e9effb':P.white,reserved?P.purple:'#c6cdd7',P.ink,18);
    b+=chip(dstX+83,y,117,52,arrived?'K'+i:'空',arrived?'#d9f0e2':P.white,arrived?P.green:'#c6cdd7',arrived?P.ink:P.muted,20);
    b+=chip(dstX+208,y,117,52,arrived?'V'+i:'空',arrived?'#d9f0e2':P.white,arrived?P.green:'#c6cdd7',arrived?P.ink:P.muted,20);
    if(active)b+=move(426,y+26,855,y+26,frac(f*4-i),P.blue);
  }
  b+=t(231,833,pCount+'/4 块计算完成',P.blue,20)+t(1051,833,data+'/4 块数据已到',P.green,20);
  b+=rect(431,852,418,36,P.white,P.gray,7,1.5)+t(640,877,reserved?'页映射 P12/13/14/15 → D04/11/07/18':'需先获得目标槽位 / 映射信息',P.muted,17);
  // Bottom: separate control readiness checks and actual continuation.
  b+=panel(24,922,600,393,P.purple,P.purpleTint,s===3,'03  控制面：交接状态','数据面完成，并不代表调度状态已经就绪');
  b+=rect(48,1014,552,76,P.white,P.purple,9,1.8)+tag(60,1027,163,'Request R42',P.purple,P.purpleTint,18)+tag(234,1027,159,'页映射 / 槽位',P.purple,P.purpleTint,17)+tag(403,1027,181,'续写状态 / ID',P.purple,P.purpleTint,17);
  b+=arrow(80,1116,564,1116,control?P.green:P.purple,'7 6');
  if(s===3)b+=move(80,1116,control?564:282,1116,f,control?P.green:P.purple);
  b+=t(324,1145,control?'控制状态已到达':delayed&&s===3?'控制状态暂未到达':'等待控制交接',control?P.green:P.purple,22);
  const checks=[[reserved,'目标槽位'],[data===4,'KV 数据 4/4'],[control,'续写状态']];
  checks.forEach(([v,name],i)=>{const y=1170+i*38;b+=chip(60,y,36,31,v?'✓':'·',v?'#dceee1':P.white,v?P.green:'#bfb8c8',v?P.green:P.muted,19)+lbl(106,y+22,name,P.ink,19)+t(536,y+22,v?'满足':'未满足',v?P.green:P.orange,19);});
  b+=panel(656,922,600,393,P.green,P.greenTint,s===4,'04  Decode 接管并续写','示例：Prefill 已得到首个输出 token 的信息');
  b+=lbl(680,1032,'输入 KV',P.green,21);
  for(let i=0;i<4;i++)b+=chip(785+i*107,1008,94,49,'B'+i,data===4?'#d8ebde':P.white,data===4?P.green:'#bec9c1',P.ink,21);
  b+=arrow(962,1061,962,1087,ready?P.green:'#aab5b0');
  b+=rect(684,1090,544,66,ready?P.white:'#f8f6f2',ready?P.green:P.orange,11,2)+t(956,1119,ready?'可执行下一轮前向':'等待交接条件',ready?P.green:P.orange,24)+t(956,1140,ready?'利用远端传入 KV + 本地生成状态':'不能仅凭传输计数启动 Decode',P.muted,17);
  const labels=['201','202','203'];
  b+=lbl(680,1210,'续写 token ID',P.ink,20);
  for(let i=0;i<3;i++)b+=chip(855+i*112,1174,104,52,i<outputs?labels[i]:'·',i<outputs?'#d9efdf':P.white,i<outputs?P.green:'#bec9c1',i<outputs?P.ink:P.muted,24);
  for(let i=0;i<3;i++)b+=t(907+i*112,1253,i===0?'P 首 token':'D 后续 token',P.muted,16);
  if(s===4&&ready)b+=move(786,1229,1206,1229,f,P.green);
  b+=t(956,1286,ready?'满足教学交接条件，可开始 Decode':data===4?'KV 已齐，仍需控制状态':'等接收 / 控制信息齐备',ready?P.green:P.orange,23);
  b+=footer(delayed?'反例模式':'正常路径',pdStages[s]);
  return wrap('P/D 分离：KV 数据面、控制面与接管条件',b);
}

const schedStages=['请求 A 进入 Waiting，正在运行的 B 不停','每轮 token 预算、KV 槽位分别计算','混合批次：B 的 Decode + A 的 Prefill','连续批处理：A / B 解码，C 可补入','EOS 后释放 A 的引用，B / C 仍可运行'];
const requests={A:'#dfe9fb',B:'#e8dbf2',C:'#dbefdf',X:'#f7e1b8'};
const requestColors={A:P.blue,B:P.purple,C:P.green,X:P.orange};
const basePages=['B0','B1','','','','','',''];
function schedulerState(step,mode,f){
 const s=Math.max(0,Math.min(4,Math.floor(step))), blocked=!!mode;
 const pages=basePages.slice();
 if(blocked)for(let i=2;i<=6;i++)pages[i]='X'+(i-2);
 if(s>=2&&!blocked){pages[2]='A0';pages[3]='A1';}
 if(s>=3){if(blocked)pages[7]='B2';else{pages[4]='B2';pages[5]='A2';pages[6]='C0';}}
 if(s>=4&&!blocked){pages[2]='';pages[3]='';pages[5]='';}
 const wait=s<2?['A','C']:blocked?['A','C']:s===2?['C']:[];
 const running=s<2?['B']:blocked?['B']:s===2?['A','B']:s===3?['A','B','C']:['B','C'];
 const aOut=blocked||s<2?0:s===2?1:2;
 return{s,blocked,pages,wait,running,aOut};
}
function scheduler(step,mode=0,f=0){
 const z=schedulerState(step,mode,f),{s,blocked,pages,wait,running,aOut}=z;
 f=frac(f);
 let b=header('LLM 调度器：请求生命周期','一个共享批次 · 8 token/轮 · 8 个逻辑 KV 槽（每槽 2 token，教学示例）');
 // Full-width request cards; actual tokens and status.
 b+=panel(24,112,1232,247,P.gray,P.grayTint,s===0,'01  请求进入、运行和结束','Engine Core 里每轮决定哪些 token 计算，不是每个请求独享一个 GPU');
 const cards=[['A','新请求 / 4 输入', ['17','23','61','08']],['B','已运行 / 3 已算', ['11','98','46']],['C','后到请求 / 2 输入',['35','72']]];
 cards.forEach(([id,note,ids],j)=>{
   let x=45+j*402,active=running.includes(id),fin=id==='A'&&s===4&&!blocked;
   const color=requestColors[id];
   b+=rect(x,205,389,135,fin?'#dceee0':P.white,active||fin?color:'#bdc5cc',10,2);
   b+=chip(x+13,218,49,43,id,requests[id],color,P.ink,27)+lbl(x+74,238,note,P.ink,20);
   b+=t(x+314,259,fin?'完成':active?'Running':'Waiting',fin?P.green:active?color:P.orange,18);
   ids.forEach((v,i)=>b+=chip(x+13+i*58,278,52,44,v,requests[id],color,P.ink,18));
   if(active&&s===0)b+=dot(x+366,296,color);
 });
 // Two panels: explicit budget vs KV memory, their quantities not conflated.
 b+=panel(24,378,600,392,P.purple,P.purpleTint,s===1||s===2,'02  每轮 token 预算','max_num_batched_tokens = 8（示例）');
 const row=(x,y,label,n,color,tint,status)=>{let a=lbl(x,y+29,label,color,21);for(let i=0;i<n;i++)a+=chip(x+155+i*51,y,44,40,(i+1).toString(),tint,color,P.ink,17);a+=t(570,y+29,status,P.muted,18);return a;};
 let tokenN=s<2?(s===0?0:5):s===2?(blocked?1:5):s===3?(blocked?1:4):0;
 if(s<2)b+=row(49,479,'B · Decode',1,P.purple,requests.B,'1 token')+row(49,535,'A · Prefill',4,P.blue,requests.A,'4 token');
 if(s===2)b+=row(49,479,'B · Decode',1,P.purple,requests.B,'入批')+row(49,535,'A · Prefill',blocked?0:4,P.blue,requests.A,blocked?'暂不入批':'入批');
 if(s===3)b+=row(49,479,'B · Decode',1,P.purple,requests.B,'入批')+row(49,535,'A · Decode',blocked?0:1,P.blue,requests.A,blocked?'等待':'入批')+row(49,591,'C · Prefill',blocked?0:2,P.green,requests.C,blocked?'等待':'入批');
 if(s===4)b+=rect(49,482,550,114,P.white,P.purple,10,1.8)+t(324,526,blocked?'A 未入批，不能声称完成':'A 的 EOS 已结束请求',blocked?P.orange:P.green,24)+t(324,566,'下一轮预算重新分配给活动请求',P.muted,20);
 b+=lbl(49,673,s<2?'计划：':s===4?'本轮已结束：':'本轮已用：',P.ink,20);
 for(let i=0;i<8;i++)b+=chip(161+i*54,645,48,43,i<tokenN?'✓':'·',i<tokenN?'#e4d9ef':P.white,i<tokenN?P.purple:'#c7c2ce',i<tokenN?P.purple:P.muted,20);
 b+=t(324,730,(s===4?'下一轮重新计数':tokenN+'/8 token')+' · 这是计算预算，不是请求数量',P.purple,19);
 b+=panel(656,378,600,392,P.gold,P.goldTint,s===1||s===4,'03  KV 逻辑槽位池','每槽容纳 2 个已算 token 的 KV（简化）');
 const pLabels=pages.map((v,i)=>v||'free');
 for(let i=0;i<8;i++){
  const x=681+(i%4)*140,y=482+Math.floor(i/4)*94,v=pLabels[i],id=v[0],filled=v!=='free',c=filled?requestColors[id]: '#c6bf9e';
  b+=rect(x,y,128,77,filled?requests[id]:P.white,c,8,2)+t(x+64,y+22,'槽 '+i,P.muted,16)+t(x+64,y+47,v,filled?c:P.muted,22)+t(x+64,y+68,filled?'K/V 页':'可分配',P.muted,16);
 }
 const free=pages.filter(x=>!x).length;
 b+=stat(681,682,264,'当前空闲槽',free+'/8',free>0?P.green:P.orange,free>0?P.greenTint:P.orangeTint);
 b+=stat(961,682,268,'A 入批需求',blocked?'空闲不足':'初始需 2 槽',blocked?P.orange:P.blue,blocked?P.orangeTint:P.blueTint);
 // Running timeline and GPU batch. Each column shows a planning/execution event, with other requests continuing.
 b+=panel(24,789,1232,379,P.blue,P.blueTint,s===2||s===3,'04  连续批处理与请求状态','颜色对应请求；方格表示阶段，不按生产时延比例绘制');
 const timeline=[['A',['等待','预算检查',blocked?'阻塞':'Prefill 4',blocked?'阻塞':'Decode 1',blocked?'等待':'EOS / 释放']],['B',['Decode','继续','Decode 1','Decode 1','继续']],['C',['等待','等待','等待',blocked?'阻塞':'Prefill 2',blocked?'等待':'继续']]];
 const cols=['入队','调度','执行 ①','执行 ②','结束'];
 cols.forEach((c,i)=>b+=t(244+i*225,897,c,P.muted,18));
 timeline.forEach(([id,vals],j)=>{const y=918+j*71,color=requestColors[id];b+=chip(54,y,74,54,id,requests[id],color,P.ink,27);vals.forEach((v,i)=>{const future=i>s,alert=v==='阻塞',isWaiting=v==='等待';b+=chip(145+i*225,y,201,54,v,future?P.white:alert?P.orangeTint:isWaiting?P.paper:requests[id],future?'#bdc5cc':alert?P.orange:isWaiting?P.gray:color,future?P.muted:alert?P.orange:P.ink,22);});});
 let pos=145+s*225;
 b+=line(pos,904,pos+201,904,P.blue,4)+move(pos+10,910,pos+191,910,f,P.blue);
 b+=t(640,1150,blocked&&s>=1?'KV 空闲不足：A 暂留等待；本图未模拟抢占/重算':'空槽与 token 预算均允许时，小请求可下一轮补入',blocked&&s>=1?P.orange:P.blue,21);
 // Full-width output check exposes first output, terminal and block ownership distinctly.
 b+=rect(24,1187,1232,128,P.greenTint,P.green,15,s===4?4:2)+lbl(48,1219,'05  终止与资源回收',P.green,23,720)+lbl(48,1262,'A 采样事件',P.ink,20);
 for(let i=0;i<2;i++)b+=chip(192+i*76,1234,66,44,i<aOut?(i===0?'201':'EOS'):'·',i<aOut?'#d1eadb':P.white,i<aOut?P.green:'#c3c9c5',i<aOut?P.ink:P.muted,19);
 b+=arrow(354,1256,424,1256,s===4&&!blocked?P.green:P.gray);
 b+=chip(433,1234,258,44,s===4&&!blocked?'完成终止确认':blocked?'尚未开始':'进行中',s===4&&!blocked?'#d1eadb':P.white,s===4&&!blocked?P.green:P.orange,P.ink,21);
 b+=arrow(708,1256,768,1256,s===4&&!blocked?P.green:P.gray)+chip(778,1234,447,44,s===4&&!blocked?'释放 A 的 3 个页引用，池总量仍是 8':'不能提前释放 A / 冒称完整成功',P.white,s===4&&!blocked?P.green:P.orange,P.ink,20);
 b+=t(640,1302,'示意无共享前缀；释放不保证 GPU allocator 归还显存',P.muted,19);
 b+=footer(blocked?'KV 槽位不足':'正常执行',blocked&&s>=1?'预算不足：等待／拒绝入批，未产生完成回执':schedStages[s]);
 return wrap('LLM 调度器：token预算、KV池与请求生命周期',b);
}

export const renderers={'pd-mooncake':pd,'scheduler':scheduler};
export const sourceNotes={
 'pd-mooncake':{sources:[{label:'SGLang — PD Disaggregation',url:'https://docs.sglang.io/docs/advanced_features/pd_disaggregation'},{label:'SGLang — Prefill 调度实现',url:'https://github.com/sgl-project/sglang/blob/main/python/sglang/srt/disaggregation/prefill.py'},{label:'Mooncake — Transfer Engine',url:'https://github.com/kvcache-ai/Mooncake'}],note:'独立教学重绘。每块 2 token、页号和输出 ID 均为人为例子。Prefill 与 Decode 槽位预留可重叠；真实交接握手、首 token 发送和完成条件依 SGLang 版本/模型/传输后端而异。未逐帧核验博主视频。'},
 'scheduler':{sources:[{label:'vLLM — Architecture Overview / Scheduler',url:'https://docs.vllm.ai/en/latest/design/arch_overview/#scheduler'},{label:'vLLM — Optimization and Tuning',url:'https://docs.vllm.ai/en/latest/configuration/optimization/'},{label:'vLLM — Scheduler implementation',url:'https://docs.vllm.ai/en/latest/api/vllm/v1/core/sched/scheduler/'}],note:'独立教学重绘。8 token/轮、8 页、每页 2 token 都是局部演示参数；真实 vLLM V1 单循环可混合 Prefill 与 Decode，KV 不足可能等待、抢占与重算，行为随版本和调度策略变化；图中反例仅展示阻塞。未逐帧核验博主视频。'}
};
