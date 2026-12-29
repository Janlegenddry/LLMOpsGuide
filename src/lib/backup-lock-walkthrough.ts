/** Finite-state presentation of 8 real-function CPU stub fixtures; not real scheduler timings. */
export type BackupFixture={id:string;label:string;queued:number;inflight:number;free:number;need:number;controller:boolean;pipeline:boolean;otherLock:boolean;ackArrives:boolean};
const defaults={queued:0,inflight:0,free:0,need:1,controller:true,pipeline:false,otherLock:false,ackArrives:true};
export const backupFixtures:BackupFixture[]=[
 {...defaults,id:'inflight',label:'inflight 8、free 0、need 1',inflight:8},
 {...defaults,id:'queued',label:'queued 8、free 0、need 1',queued:8},
 {...defaults,id:'none',label:'无待备份、free 0、need 1'},
 {...defaults,id:'insufficient',label:'释放 1 仍不足 need 2',inflight:1,need:2},
 {...defaults,id:'other-lock',label:'ACK 已到，仍有其他 lock',inflight:8,otherLock:true},
 {...defaults,id:'pipeline',label:'buffer_pipeline 存在，guard 跳过',inflight:8,pipeline:true},
 {...defaults,id:'no-controller',label:'controller 不存在，guard 跳过',inflight:8,controller:false},
 {...defaults,id:'enough',label:'已有 free 1，need 1，不 drain',inflight:8,free:1},
 {...defaults,id:'pending-ack',label:'额外教学反例：ACK 尚未到（非CPU fixture）',inflight:8,ackArrives:false},
];
export const backupStages=['01 · B 正常终态 / 复制仍持锁','02 · A 第一次容量检查','03 · 最后一项 / drain guard','04 · queued 提交 / start_writing','05 · finish_event 等待','06 · ACK → publish → dec_lock_ref','07 · 再查 allocator / evict','08 · 保留 A 或 abort'];
export type BackupVariant='old'|'candidate';
export type Outcome='pending'|'keep'|'abort'|'waiting';
export function backupState(f:BackupFixture,v:BackupVariant,stage:number){
 const n=f.queued+f.inflight,firstFit=f.free>=f.need;
 const guard=n>0&&f.controller&&!f.pipeline,drain=v==='candidate'&&!firstFit&&guard;
 const submit=drain&&stage>=3,waiting=drain&&stage>=4&&!(f.ackArrives&&stage>=5);
 const ack=drain&&f.ackArrives&&stage>=5,unlocked=ack&&!f.otherLock;
 const second=ack&&stage>=6,evictable=unlocked&&!second?n:0,evicted=second&&unlocked?n:0;
 const free=f.free+evicted,locked=ack?(f.otherLock?n:0):n,backupLock=ack?0:n;
 let outcome:Outcome='pending';
 if(stage>=1&&firstFit)outcome='keep';
 else if(stage>=2&&!drain)outcome='abort';
 else if(waiting)outcome='waiting';
 else if(second&&stage>=7)outcome=free>=f.need?'keep':'abort';
 return {n,firstFit,guard,drain,submit,waiting,ack,unlocked,second,evictable,evicted,free,locked,backupLock,otherLock:f.otherLock?n:0,queued:submit?0:f.queued,inflight:ack?0:submit?n:f.inflight,outcome,checks:stage===0?[]:second?[[f.free,0],[f.free,unlocked?n:0]]:[[f.free,0]],secondFit:second?free>=f.need:null};
}
export function backupMaxPhase(f:BackupFixture){return f.ackArrives?7:4}
function board(f:BackupFixture,v:BackupVariant,stage:number){
 const s=backupState(f,v,stage),title=v==='old'?'A · 父版本旧路径':'B · #60600 关闭候选';
 const guard=!f.controller?'controller 缺失':f.pipeline?'buffer_pipeline 存在':!s.n?'没有 queued / inflight':'有待备份、controller存在、无pipeline';
 const action=stage===0?'B 已结束，A 仍运行':stage===1?(s.firstFit?'第一次容量检查通过':'free < need：仅剩 A，第一次检查失败'):stage===2?(s.firstFit?'已有容量，不触发 drain':v==='old'?'旧路径直接 abort A':s.drain?'guard 通过，进入阻塞 drain':'guard 不通过，仍走 abort'):stage===3?(s.drain?'提交 queued（若有），调用 start_writing()':'此路径不执行 drain'):stage===4?(s.waiting?'finish_event.synchronize() 等待；没有返回前，不释放锁、不重查':'此路径未阻塞等待'):stage===5?(s.ack?'finish_event 返回 → publish → dec_lock_ref；free 仍不变':'未处理本路径的 ACK'):stage===6?(s.second?(s.secondFit?'第二次检查：驱逐后容量足够':'第二次检查仍不足，保留OOM保护'):'没有第二次容量检查'):(s.outcome==='keep'?'A 保留在 batch；不等于输出已完成':s.outcome==='abort'?'A 被中止：abort / 500':'无终态：仍可能等待');
 const holding=s.outcome==='pending'&&s.drain&&stage>=2;
 const result=s.outcome==='keep'?'A 保留':s.outcome==='abort'?'A abort · 500':s.outcome==='waiting'?'A 阻塞等待 ACK':holding?'A HOLD / 待容量判决':'A 活跃 / 待判定';
 const slotState=s.evicted?'evicted':s.evictable?'evictable':s.ack&&f.otherLock?'other-lock':'copy-lock';
 const slotText=slotState==='evicted'?'已驱逐':slotState==='evictable'?'可驱逐':slotState==='other-lock'?'其他锁':'备份锁';
 const slots=s.n?Array.from({length:s.n},(_,i)=>'<span class="bl-slot '+slotState+'" data-slot-state="'+slotState+'" style="--i:'+i+'"><b>B'+(i+1)+'</b><small>'+slotText+'</small></span>').join(''):'<p class="bl-no-slots">本 fixture 没有待备份条目，不推断整池或 B 所有 KV 状态。</p>';
 const ackState=s.ack?'ACK 已处理 · host 发布':s.waiting?'synchronize 尚未返回':s.submit?'已调用 start_writing':s.n?'queued / inflight 未由此路径 drain':'没有备份条目';
 return '<article class="bl-board" data-backup-variant="'+v+'" data-outcome="'+s.outcome+'" data-free="'+s.free+'" data-evictable="'+s.evictable+'" data-locked="'+s.locked+'" data-backup-lock-slots="'+s.backupLock+'" data-queued="'+s.queued+'" data-inflight="'+s.inflight+'" data-ack="'+s.ack+'" data-checks="'+s.checks.length+'" data-evicted="'+s.evicted+'">'+
 '<header><strong>'+title+'</strong><span class="bl-result '+s.outcome+'">'+result+'</span></header>'+
 '<div class="bl-request"><div><b>B</b><span>正常终态 / 退出 running</span><i>EOS ✓</i></div><div><b>A</b><span>'+(s.outcome==='abort'?'最终中止':s.outcome==='keep'?'保留运行资格':s.outcome==='waiting'?'阻塞 drain 中':holding?'待重查 / 容量判决':'最后一个 Decode')+'</span><i class="'+s.outcome+'">'+(s.outcome==='abort'?'500':s.outcome==='keep'?'keep':s.outcome==='waiting'?'WAIT':holding?'HOLD':'RUN')+'</i></div></div>'+
 '<div class="bl-copy '+(s.waiting?'bl-focus':'')+'"><div class="bl-endpoint"><b>GPU</b><small>device KV</small></div><div class="bl-copy-mid"><div><code>queued '+s.queued+' slot</code><span>→</span><code>inflight '+s.inflight+' slot</code></div><div class="bl-ack '+(s.ack?'done':'')+'">← '+ackState+'</div></div><div class="bl-endpoint"><b>Host</b><small>write-through</small></div></div>'+
 '<div class="bl-guard"><span>候选 guard · '+guard+'</span><b>'+(stage<2?'尚未判定':s.firstFit?'已有容量：不进入':v==='old'?'旧方法无 drain 分支':s.drain?'允许进入':'拒绝进入')+'</b></div>'+
 '<div class="bl-lease"><div><b>B 相关 mock slots · '+s.n+'</b><span>不是完整 GPU 池</span></div><div class="bl-slots">'+slots+'</div><div class="bl-lock-note"><span>backup lock：'+s.backupLock+' slot</span><span>其他 lock：'+s.otherLock+' slot（可能重叠）</span></div></div>'+
 '<div class="bl-capacity"><div class="bl-counter"><small>锁住 · 不可驱逐</small><strong>'+s.locked+'</strong></div><div class="bl-counter"><small>可驱逐 · 未归还</small><strong>'+s.evictable+'</strong></div><div class="bl-counter free"><small>allocator free</small><strong>'+s.free+'</strong></div><div class="bl-counter need"><small>A need</small><strong>'+f.need+'</strong></div></div>'+
 '<div class="bl-check"><div><small>第一次 check (free,evictable)</small><code>'+(s.checks.length?'('+s.checks[0].join(', ')+') → '+(s.firstFit?'fit':'fail'):'未检查')+'</code></div><div><small>第二次 check · 驱逐后 free</small><code>'+(s.second?'('+s.checks[1].join(', ')+') → free '+s.free+' → '+(s.secondFit?'fit':'fail'):'未执行')+'</code></div></div>'+
 '<p class="bl-action '+(s.outcome==='abort'?'abort':s.waiting?'waiting':s.outcome==='keep'?'keep':'')+'">'+action+'</p></article>';
}
export function renderBackup(f:BackupFixture,stage:number){
 const notice=f.id==='pending-ack'?'额外教学分支：假设 finish_event 尚未返回。实际CPU fixture的同步立即返回；候选阻塞段没有显式时限，不能虚构会在某毫秒返回或宣布成功。':f.id==='no-controller'?'CPU stub 刻意保留 inflight 条目但 controller 为 None，只验证 guard，不宣称真实可运行配置。':f.id==='pipeline'?'候选 guard 刻意跳过 buffer_pipeline；不推断该路径永远不能回收。':'下方两个分支均使用同一个 fixture；计数只覆盖待备份的相关槽以及 stub 初始 free/need。';
 return '<p class="bl-case-note">'+notice+'</p><div class="bl-comparison">'+board(f,'old',stage)+board(f,'candidate',stage)+'</div>';
}
