import {copyCapture} from './dflash-copy-traces.ts';
export const copyPhases=['准备两组长度','t1 · 写入、入队','t2 · 重写、入队','t3 · 重写、入队','延后读取全部源','已有保留槽 · 不复制','容量扩展 · 32 → 64'];
export const copyInput=[[3,8],[5,10],[5,10],[6,11],[6,11],[7,12]] as const;
type Revision='base'|'head';
type CaptureKey=keyof typeof copyCapture.rows;
export function copyRow(rev:Revision,pin:boolean,device:string){return copyCapture.rows[`${rev}/${pin?'True':'False'}/${device}` as CaptureKey]}
export function copyFrame(rev:Revision,pin:boolean,device:string,phase:number){
 const row=copyRow(rev,pin,device), steps=Math.min(3,Math.max(0,phase)), delayed=phase>=4, shared=rev==='base'&&pin;
 const entries=Array.from({length:steps*2},(_,i)=>{
  const step=Math.floor(i/2)+1,lane=i%2?'nxt':'cur',want=copyInput[i],source=shared?`S-${lane}`:pin?`P${step}-${lane}`:`C${step}-${lane}`;
  const retained=delayed?row.retained_sources[i]:shared?copyInput[(steps-1)*2+i%2]:want;
  return {step,lane,source,want,retained,correct:want.every((x,j)=>retained[j]===x)};
 });
 return {row,steps,delayed,shared,entries,wrong:delayed?entries.filter(e=>!e.correct).length:0};
}
const vals=(a:readonly number[])=>`<span class="dc-pair"><span><small>A</small><b>${a[0]}</b></span><span><small>B</small><b>${a[1]}</b></span></span>`;
const numbers=(a:readonly number[])=>a.join(',');
function arm(rev:Revision,pin:boolean,device:string,phase:number){
 const f=copyFrame(rev,pin,device,phase),{row,steps,entries,shared,delayed}=f, last=Math.max(0,steps-1)*2;
 const current=phase>=5?copyInput.slice(5,6).flat():copyInput[last], next=phase>=5?copyInput.slice(5,6).flat():copyInput[last+1];
 return `<article class="dc-arm" data-dc-arm="${rev}" data-wrong="${f.wrong}" data-copy="${row.copies_first3}" data-pin="${row.pin_calls_first3}" data-reused="${row.gpu_reused_first3}" data-capacity="${row.host_capacity_before},${row.host_capacity_after}" data-reserved="${row.no_allocation_step}">
 <header><b>${rev==='base'?'旧 · 固定 base':'Open 候选 · 固定 head'}</b><span class="dc-pill ${shared?'dc-alert':'dc-good'}">${shared?'共享 pin 源':pin?'每步独立 pin':'pageable adapter'}</span></header>
 <div class="dc-scratch ${shared?'dc-alert-border':'dc-good-border'}"><b>CPU · 持久 scratch</b><small>${row.scratch_pinned?'pinned':'pageable'} · 容量 ${phase>=6?64:32}（每组）${phase>=6?" · 下方保留上一 reserved 步的历史值；33行增长不展开":""}</small>
 <div class="dc-buffers"><div><small>S-cur</small>${steps?vals(current):'—'}</div><div><small>S-nxt</small>${steps?vals(next):'—'}</div></div>
 <small>${shared?'两地址复用，未确认读源完成':'scratch 重写不改已经独立保留的源'}</small></div>
 <div class="dc-arrow">↓ ${shared?'保留同一 source 引用':pin?'active slice → 独立 pin snapshot':'adapter → 独立同步 snapshot'}</div>
 <div class="dc-queue"><b>H2D 队列 · source 引用账</b><small>${delayed?'延迟读取（CPU adapter）':'排队中，以下为当前可见源；尚未晚读'}</small>
 <div class="dc-queue-head"><span>step / 对象</span><span>期望长度</span><span>${delayed?'晚读源值':'当前源值'}</span></div>
 ${entries.length?entries.map(e=>`<div class="dc-qrow ${delayed&&!e.correct?'dc-alert':delayed?'dc-good':''}" data-entry="${e.step}-${e.lane}" data-source="${e.source}" data-want="${numbers(e.want)}" data-read="${numbers(e.retained)}" data-correct="${e.correct}"><div><b>t${e.step} · ${e.lane}</b><small>↳ ${e.source}</small></div>${vals(e.want)}${vals(e.retained)}</div>`).join(''):'<p>尚未提交 copy</p>'}</div>
 <div class="dc-arrow">↓ 两组 device lengths（逻辑目标）</div>
 <div class="dc-target"><div><small>G-cur</small>${delayed?vals(row.retained_sources[0]):'等待读源'}</div><div><small>G-nxt</small>${delayed?vals(row.retained_sources[1]):'等待读源'}</div><small>${delayed?'上方仅展开 t1 延后读取的长度输入，不是实测 device 内容。':'未模拟 device 执行或实际地址。'}</small></div>
 ${delayed?`<div class="dc-ranges"><b>t1 · 逻辑范围 [cur,nxt)</b>${[0,1].map(i=>`<div><small>请求 ${i?'B':'A'}</small><span>应为 [${copyInput[0][i]},${copyInput[1][i]})</span><span class="${f.entries[0].correct&&f.entries[1].correct?'dc-good':'dc-alert'}">晚读 [${row.retained_sources[0][i]},${row.retained_sources[1][i]})</span></div>`).join('')}<small>仅算长度范围，未执行实际页表 kernel。</small></div>`:''}
 <div class="dc-result ${delayed?(f.wrong?'dc-alert':'dc-good'):''}"><b>${delayed?(f.wrong?`${f.wrong}/6 源引用晚读不匹配`:'6/6 源引用保留各 step 原值'):'尚未对照实际晚读'}</b><small>${steps*2} 笔 copy · ${pin&&rev==='head'?steps*2:0} 次 pin（前三步）</small></div>
 <div class="dc-metrics"><div><small>设备缓冲复用 · 前3步</small><b>${row.gpu_reused_first3?'是':'否'}</b></div><div><small>reserved step 新增 copy / pin</small><b>${phase>=5?'0 / 0':'待核对'}</b></div><div><small>host capacity</small><b>${phase>=6?'32 → 64':'32'}</b></div></div></article>`;
}
export function renderCopy(pin:boolean,device:string,phase:number){
return `<div class="dc-state" data-case="${pin?'True':'False'}/${device}" data-frame="${phase}"><div class="dc-phase"><b>${copyPhases[phase]}</b><small>${['两份逻辑长度数组；A 与 B 是两条合成请求。','写入两组长度后提交两笔 H2D 源引用。','host 已进入下一步，未保证先前读取完成。','第三次写入：共享源现在等于最后一步，独立快照不变。','一次性读取保留的六个源引用；对照每个 step 的原始值。','cur=nxt=[7,12]；无新增槽，真正跳过 pin 和 copy（两侧）。','合成 batch_size 33；实际 host 缓冲从32扩到64。设备复用另由 cuda 身份决定。'][phase]}</small></div><div class="dc-compare">${arm('base',pin,device,phase)}${arm('head',pin,device,phase)}</div><aside class="dc-note"><b>身份与地址不是同一件事。</b> S / P / C / G 是教学逻辑标签，不是真实指针。cuda 与 cuda:0 表示同一模拟 Device，但旧版 bare cuda 比较使 GPU buffer 不能复用；候选标准化后可复用。独立于 H2D 读源快照。</aside></div>`;
}
export const copyGates=copyCapture.gate;
