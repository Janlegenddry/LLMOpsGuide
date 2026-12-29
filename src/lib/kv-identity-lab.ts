// Independent synthetic teaching model. No SGLang or Mooncake runtime.
export type TP = 4 | 8;
export type Policy = 'legacy' | 'isolated';
export type KVResult = 'correct' | 'wrong' | 'miss';
export type CanaryMode = 'none' | 'partial' | 'all';
export type Event = 'baseline' | 'k-early' | 'k-late' | 'v-early' | 'other-layer' | 'idle-early';
export function headAt(tp:TP,rank:number) {
  if(!Number.isInteger(rank)||rank<0||rank>=tp) throw Error('rank outside TP');
  return Math.floor(rank/(tp===8?2:1));
}
export function shardKey(tp:TP,rank:number,component:'K'|'V',policy:Policy) {
  return 'M1/P7/'+(policy==='isolated'?rank+'of'+tp:rank)+'/'+component;
}
export function simulateLayout(writer:TP,reader:TP,policy:Policy) {
  const store=new Map<string,number>();
  const write=(tp:TP)=>{for(let rank=0;rank<tp;rank++) for(const c of ['K','V'] as const){const k=shardKey(tp,rank,c,policy);if(!store.has(k))store.set(k,headAt(tp,rank));}};
  write(writer);
  const read=()=>Array.from({length:reader},(_,r)=>{
    const expected=headAt(reader,r),k=store.get(shardKey(reader,r,'K',policy)),v=store.get(shardKey(reader,r,'V',policy));
    const result:KVResult=k===undefined||v===undefined?'miss':k===expected&&v===expected?'correct':'wrong';
    return {rank:r,expected,k,v,result};
  });
  const before=read();write(reader);const after=read();
  return {before,after};
}
export function canaryLesson(event:Event,mode:CanaryMode,checkV:boolean,sweep:boolean,wrongBaseline:boolean) {
  // One first-layer source of 64 synthetic bytes; partial samples bytes 0..15.
  // Witness collected *after* the initial read. Baseline wrongness is never a
  // later mutation and cannot be detected by comparing a witness to itself.
  const component=event==='v-early'?'V':'K',index=event==='k-late'?40:0;
  const active=event!=='idle-early'||sweep;
  const registered=event!=='other-layer'&&(component==='K'||checkV);
  const byteCovered=mode==='all'||(mode==='partial'&&index<16);
  const detected=event!=='baseline'&&active&&registered&&byteCovered;
  const reason=event==='baseline'?(wrongBaseline?'初始 witness 已基于错头，后续未变化':'正确初始 witness，后续未变化'):!active?'闲置槽未访问且 sweep 关闭':!registered?'该层或 V source 未覆盖':!byteCovered?'该字节未进入真实数据哈希范围':'已执行覆盖范围内的后续字节变化';
  return {component,index,active,registered,byteCovered,detected,reason};
}
const label={correct:'正确命中',wrong:'等长错头',miss:'未命中'};
function headChip(head:number|undefined,component?:string){
 return head===undefined?'<span class="kv-head kv-empty">—</span>':`<span class="kv-head head-${head}">${component||''}H${head}</span>`;
}
export function renderBoard(writer:TP,reader:TP,policy:Policy,rank:number,step:number){
 const run=simulateLayout(writer,reader,policy);
 const rows=step>=3?run.after:run.before;
 const selected=rows[rank];
 const writeHeads=Array.from({length:writer},(_,i)=>`<div><small>r${i}</small>${headChip(headAt(writer,i))}</div>`).join('');
 const readHeads=rows.map(r=>`<div class="kv-rank ${r.rank===rank?'kv-selected':''}" data-rank-status="${step>=2?r.result:'pending'}"><small>r${r.rank}</small>${headChip(r.expected)}<span class="kv-down">↓</span>${step>=2?headChip(r.k):headChip(undefined)}<b>${step>=2?(r.result==='correct'?'✓':r.result==='wrong'?'≠':'—'):'·'}</b></div>`).join('');
 const selectedKey=shardKey(reader,rank,'K',policy).replace(/\/K$/,'');
 const found=step>=2&&selected.result!=='miss';
 const status=step===0?'等待查询':step===1?(selected.result==='miss'?'key 不存在':'key 存在（待读）'):label[selected.result];
 const stats=step>=2?`${rows.filter(r=>r.result==='correct').length} 对 · ${rows.filter(r=>r.result==='wrong').length} 错 · ${rows.filter(r=>r.result==='miss').length} miss`:'先写入，再按 key 查询';
 const bytes=step>=2?(found?'同为 4B / K、V 各 4B':'0B 命中 · 需要重算'):'尚未读取';
 const keyClass=step>=2?selected.result:'pending';
 return `<header class="kv-board-head"><div><small>${policy==='legacy'?'A · 旧 rank 后缀':'B · rank + attention TP 宽度'}</small><h2>${policy==='legacy'?'共享旧命名空间':'隔离布局命名空间'}</h2></div><strong data-summary>${stats}</strong></header>
 <div class="kv-plane"><strong>Writer · TP${writer}</strong><span>H0–H3，每 rank 1 个 KV head</span><div class="kv-writer-grid">${writeHeads}</div></div>
 <div class="kv-arrow"><span>↓</span> 先写入 K / V；已有 key 不覆盖</div>
 <div class="kv-object ${keyClass}"><div><small>Reader r${rank} 请求 L3 逻辑对象</small><code>${selectedKey}/[K,V]</code></div><div class="kv-object-pair">${found?headChip(selected.k,'K:')+headChip(selected.v,'V:'):headChip(undefined)+headChip(undefined)}</div><div><b>${status}</b><small>${bytes}</small></div></div>
 <div class="kv-arrow"><span>↓</span> 查询/读回 · ${step>=3?'缺失分片重算并写回':'按每 rank 的 key'}</div>
 <div class="kv-plane"><strong>Reader · TP${reader}</strong><span>上：期待逻辑 head / 下：实际读回</span><div class="kv-reader-grid">${readHeads}</div></div>
 <div class="kv-comparison"><div><small>r${rank} 期望内容</small>${headChip(selected.expected,'K:')}${headChip(selected.expected,'V:')}</div><div><small>r${rank} 实际对象</small>${found?headChip(selected.k,'K:')+headChip(selected.v,'V:'):headChip(undefined)+headChip(undefined)}</div></div>
 <p class="kv-result" data-result="${keyClass}">${step<2?'读取之前不能把 key 存在视作内容正确。':selected.result==='wrong'?'K/V 大小相同，但 head 身份不一致；长度校验不能发现。':selected.result==='miss'?'新 key 不存在：安全 miss，重算而不是回退旧 key。':'这一个 rank 的 K/V 头身份匹配（教学值）。'}</p>`;
}
export function renderCanary(event:Event,mode:CanaryMode,checkV:boolean,sweep:boolean,wrongBaseline:boolean){
 const r=canaryLesson(event,mode,checkV,sweep,wrongBaseline);
 const cells=(component:string,layer:string)=>Array.from({length:16},(_,i)=>{
  const covered=layer==='first'&&(component==='K'||checkV)&&(mode==='all'||(mode==='partial'&&i<4));
  const mutation=event!=='baseline'&&(event==='other-layer'?layer==='later':layer==='first')&&component===r.component&&Math.floor(r.index/4)===i;
  return `<i class="${covered?'covered':''} ${mutation?'mutation':''}" aria-label="字节 ${i*4}–${i*4+3}${covered?'，哈希覆盖':''}${mutation?'，变化':''}">${mutation?'!':''}</i>`;
 }).join('');
 return `<div class="kv-witness"><div><small>独立期望 head</small>${headChip(0)}</div><span>≠ / =</span><div><small>初始 witness</small>${headChip(wrongBaseline?1:0)}</div><span>→</span><div><small>字节对比</small><strong>${r.detected?'不一致':'无告警'}</strong></div></div><div class="kv-byte-rows"><div><b>首层 K</b><div>${cells('K','first')}</div></div><div><b>首层 V</b><div>${cells('V','first')}</div></div><div><b>其他层 K</b><div>${cells('K','later')}</div></div></div><p class="kv-legend"><i class="covered"></i> 哈希范围 <i class="mutation">!</i> 变化字节 · 每格代表 4B；检测还需要执行活性。</p><p class="kv-result" data-result="${r.detected?'wrong':'pending'}">${r.detected?'合成检查捕获变化':'合成检查未告警'}：${r.reason}。</p>`;
}
