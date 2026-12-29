/** Didactic bytearray model of one auxiliary row. No wire encoding, GPU, RDMA or timing. */
export type AuxCase = {id:string; label:string; field:'hidden'|'ordinary'; sourceBytes:number; destinationBytes:number; advertisesSizes:boolean};
export const auxCases:AuxCase[]=[
 {id:'hidden',label:'hidden 64B → 128B（合法不等宽）',field:'hidden',sourceBytes:64,destinationBytes:128,advertisesSizes:true},
 {id:'equal',label:'普通行 64B → 64B（同宽正控）',field:'ordinary',sourceBytes:64,destinationBytes:64,advertisesSizes:true},
 {id:'ordinary',label:'普通行 64B → 128B（拒绝）',field:'ordinary',sourceBytes:64,destinationBytes:128,advertisesSizes:true},
 {id:'reverse',label:'hidden 128B → 64B（拒绝）',field:'hidden',sourceBytes:128,destinationBytes:64,advertisesSizes:true},
 {id:'legacy',label:'旧 P 不公布 sizes（仍有缺口）',field:'hidden',sourceBytes:64,destinationBytes:128,advertisesSizes:false},
];
export const auxStages=['01 · P /route 公布尺寸','02 · D 验证并 REGISTER','03 · P 计算 Copy 目标地址','04 · 写入源 payload','05 · 比较相邻 slot 与未写尾部'];
export type Variant='old'|'candidate';
export function simulateAux(c:AuxCase,variant:Variant){
 const p=c.sourceBytes,d=c.destinationBytes,gate=!c.advertisesSizes?'unknown':c.field==='hidden'?(p<=d?'pass':'reject'):(p===d?'pass':'reject');
 const registered=gate!=='reject'&&variant==='candidate'&&c.advertisesSizes;
 const remoteStride=registered?d:null;
 const stride=remoteStride??p,offset=gate==='reject'?null:stride;
 const before=new Uint8Array(d*2);before.fill(0xA0,0,d);before.fill(0xB1,d);
 const after=before.slice(),payload=new Uint8Array(p).fill(0xC7);
 if(offset!==null)after.set(payload,offset);
 const changed=Array.from(after,(v,i)=>v!==before[i]?i:-1).filter(i=>i>=0);
 return {gate,registered,remoteStride,stride,offset,payload,before,after,changed,
  neighborChanged:changed.filter(i=>i<d).length,targetChanged:changed.filter(i=>i>=d).length,
  tailUnwritten:offset===d?Math.max(0,d-p):null};
}
const hex=(v:number)=>v.toString(16).toUpperCase().padStart(2,'0');
const range=(start:number,stop:number)=>'['+start+', '+stop+')';
const gateLabel=(g:string)=>g==='pass'?'尺寸规则通过':g==='reject'?'拒绝，不写入':'缺 sizes · 未验证';
function cells(bytes:Uint8Array,start:number,stop:number,written:readonly number[]=[],planned:readonly number[]=[]){
 const items=[];for(let i=start;i<stop;i+=16){
  const write=written.includes(i),plan=planned.includes(i),value=hex(bytes[i]);
  items.push('<span class="as-cell '+(write?'as-written':plan?'as-plan':value==='A0'?'as-neighbor':value==='B1'?'as-target':'as-source')+'" data-offset="'+i+'" data-value="'+value+'" data-written="'+write+'" style="--cell-order:'+((i-start)/16)+'" aria-label="字节 '+i+' 到 '+(i+15)+'，'+value+' 重复16次"><small>'+i+'–'+(i+15)+'</small><b>'+value+'</b></span>');
 }
 return '<div class="as-cells" style="--count:'+items.length+'">'+items.join('')+'</div>';
}
function board(c:AuxCase,variant:Variant,stage:number){
 const r=simulateAux(c,variant),d=c.destinationBytes,p=c.sourceBytes,showRegister=stage>=1,showAddress=stage>=2,showWrite=stage>=3;
 const memory=showWrite?r.after:r.before,planned=showAddress&&r.offset!==null?Array.from({length:p},(_,i)=>r.offset!+i):[],written=showWrite?r.changed:[];
 const rejected=r.gate==='reject',title=variant==='old'?'A · 默认旧 REGISTER':'B · 候选 #59919';
 const result=rejected?'布局不合法 · 尚未 REGISTER / Copy':r.neighborChanged?'前一个请求 slot0 的 '+r.neighborChanged+'B 被覆盖':r.tailUnwritten?'目标 slot1 写入 '+p+'B，尾部 '+r.tailUnwritten+'B 未写':'目标 slot1 完整写入 '+p+'B';
 const status=stage===4?result:stage===3?(rejected?'未写入':'已复制 '+p+'B；下一步核对 bytearray'):stage===2?(rejected?'无 Copy descriptor':'目标地址已确定，等待复制'):stage===1?(rejected?'验证拒绝':r.registered?'收到真实 D stride':'REGISTER 不带 item_lens'):'准备发送源尺寸';
 const reg=!showRegister?'待协商':rejected?'拒绝：未继续':r.registered?'D item_lens = ['+d+']':'D item_lens = 缺失';
 const formula=!showAddress?'待算':rejected?'无写入':('slot1 × '+r.stride+'B = '+r.offset+'B');
 const copy=!showAddress?'待创建':rejected?'—':range(r.offset!,r.offset!+p)+' · '+p+'B';
 return '<article class="as-board" data-aux-variant="'+variant+'" data-gate="'+r.gate+'" data-offset="'+(showAddress&&r.offset!==null?r.offset:'')+'" data-neighbor-changed="'+(showWrite?r.neighborChanged:0)+'" data-target-changed="'+(showWrite?r.targetChanged:0)+'" data-tail="'+(showWrite&&r.tailUnwritten!==null?r.tailUnwritten:'')+'">'+
 '<header><strong>'+title+'</strong><span class="as-gate '+(r.gate==='reject'?'danger':r.gate==='unknown'?'warn':'ok')+'">'+(stage===0?'等待 D 验证':gateLabel(r.gate))+'</span></header>'+
 '<div class="as-wire" aria-label="握手与REGISTER往返"><div class="as-wire-end"><b>P</b><small>源行 '+p+'B</small></div><div class="as-wire-arrows"><span class="'+(stage===0?'as-current':'')+'">/route → '+(c.advertisesSizes?'sizes=['+p+']':'不带 sizes')+'</span><span class="'+(stage===1?'as-current':'')+'">← '+reg+'</span></div><div class="as-wire-end"><b>D</b><small>实际行 '+d+'B</small></div></div>'+
 '<div class="as-descriptor '+(stage===2?'as-current':'')+'"><div><small>发送长度 ≠ 目标跨度</small><code>src_len = '+p+'B</code></div><div><small>目标 slot1 byte offset</small><code>'+formula+'</code></div><div><small>Copy 目的区间（左闭右开）</small><code>'+copy+'</code></div></div>'+
 '<div class="as-memory"><div class="as-slot" data-aux-slot="0"><div class="as-ram-title"><b>D · slot0 / 邻居请求</b><code>'+range(0,d)+'</code></div>'+cells(memory,0,d,written,planned)+(showWrite?'<small class="as-row-note">'+(r.neighborChanged?'⚠ 非目标区被写 '+r.neighborChanged+'B':'邻居原内容保持完整')+'</small>':'')+'</div><div class="as-slot-cut">↓ slot1 从 byte '+d+' 开始</div><div class="as-slot" data-aux-slot="1"><div class="as-ram-title"><b>D · slot1 / 本次目标</b><code>'+range(d,d*2)+'</code></div>'+cells(memory,d,d*2,written,planned)+(showWrite?'<small class="as-row-note">'+(r.tailUnwritten?range(d+p,d*2)+' 未写，B1 保持':r.targetChanged?'实际写入 '+r.targetChanged+'B':'目标内容未被写入')+'</small>':'')+'</div></div>'+
 '<p class="as-status '+(stage===4&&(r.neighborChanged||rejected)?'danger':stage===4?'ok':'')+'">'+status+'</p>'+
 (stage===4?'<dl class="as-result"><div><dt>相邻 slot0 改写</dt><dd>'+r.neighborChanged+'B</dd></div><div><dt>目标 slot1 改写</dt><dd>'+r.targetChanged+'B</dd></div><div><dt>目标尾部未写</dt><dd>'+(r.tailUnwritten===null?'—':r.tailUnwritten+'B')+'</dd></div></dl>':'')+'</article>';
}
export function renderAux(c:AuxCase,stage:number){
 const r=simulateAux(c,'old');
 return '<div class="as-source-strip"><div><b>P · source slot0</b><small>'+c.field+' · '+c.sourceBytes+'B · '+range(0,c.sourceBytes)+'</small></div>'+cells(r.payload,0,c.sourceBytes)+'</div><div class="as-comparison">'+board(c,'old',stage)+board(c,'candidate',stage)+'</div>';
}
