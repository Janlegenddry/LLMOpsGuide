/** Reconstruct pinned source CPU fixtures and packed index domains. No NPU/Triton execution. */
export const CARRIER=512, PAGE=64, PAD=-1;
export type IdleScene='swa'|'c2'|'packed'|'buffer';
export const idleScenes:{id:IdleScene;title:string;phases:string[]}[]=[
 {id:'swa',title:'① SWA：1项→512项，错误广播还是补PAD？',phases:['逻辑 token / 图载体 / 输入槽长度','旧slice 与512输出形状','旧copy_ 或新 active slice','转换 flat slot 与 block/offset','明确尾部PAD或保留脏producer','对照实际CPU结果及边界']},
 {id:'c2',title:'② C2：valid 原地AND形状与短 positions',phases:['逻辑与图长度不同','压缩槽地址和完成组','旧 valid &= arange(512)','新 active长度及positions限制','固定512输出，尾部PAD','核对C2负控']},
 {id:'packed',title:'③ Packed：load mask 必须先于读',phases:['logical 长度与slot/position真实长度','旧 mask 按512启用load','旧先load后valid_end，访问域风险','新 bound夹紧actual与输入长度','先 in_bounds 再load','固定store域与候选group边界']},
 {id:'buffer',title:'④ SWA batch：同一persistent buffer，正确view shape',phases:['两个SWA group，一个owner','旧 view [2,1,2]','候选 view [2,512,2]','第1次调用：130/260与PAD','第2次调用：132/264，复用storage','核对 shares_memory，不是GPU地址实测']},
];
export type SlotCase={id:string;label:string;slots:number[];actual:number;ratio:1|2;positions:number[]};
const reps=(n:number,v:number)=>Array(n).fill(v) as number[];
export const swaCases:SlotCase[]=[
 {id:'one',label:'1项 [130] / 逻辑1 / carrier512',slots:[130],actual:1,ratio:1,positions:reps(512,1)},
 {id:'three',label:'3项 [130,131,132] / 逻辑3',slots:[130,131,132],actual:3,ratio:1,positions:reps(512,1)},
 {id:'empty',label:'0项 / 逻辑0 / carrier512（额外CPU复验）',slots:[],actual:0,ratio:1,positions:[]},
 {id:'clean',label:'满长512正确PAD，逻辑1（额外CPU复验）',slots:[130,...reps(511,-1)],actual:1,ratio:1,positions:reps(512,1)},
 {id:'dirty',label:'满长512脏尾130，逻辑1（修复范围负控）',slots:reps(512,130),actual:1,ratio:1,positions:reps(512,1)},
 {id:'full',label:'满长512、逻辑512（仅保持形状控制）',slots:reps(512,130),actual:512,ratio:1,positions:reps(512,1)},
];
export const c2Cases:SlotCase[]=[
 {id:'pad-one',label:'C2 [-1] / slotLen1 / positions512',slots:[-1],actual:1,ratio:2,positions:reps(512,1)},
 {id:'short-pos',label:'C2 [131,133,135] / positions仅[1]',slots:[131,133,135],actual:3,ratio:2,positions:[1]},
 {id:'zero',label:'C2 slot与positions均空（额外CPU复验）',slots:[],actual:0,ratio:2,positions:[]},
];
export type PackedCase={id:string;label:string;actual:number;slotLen:number;posLen:number;ratio:1|2;requestEnd:number};
export const packedCases:PackedCase[]=[
 {id:'p-one',label:'SWA carrier512 / slotLen1 / actual1',actual:1,slotLen:1,posLen:512,ratio:1,requestEnd:1},
 {id:'p-short',label:'C2 slots3 / positions1 / actual3',actual:3,slotLen:3,posLen:1,ratio:2,requestEnd:3},
 {id:'p-empty',label:'C2 slots0 / positions1 / actual8',actual:8,slotLen:0,posLen:1,ratio:2,requestEnd:8},
];
export type Output={failure:string|null;flat:number[];coords:[number,number][];pad:number;dirty:number;valid:number};
function result(flat:number[],actual:number,failure:string|null=null):Output{
 return{failure,flat,coords:flat.map(v=>v<0?[-1,-1]:[Math.floor(v/PAGE),v%PAGE]),pad:flat.filter(v=>v===PAD).length,dirty:flat.filter((v,i)=>v>=0&&i>=actual).length,valid:flat.filter(v=>v>=0).length};
}
export function slotResult(c:SlotCase,v:'old'|'candidate'):Output{
 const n=c.slots.length;
 if(v==='old'&&c.ratio===2&&n!==CARRIER)return result([],c.actual,'原地 AND 形状不匹配');
 if(v==='old'&&c.ratio===1&&n!==1&&n!==CARRIER)return result([],c.actual,'copy_ 不能广播 '+n+'→512');
 const map=c.slots.map((s,i)=>c.ratio===1?s<0?-1:s:s>=0&&(s+1)%2===0&&i<c.actual&&i<c.positions.length&&c.positions[i]%2===1?Math.floor(s/2):-1);
 if(v==='old'&&n===1&&c.ratio===1)return result(reps(CARRIER,map[0]),c.actual);
 return result([...map,...reps(CARRIER-map.length,PAD)],c.actual);
}
export function packedState(c:PackedCase){
 const bounded=Math.max(0,Math.min(c.actual,c.slotLen,c.ratio===2?c.posLen:Infinity)),end=Math.min(c.requestEnd,bounded);
 const oldValidEnd=Math.min(c.requestEnd,c.actual);
 return{bounded,end,oldValidEnd,oldSlotReads:CARRIER,oldSlotOob:Math.max(0,CARRIER-c.slotLen),oldPosReads:c.ratio===2?CARRIER:0,oldPosOob:c.ratio===2?Math.max(0,CARRIER-c.posLen):0,newReads:end,newOob:0,plannedStores:CARRIER,plannedPad:CARRIER-end};
}
export function batchState(phase:number){const heads=phase>=4?[132,264]:[130,260];return{heads,oldCoordShape:[2,1,2],oldFlatShape:[2,1],newCoordShape:[2,512,2],newFlatShape:[2,512],sharedStorage:phase>=4,padPerGroup:511,coords:heads.map(v=>[Math.floor(v/PAGE),v%PAGE])};}
const fmt=(s:number[])=>'['+s.join(', ')+']';
const sourceValues=(slots:number[])=>slots.length<=3?fmt(slots):slots.every(v=>v===slots[0])?'['+slots[0]+ ' × '+slots.length+']':slots.length===512&&slots.slice(1).every(v=>v===PAD)?'[130, -1 × 511]':'['+slots.slice(0,3).join(', ')+', …]';
const colors={live:'#5c9ed2',pad:'#dbe2e8',dirty:'#d86650',read:'#68b49a',unsafe:'#d86650',none:'#dbe2e8'};
type Cell=keyof typeof colors;
const cellLabels:Record<Cell,string>={live:'逻辑范围内非PAD',pad:'PAD',dirty:'逻辑尾脏地址',read:'合法读取域',unsafe:'超输入索引域',none:'禁止读取'};
/** 16 tile groups × 32 rectangles = exactly 512 row indices; SVG, no fake sample scale. */
function mapGrid(kinds:Cell[],label:string){
 let groups='';for(let start=0;start<CARRIER;start+=32){const part=kinds.slice(start,start+32),counts=part.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{} as Partial<Record<Cell,number>>);const rects=part.map((k,i)=>'<rect x="'+(i%8)+'" y="'+Math.floor(i/8)+'" width=".86" height=".86" rx=".08" fill="'+colors[k]+'"/>').join('');
 groups+='<div class="idp-tile" data-row-start="'+start+'"><small>'+start+'–'+(start+31)+'</small><svg viewBox="0 0 8 4" role="img" aria-label="rows '+start+'–'+(start+31)+' '+Object.entries(counts).map(([k,v])=>cellLabels[k as Cell]+' '+v).join(', ')+'">'+rects+'</svg></div>'}
 return '<div class="idp-map" aria-label="'+label+'">'+groups+'</div>';
}
function flatGrid(r:Output,actual:number){return r.flat.length===512?mapGrid(r.flat.map((v,i)=>v<0?'pad':i>=actual?'dirty':'live'),'512输出行，每小方格一项'):'<div class="idp-failed">✕ 形状错误，未产生成功输出<br><small>不把初始化99或部分写入冒充有效映射</small></div>';}
function samples(r:Output){
 if(!r.flat.length)return '<p class="idp-muted">无成功输出可读回。</p>';
 const indices=[0,1,2,511];return '<div class="idp-samples">'+indices.map(i=>'<div><small>row '+i+'</small><code>flat '+r.flat[i]+'</code><b>'+fmt(r.coords[i])+'</b></div>').join('')+'</div>';
}
function slotBoard(c:SlotCase,v:'old'|'candidate',phase:number){
 const r=slotResult(c,v),n=c.slots.length,old=v==='old',shown=phase>=4;
 const process=c.ratio===1?(old?'旧：copy_(source) → [512]':'新：copy_ 到 [:active]；尾部fill_(-1)'):(old?'旧：valid['+n+'] &= arange(512)<actual':'新：valid['+n+'] &= arange(active)<valid_end；短positions尾=false');
 const detail=c.ratio===1?(old?(n===1?'长度1可广播成512':n===512?'源已满长，直接拷贝':'源长 '+n+' 无法广播'):'active = '+n+'，短尾填 '+(512-n)+' 项 -1'):old?'目标valid shape '+n+' 与 RHS512不一致':'slot完成组映射 + positions实际长度 '+c.positions.length;
 const status=shown?(r.failure?r.failure:r.dirty?'有 '+r.dirty+' 项逻辑无效但flat≥0':r.valid+' 项非PAD，'+r.pad+' 项PAD'):'等待成功结果 / 形状判定';
 return '<article class="idp-board" data-slot-variant="'+v+'" data-error="'+(shown&&!!r.failure)+'" data-pad="'+(shown&&!r.failure?r.pad:'')+'" data-dirty="'+(shown&&!r.failure?r.dirty:'')+'" data-valid="'+(shown&&!r.failure?r.valid:'')+'"><header><b>'+(old?'旧构造器 · 3f890258a':'候选 · #29346 Open')+'</b><span class="idp-badge '+(shown?(r.failure||r.dirty?'error':'ok'):'')+'">'+status+'</span></header>'+
 '<div class="idp-ops"><div><small>source[:512] 不会自动补齐</small><code>shape ['+n+'] · '+sourceValues(c.slots)+'</code></div><div><small>固定输出 view</small><code>coords [512,2]　flat [512]</code></div><div class="'+(phase===2?'idp-focus':'')+'"><small>计算 / 复制路径</small><code>'+(phase>=2?process:'待执行')+'</code></div><div><small>shape或mask边界</small><b>'+(phase>=3?detail:'—')+'</b></div></div>'+
 (shown?flatGrid(r,c.actual)+samples(r):'<div class="idp-wait">尚未发布有效映射</div>')+
 (shown&&!r.failure?'<div class="idp-count"><div><small>非PAD项</small><strong>'+r.valid+'</strong></div><div><small>PAD -1</small><strong>'+r.pad+'</strong></div><div><small>逻辑尾脏地址</small><strong>'+r.dirty+'</strong></div></div>':'')+'</article>';
}
function slotScene(c:SlotCase,phase:number){
 const compress=c.ratio===2,c2Example=compress&&c.id==='short-pos';
 return '<div class="idp-slot-scene"><div class="idp-facts"><div><small>逻辑 token / num_actual_tokens</small><strong>'+c.actual+'</strong></div><div><small>图载体 / num_input_tokens</small><strong>512</strong></div><div><small>实际 slot_mapping 长度</small><strong>'+c.slots.length+'</strong></div><div><small>'+(compress?'positions 长度':'storage block size')+'</small><strong>'+(compress?c.positions.length:PAGE)+'</strong></div></div><p class="idp-note">本 idle 示例中的逻辑 dummy token 是图执行参与单位，不是空闲DP收到真实用户请求。slot 是物理KV映射地址；PAD=-1，不可写，0 可以是合法地址。</p>'+
 (compress?'<div class="idp-equation"><b>C2 完成组和位置门</b><code>(slot≥0) ∧ ((slot+1)%2==0) → slot//2；再检查 token&lt;valid_end 与 position%2==1</code><small>'+(c2Example?'131/133/135 → 65/66/67；只有 position[0]=1 存在，候选最终首 flat=65，余行PAD。':'负槽或空输入不产生任何写地址。')+'</small></div>':'<div class="idp-equation"><b>存储块64：以130为固定示例（不是每种输入首项）</b><code>block = floor(130/64)=2；offset = 130%64=2</code><small>实际代码对负槽保留(-1,-1)；示意不等于写入真实KV。</small></div>')+
 '<div class="idp-legend"><span><i class="idp-live"></i>非PAD（逻辑范围内）</span><span><i class="idp-pad"></i>PAD=-1</span><span><i class="idp-dirty"></i>逻辑无效尾仍非PAD</span></div><div class="idp-pair">'+slotBoard(c,'old',phase)+slotBoard(c,'candidate',phase)+'</div>'+
 '<p class="idp-note">'+(c.id==='dirty'?'满长512的脏producer负控：候选没有短slice需要补尾，仍保留511个逻辑无效却非PAD地址，必须单独诊断上游。':c.id==='full'?'满长512复制相等只证明形状/原值保持，不证明这些重复slot在真实请求语义上正确。':c.id==='empty'||c.id==='zero'||c.id==='clean'?'额外重跑相同实际Python AST+NumPy shim，未调用真实NPU。':'对应原报告CPU fixture。旧错误或广播不是每次真实硬件一定损坏KV的结论。')+'</p></div>';
}
function accessGrid(n:number,width:number,label:string){return mapGrid(Array.from({length:CARRIER},(_,i)=>i>=n?'none':i<width?'read':'unsafe'),label);}
function packedBoard(c:PackedCase,v:'old'|'candidate',phase:number){
 const r=packedState(c),old=v==='old',show=old?phase>=2:phase>=4,n=old?CARRIER:r.newReads;
 return '<article class="idp-board" data-packed-variant="'+v+'" data-reads="'+(show?n:'')+'" data-slot-oob="'+(show?(old?r.oldSlotOob:0):'')+'" data-pos-oob="'+(show?(old?r.oldPosOob:0):'')+'"><header><b>'+(old?'旧 packed load':'候选先 bound / in_bounds')+'</b><span class="idp-badge '+(show?(old?'error':'ok'):'')+'">'+(show?(old?'访问域超界风险':'访问域夹紧'):'待计算')+'</span></header><div class="idp-ops"><div><small>load mask</small><code>'+(old?'tokens < num_tokens (=512)':'tokens < min(request_end, effective_actual)')+'</code></div><div><small>'+(old?'随后 valid_end':'effective_actual_tokens')+'</small><code>'+(old?'min('+c.requestEnd+', '+c.actual+') = '+r.oldValidEnd:'min('+c.actual+', '+c.slotLen+(c.ratio===2?', '+c.posLen:'')+') = '+r.bounded)+'</code></div></div>'+
 (show?'<h4>slots load 访问索引域</h4>'+accessGrid(n,c.slotLen,'slots访问域')+'<div class="idp-count"><div><small>计划load索引</small><strong>'+n+'</strong></div><div><small>超真实slotLen</small><strong>'+(old?r.oldSlotOob:0)+'</strong></div></div>'+(c.ratio===2?'<h4>C2 positions load 访问索引域</h4>'+accessGrid(n,c.posLen,'positions访问域')+'<div class="idp-count"><div><small>计划position load</small><strong>'+n+'</strong></div><div><small>超真实posLen</small><strong>'+(old?r.oldPosOob:0)+'</strong></div></div>':'<p class="idp-muted">SWA ratio1 不执行C2 positions load。</p>'):'<div class="idp-wait">尚未展示load域</div>')+
 (phase>=5?'<p class="idp-note">'+(old?'旧有效写mask在load之后；即使最后尾PAD，之前超界访问域不能被取消，真实kernel结果未知。':'公式计划 store 512 行；有效索引域 '+r.end+'，至少 '+r.plannedPad+' 行尾PAD（槽自身valid还可再减少）。group key/flush使用有效长度。')+'</p>':'')+'</article>';
}
function packedScene(c:PackedCase,phase:number){
 const r=packedState(c);return '<div class="idp-packed-scene" data-bound="'+(phase>=3?r.bounded:'')+'" data-valid-end="'+(phase>=3?r.end:'')+'"><div class="idp-facts"><div><small>num_input_tokens</small><strong>512</strong></div><div><small>num_actual_tokens</small><strong>'+c.actual+'</strong></div><div><small>slots tensor len</small><strong>'+c.slotLen+'</strong></div><div><small>positions tensor len</small><strong>'+c.posLen+'</strong></div></div><div class="idp-equation"><b>同样固定图载体，先确定可读取行再访问</b><code>候选 bound=min(actual,slotsLen'+(c.ratio===2?',positionsLen':'')+')，再 min(request_end,bound)</code><small>POS仅C2限制；mask符号推导，未执行 Triton、NPU 或真实内存访问。</small></div><div class="idp-legend"><span><i class="idp-read"></i>合法读取域</span><span><i class="idp-dirty"></i>超输入长度的索引域</span><span><i class="idp-pad"></i>前置mask禁止读取</span></div><div class="idp-pair">'+packedBoard(c,'old',phase)+packedBoard(c,'candidate',phase)+'</div><p class="idp-note">红格只计公式中会启用、但索引超过已知tensor长度的行；不是已观测的NPU OOB、崩溃、实际读到哪块显存或KV破坏。候选真实packed A5 仍待设备验收。</p></div>';
}
function bufferScene(phase:number){
 const b=batchState(phase),show=phase>=3,groups=b.heads.map((v,i)=>'<div class="idp-group"><b>group '+i+' · flat '+v+' / coords '+fmt(b.coords[i])+'</b>'+mapGrid(['live',...reps(511,0).map(()=>'pad' as const)],'512行，首个映射其余PAD')+'<small>head '+v+'，其余511项 -1；coords [512,2] / flat [512]</small></div>').join('');
 return '<div class="idp-buffer-scene" data-shares-memory="'+b.sharedStorage+'" data-heads="'+(show?b.heads.join(','):'')+'" data-view-shape="'+(phase>=2?'2,512,2':'')+'"><div class="idp-equation"><b>两组 SWA：相同 block size 64 的 owner buffer pair</b><code>输入 slots shape [2,1]；调用1 [[130],[260]]；调用2 [[132],[264]]</code><small>旧和新均维护persistent backing storage；候选改的是返回固定图长度的 view 并填充尾部。</small></div><div class="idp-pair"><article class="idp-board"><header><b>旧 view · 第一次调用</b><span class="idp-badge error">'+(phase>=1?'view短于图载体':'待构造')+'</span></header><div class="idp-ops"><div><small>persistent backing shape</small><code>coords [2,512,2] / flat [2,512]</code></div><div><small>返回 view</small><code>'+(phase>=1?'coords [2,1,2] / flat [2,1]':'待观察')+'</code></div></div>'+(phase>=1?'<div class="idp-batch-heads"><div>group 0 · flat 130<br><code>[2,2]</code></div><div>group 1 · flat 260<br><code>[4,4]</code></div></div>':'')+'<p class="idp-note">旧有效短view并非缺少底层buffer；CPU fixture只报告第一次旧调用，未验证旧重复view行为。</p></article><article class="idp-board"><header><b>候选 view · 相同 owner/storage</b><span class="idp-badge '+(phase>=2?'ok':'')+'">'+(phase>=2?'固定图载体':'待构造')+'</span></header><div class="idp-ops"><div><small>persistent backing storage · 符号ID B（非地址）</small><code>coords [2,512,2] / flat [2,512]</code></div><div><small>返回 view</small><code>'+(phase>=2?'coords [2,512,2] / flat [2,512]':'待观察')+'</code></div></div>'+(show?groups:'<div class="idp-wait">尚未显示每组head与511 PAD</div>')+'</article></div><div class="idp-storage"><div><b>调用1 → storage B</b><small>[130,260] + 每组PAD511</small></div><span>→</span><div><b>调用2 → storage B</b><small>'+(phase>=4?'[132,264] + 每组PAD511':'尚未发生')+'</small></div></div><p class="idp-note">'+(phase>=4?'真实CPU shim assertion: np.shares_memory(nf.a,nf2.a) 为真，第二次 nf2[0,0]=132；这是flat backing storage共享，不声称同一view对象或实际 graph设备地址已验证。':'等待第二次调用检验 storage identity。')+'</p></div>';
}
export function renderIdle(scene:IdleScene,caseId:string,phase:number){return scene==='swa'?slotScene(swaCases.find(c=>c.id===caseId)??swaCases[0],phase):scene==='c2'?slotScene(c2Cases.find(c=>c.id===caseId)??c2Cases[0],phase):scene==='packed'?packedScene(packedCases.find(c=>c.id===caseId)??packedCases[0],phase):bufferScene(phase);}
