// Independent educational visualizations, not a reproduction of unverified source footage.
import {P,text,left,rect,line,arrow,path,chip,dot,move,panel,cellGrid,header,footer,wrap} from './harnessworld-rich-kit.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const phase=(s,n)=>Math.max(0,Math.min(n-1,Math.floor(s)));
const tint={blue:P.blueTint,purple:P.purpleTint,green:P.greenTint,orange:P.orangeTint,gray:P.grayTint,gold:P.goldTint,red:P.redTint};
const tokenRow=(x,y,labels,colors=[],w=83,h=48,gap=8,sz=22)=>labels.map((v,i)=>chip(x+i*(w+gap),y,w,h,v,colors[i]?.[0]??P.white,colors[i]?.[1]??P.gray,colors[i]?.[2]??P.ink,sz)).join('');
const faint=[P.paper,'#c7cacc',P.muted],blue=[P.blueTint,P.blue],green=[P.greenTint,P.green],orange=[P.orangeTint,P.orange],purple=[P.purpleTint,P.purple],gold=[P.goldTint,P.gold],red=[P.redTint,P.red];
const small=(x,y,t,c=P.muted,sz=19)=>text(x,y,t,c,sz);
const tag=(x,y,w,t,c=P.blue,fill=P.blueTint)=>chip(x,y,w,38,t,fill,c,c,19);
const pair=(x,y,a,b,t1=blue,t2=blue,w=54,h=43)=>tokenRow(x,y,[a,b],[t1,t2],w,h,3,19);
const boxPath=(pts,c=P.gray,dashed='')=>{let d=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');return path(d,c,2.5,dashed)};
const stateDot=(x,y,x2,y2,active,f,c=P.green)=>active?move(x,y,x2,y2,clamp(f),c):'';
function pagedRadix(step,mode=0,f=0){
 const s=phase(step,5),share=mode===1,matched=s>=3&&share,bArrived=s>=1,bMapped=s>=3,bComputed=s>=4;
 const secondPrefix=share?['P1','P2']:['Q1','Q2'];
 const a= ['P1','P2','A1'],b=[...secondPrefix,'B1','B2'];
 const prefixId=share?'p2':'p0';
 const aPages=['p2','p5'],bPages=bMapped?[prefixId,'p7']:['?','?'];
 const pages=Array.from({length:8},()=>({labels:['·','·'],colors:[faint,faint],ref:0,active:false}));
 pages[2]={labels:['P1','P2'],colors:[matched?green:blue,matched?green:blue],ref:matched?2:1,active:true};
 pages[5]={labels:['A1','·'],colors:[blue,faint],ref:1,active:true};
 if(bMapped&&!share)pages[0]={labels:bComputed?secondPrefix:['待写','待写'],colors:bComputed?[orange,orange]:[faint,faint],ref:1,active:true};
 if(bMapped)pages[7]={labels:bComputed?['B1','B2']:['待写','待写'],colors:bComputed?[orange,orange]:[faint,faint],ref:1,active:true};
 const allocated=pages.filter(p=>p.active).length,unique=pages.reduce((n,p)=>n+p.labels.filter(v=>v!=='·'&&v!=='待写').length,0);
 let z=header('分页与 Radix 前缀：内存与算力分开看','同一组请求、2 token 教学页 · 逻辑地址 ≠ 物理页号 · 仅示意非实测');
 // Input streams and page table.
 z+=panel(24,108,600,387,P.blue,P.blueTint,s<=1,'① 请求与逻辑 token','A 长度 3；B 长度 4，保留页内空槽');
 z+=left(50,239,'请求 A',P.blue,23)+tokenRow(170,202,a.concat('·'),[blue,blue,blue,faint],98,50,7,22);
 z+=left(50,323,'请求 B',P.orange,23)+tokenRow(170,286,bArrived?b:['待到达','·','·','·'],bArrived?[share?green:orange,share?green:orange,orange,orange]:[faint,faint,faint,faint],98,50,7,20);
 z+=rect(170,194,205,66,'none',P.blue,10,1.5)+rect(380,194,205,66,'none',P.blue,10,1.5);
 z+=small(271,276,'逻辑页 L0',P.blue,17)+small(481,276,'逻辑页 L1',P.blue,17);
 z+=small(324,380,bArrived?(share?'相同前缀 P1 P2（可候选复用）':'不同前缀 Q1 Q2（无命中）'):'先运行 A，保存 KV',share?P.green:P.blue,20);
 z+=tag(53,420,165,'页大小 = 2',P.blue,P.white)+tag(231,420,172,'A 末页余 1',P.orange,P.white)+tag(416,420,172,'B 用 2 页',P.blue,P.white);
 z+=panel(656,108,600,387,P.purple,P.purpleTint,s===2,'② 页表与地址翻译','连续的逻辑位置，可以落在离散 GPU 物理页');
 for(let i=0;i<2;i++){
  const yy=205+i*109;
  z+=left(680,yy+29,'请求 '+(i===0?'A':'B'),P.ink,23)+chip(790,yy,84,43,'L0',P.white,P.purple,P.ink,20)+chip(884,yy,84,43,'L1',P.white,P.purple,P.ink,20);
  const v=i===0?aPages:bPages;
  z+=arrow(832,yy+45,832,yy+60,P.purple)+arrow(926,yy+45,926,yy+60,P.purple);
  z+=chip(790,yy+60,84,36,v[0],i===1&&matched?P.greenTint:P.white,i===1&&matched?P.green:P.purple,P.ink,19)+chip(884,yy+60,84,36,v[1],P.white,P.purple,P.ink,19);
  z+=text(1114,yy+63,i===0?'p2 / p5':bMapped?prefixId+' / p7':'定位未完成',i===1&&matched?P.green:P.muted,20);
 }
 z+=small(956,449,'注意：逻辑页号相同，不代表物理地址相同',P.purple,19);
 // Physical block pool with exact locations and occupancy
 z+=panel(24,518,1232,347,P.gray,P.grayTint,s===2||s===4,'③ GPU 物理页池 · 8 × 2 token','相同字母指向相同的 KV 数据，不是把 token 文本重复存进 GPU');
 const px=53,pw=143;
 for(let i=0;i<8;i++){
  const p=pages[i],xx=px+i*pw,outline=p.active?(i===2&&matched?P.green:i===7||i===0?P.orange:P.blue):'#a9b2b9';
  z+=rect(xx,638,132,127,p.active?P.white:'#f3f5f6',outline,9,p.active?3:1.5)+text(xx+66,666,'物理 p'+i,outline,22)+pair(xx+9,680,...p.labels,...p.colors,55,42)+small(xx+66,750,p.active?'引用 '+p.ref:'空闲',outline,18);
  if(s===4&&i===7)z+=dot(xx+66,630,P.orange);
 }
 z+=left(53,799,'已分配 '+allocated+' / 8 页',P.blue,24)+left(403,799,'有效 KV '+unique+' / '+allocated*2+' 槽',P.green,24)+left(802,799,'页尾与待写槽 '+(allocated*2-unique),P.orange,24);
 z+=small(640,839,'页池的物理显存通常已预留；空闲页可再分配，并非一定返还 HBM',P.muted,19);
 if(s===2)z+=move(53+2*pw+66,627,53+5*pw+66,627,clamp(f),P.purple);
 // Radix prefix topology versus separate roots, shared key check.
 z+=panel(24,888,600,426,P.green,P.greenTint,s===3,'④ Radix 前缀查找','token 前缀相同、缓存上下文兼容，才复用同一路径');
 const rx=324,rootY=1000;
 z+=chip(rx-58,rootY,116,39,'Root',P.white,P.gray,P.ink,20);
 if(share){
  z+=arrow(rx,rootY+39,rx,1080,matched?P.green:P.gray)+chip(230,1081,188,46,'P1 · P2 → p2',matched?P.greenTint:P.white,matched?P.green:P.blue,P.ink,21);
  z+=arrow(291,1129,154,1182,P.blue)+arrow(358,1129,487,1182,matched?P.orange:P.gray)+chip(92,1185,126,46,'A1 / p5',P.blueTint,P.blue,P.ink,20)+chip(415,1185,151,46,bMapped?'B1 B2 / p7':'B 待匹配',bMapped?P.orangeTint:P.paper,bMapped?P.orange:P.gray,P.ink,19);
  if(s===3)z+=stateDot(rx,1044,rx,1080,true,f,P.green);
 }else{
  z+=arrow(rx-24,rootY+39,170,1080,P.blue)+arrow(rx+24,rootY+39,479,1080,P.orange)+chip(90,1082,160,46,'P1 P2 / p2',P.blueTint,P.blue,P.ink,19)+chip(399,1082,160,46,bMapped?'Q1 Q2 / p0':'Q1 Q2 / ?',P.orangeTint,P.orange,P.ink,19)+arrow(170,1129,170,1183,P.blue)+arrow(479,1129,479,1183,P.orange)+chip(110,1185,120,46,'A1 / p5',P.blueTint,P.blue,P.ink,19)+chip(405,1185,148,46,bMapped?'B1 B2 / p7':'B1 B2 / ?',P.orangeTint,P.orange,P.ink,19);
 }
 z+=small(324,1283,bMapped?(matched?'命中同一前缀：p2 引用数 1 → 2':'无命中：B 必须拥有独立前缀页'):'查找尚未完成，B 的命中不能提前假定',matched?P.green:P.muted,21);
 z+=panel(656,888,600,426,P.orange,P.orangeTint,s===4,'⑤ 本次 B 的结果','不同机制可共存；不代表两个引擎二选一');
 const labels=['逻辑 B token','已复用前缀','需计算 suffix'];
 const vals=[4,matched?2:0,bMapped?(matched?2:4):4];
 for(let i=0;i<3;i++){
  const yy=1005+i*71;z+=left(682,yy+27,labels[i],P.ink,22);
  for(let k=0;k<4;k++)z+=chip(876+k*62,yy,55,43,k<vals[i]?String(k+1):'·',k<vals[i]?[P.blueTint,P.greenTint,P.orangeTint][i]:P.white,k<vals[i]?[P.blue,P.green,P.orange][i]:'#cbd0d4',P.ink,17);
  z+=text(1215,yy+29,String(vals[i]),[P.blue,P.green,P.orange][i],24);
 }
 z+=small(956,1248,bComputed?(matched?'B 只计算 2 个新 token，额外分配 1 页':'B 计算全部 4 个 token，额外分配 2 页'):'计数是计划量；完成 Prefill 后才能视为已计算',P.orange,20)+small(956,1282,'页分配减少碎片；前缀缓存减少重复计算',P.muted,19);
 const detail=['A 分两页，末页有一个空槽','B 到达：先确认输入 token 与既有前缀','逻辑 L0/L1 映射到离散物理页','匹配结果：'+(share?'同前缀复用 p2':'不同前缀分配 p0'),'计算 B：'+(share?'2 个新 token':'4 个 token')+'（教学）'][s];
 return wrap('分页与Radix：逻辑映射、物理页池、前缀树和B请求',z+footer('当前阶段 '+(s+1)+'/5',detail));
}
function kvCompression(step,mode=0,f=0){
 const s=phase(step,4),dynamic=mode===1,compressed=s>=2,used=s===0?0:compressed?6:12,returned=s===3&&dynamic?10:0,reserved=16-returned,free=reserved-used,device=8+reserved;
 let z=header('KV 压缩为何不一定降低设备显存？','同一教学 GPU：总容量 32 单位 / 其他开销 8 / 初始 KV 池 16');
 z+=panel(24,108,1232,310,P.blue,P.blueTint,s===0||s===1,'① 逻辑有效 KV · 活跃数据','仅画 KV 使用量；它不是驱动报告的整卡占用');
 const qx=74,qw=70;
 for(let i=0;i<16;i++){
  const orig=s===0?false:i<12,alive=i<used;
  z+=chip(qx+i*qw,231,62,58,alive?'KV '+(i+1):orig?'·':'—',alive?P.blueTint:P.white,alive?P.blue:'#c9cdd0',alive?P.blue:P.muted,18);
 }
 z+=left(77,349,'有效数据：'+used+' 单位',P.blue,31)+left(510,349,compressed?'逻辑减少 6 单位（12 → 6）':s===0?'池已初始化，尚无活跃 KV':'输入请求写入 12 个单位',P.green,24);
 z+=small(640,390,'压缩改变每 token 字节数或可保留的 token；这里仅模拟有效负载减半',P.muted,20);
 if(s===1)z+=move(78,218,78+11*qw,218,f,P.blue);
 if(s===2)z+=move(78+11*qw,218,78+5*qw,218,f,P.green);
 // Slot ownership, reserve and return
 z+=panel(24,442,1232,343,P.purple,P.purpleTint,s>=2,'② 引擎 KV 内存池 · 使用 / 可复用 / 返还','数据变小 ≠ 存储池自动缩小；固定池仍由引擎持有');
 const allocX=74;
 for(let i=0;i<16;i++){
   const rel=i>=reserved,active=i<used;
   z+=chip(allocX+i*qw,565,62,63,rel?'返还':active?'使用':'空闲',rel?P.greenTint:active?P.blueTint:P.goldTint,rel?P.green:active?P.blue:P.gold,rel?P.green:active?P.blue:P.gold,17);
   z+=small(allocX+i*qw+31,657,String(i+1),P.muted,15);
 }
 z+=rect(allocX-7,554,Math.max(8,reserved*qw+5),82,'none',P.purple,12,3);
 z+=left(77,704,'池分配 '+reserved,P.purple,25)+left(391,704,'有效 '+used,P.blue,25)+left(684,704,'池内空闲 '+free,P.gold,25)+left(987,704,'已返还 '+returned,P.green,25);
 z+=small(640,747,s===3&&dynamic?'仅此分支假定重新分配、旧缓存与 allocator 预留均真正释放':'固定预分配：释放槽位 = 可以供其他请求使用，但池仍占 GPU 显存',s===3&&dynamic?P.green:P.orange,20);
 if(s===3&&dynamic)z+=move(allocX+15*qw+25,548,allocX+reserved*qw,548,f,P.green);
 // device memory budget and metrics
 z+=panel(24,809,600,505,P.orange,P.orangeTint,s===3,'③ 设备显存视角','整卡用量 = 其他开销 + KV 池实际设备占用');
 const bx=55,by=949,bw=538,h=68,scale=bw/32;
 z+=rect(bx,by,bw,h,P.white,P.gray,9,2);
 z+=rect(bx,by,8*scale,h,P.grayTint,P.gray,6,1)+text(bx+4*scale,by+42,'其他 8',P.ink,20);
 z+=rect(bx+8*scale,by,reserved*scale,h,P.purpleTint,P.purple,4,2)+text(bx+(8+reserved/2)*scale,by+42,'KV 池 '+reserved,P.purple,21);
 z+=rect(bx+(8+reserved)*scale,by,(32-device)*scale,h,P.greenTint,P.green,4,1)+text(bx+(device+(32-device)/2)*scale,by+42,'余 '+(32-device),P.green,20);
 z+=small(324,1062,'当前设备已占用：'+device+' / 32 单位',P.orange,27);
 z+=rect(51,1092,546,128,P.white,'#d7b890',11,1.5);
 z+=left(66,1125,'对照结果（压缩后）',P.orange,23)+left(68,1158,'固定池：16 + 8 = 24',P.ink,23)+left(68,1192,'完全释放的教学分支：6 + 8 = 14',P.green,21);
 z+=small(324,1277,'不要把“可用槽位”当作设备已释放字节',P.muted,19);
 z+=panel(656,809,600,505,P.green,P.greenTint,s===3,'④ 核对哪些指标？','同一时刻对齐三份证据，别混用指标口径');
 const meterRows=[['引擎活跃 KV',String(used),P.blue,P.blueTint,'逻辑数据 / token 占用'],['池已分配',String(reserved),P.purple,P.purpleTint,'预留 tensor / buffer'],['池可复用',String(free),P.gold,P.goldTint,'不必向驱动申请新存储'],['设备显存用量',String(device),P.orange,P.orangeTint,'GPU 进程或设备总量']];
 for(let i=0;i<meterRows.length;i++){const [title,v,c,t,sub]=meterRows[i],yy=947+i*74;z+=rect(683,yy,546,66,P.white,'#adc9b7',7,1.5)+left(700,yy+27,title,P.ink,21)+left(701,yy+51,sub,P.muted,16)+chip(1147,yy+11,65,43,v,t,c,c,23);}
 z+=small(955,1275,'PyTorch allocated / reserved 等需按后端解释',P.muted,19);
 const details=['初始化固定池，设备占用先增加','12 单位活跃数据进入池','压缩到 6 单位；仍在既有池中','对照结果：'+(dynamic?'假定旧分配彻底释放，设备 24→14':'固定池物理 16 不变，设备仍 24')];
 return wrap('KV压缩：逻辑数据、预分配池、可复用空闲、设备显存与验证指标',z+footer('当前阶段 '+(s+1)+'/4',details[s]));
}
// 12 cards arranged in 3×4 grid; every card remains a readable complete mechanism.
const cardSpecs=[
 ['01 K/V 缓存','当前 Q 同时使用历史与当前 K/V',P.blue,tint.blue],['02 分页槽位','逻辑页不要求物理连续',P.purple,tint.purple],['03 前缀复用','匹配的历史 token 无需重算',P.green,tint.green],
 ['04 Radix 树','沿前缀路径命中共享节点',P.green,tint.green],['05 GQA','多个 Q 共享 K/V 头',P.blue,tint.blue],['06 MLA','低秩 latent + 位置 Key',P.purple,tint.purple],
 ['07 KV 量化','降低缓存元素位宽',P.orange,tint.orange],['08 滑动窗口','仅窗口内参与局部注意力',P.orange,tint.orange],['09 淘汰','可驱逐块通常引用为 0',P.gold,tint.gold],
 ['10 Host Offload','GPU 数据搬到 CPU RAM',P.purple,tint.purple],['11 跨节点存储','Worker 通过存储后端复用',P.blue,tint.blue],['12 P/D 传输','Prefill KV 搬到 Decode',P.green,tint.green]
];
const cardTail=(x,y,t,c=P.muted)=>small(x+200,y+264,t,c,17);
const cc=(x,y,w,h,v,c=blue,sz=16)=>chip(x,y,w,h,v,c[0],c[1],c[2]??P.ink,sz);
// Full causal self-attention at token 5: newly projected K5/V5 join the
// historical pairs in this forward pass. Color change marks retention, not eligibility.
export function causalKVState(progress){
 const current=5;
 const attended=Array.from({length:current},(_,i)=>i+1);
 return {current,attended,retained:progress>=.75,history:attended.slice(0,-1)};
}
function cardContent(i,x,y,p,mode,isActive){
 const shared=mode===1,active=p>=.5,complete=p>=.75;let z='';
 const movement=(x1,y1,x2,y2,c=P.green)=>isActive?move(x+x1,y+y1,x+x2,y+y2,p,c):'';
 const chipAt=(xx,yy,w,h,t,c=blue,fs=16)=>cc(x+xx,y+yy,w,h,t,c,fs);
 const txt=(xx,yy,t,c=P.muted,fs=17)=>small(x+xx,y+yy,t,c,fs);
 const lef=(xx,yy,t,c=P.ink,fs=17)=>left(x+xx,y+yy,t,c,fs);
 const ar=(x1,y1,x2,y2,c=P.gray)=>arrow(x+x1,y+y1,x+x2,y+y2,c);
 if(i===0){
  const kv=causalKVState(p);
  z+=chipAt(17,92,60,35,'Q5',orange)+ar(79,110,103,110,P.orange)+lef(107,117,'Attention Q5 → K/V 1–5',P.blue,17);
  z+=ar(182,124,182,139,P.blue)+ar(336,124,336,139,P.orange);
  for(let r=0;r<2;r++){
   z+=lef(15,166+r*43,r?'V':'K',P.ink,17);
   for(const k of kv.attended)z+='<g data-kv-attended="'+k+'" data-kv-kind="'+(r?'V':'K')+'">'+chipAt(47+(k-1)*65,143+r*43,58,34,(r?'V':'K')+k,k!==kv.current?blue:kv.retained?green:orange,16)+'</g>';
  }
  z+=txt(174,239,'历史缓存 1–4',P.blue,16)+txt(336,239,kv.retained?'已留存':'当前投影',kv.retained?P.green:P.orange,15);
  z+=movement(107,110,332,110,P.orange)+cardTail(x,y,'5 对均参与；K5/V5 留存供后续',P.green);
 }else if(i===1){
  for(let k=0;k<3;k++)z+=chipAt(18+k*126,94,108,34,'逻辑L'+k,purple);
  const loc=[2,0,4];for(let k=0;k<5;k++)z+=chipAt(18+k*73,188,65,40,'p'+k,loc.includes(k)?purple:faint,17);
  for(let k=0;k<3;k++){const i1=72+k*126,i2=50+loc[k]*73;z+=ar(i1,130,i2,187,P.purple);if(k===1)z+=movement(i1,132,i2,185,P.purple);}
  z+=cardTail(x,y,'页表：L0→p2, L1→p0, L2→p4');
 }else if(i===2){
  z+=lef(17,120,'A',P.blue)+lef(17,165,'B',P.orange);
  ['P1','P2','A1'].forEach((v,k)=>z+=chipAt(48+k*80,96,72,34,v,blue));
  (shared?['P1','P2','B1']:['Q1','Q2','B1']).forEach((v,k)=>z+=chipAt(48+k*80,142,72,34,v,shared&&active&&k<2?green:orange));
  z+=ar(281,114,326,114,P.blue)+chipAt(329,95,53,36,'KV',blue,15)+ar(281,160,326,160,shared&&active?P.green:P.orange)+chipAt(329,141,53,36,shared&&active?'HIT':'MISS',shared&&active?green:orange,13);
  if(shared)z+=boxPath([[x+83,y+141],[x+83,y+132]],P.green)+boxPath([[x+163,y+141],[x+163,y+132]],P.green)+movement(83,141,83,132,P.green);
  z+=txt(200,215,shared&&active?'命中前缀 P1/P2，只算 B1':'未匹配前缀，B 仍算全部 3 token',shared&&active?P.green:P.orange,17)+cardTail(x,y,'相同前缀 + 兼容模型与缓存上下文');
 }else if(i===3){
  z+=chipAt(158,91,84,30,'Root',faint)+ar(200,121,shared?200:97,147,P.green);
  if(shared){
   z+=chipAt(130,147,140,34,'P1 · P2',active?green:blue)+ar(175,181,98,212,P.blue)+ar(225,181,304,212,P.orange)+chipAt(49,212,98,32,'A1',blue)+chipAt(255,212,98,32,'B1',orange)+movement(200,123,200,145,P.green);
  }else{
   z+=ar(219,121,304,147,P.orange)+chipAt(31,147,133,34,'P1 · P2',blue)+chipAt(238,147,133,34,'Q1 · Q2',orange)+ar(97,181,97,212,P.blue)+ar(304,181,304,212,P.orange)+chipAt(49,212,98,32,'A1',blue)+chipAt(255,212,98,32,'B1',orange)+movement(219,121,304,147,P.orange);
  }
  z+=cardTail(x,y,shared?'复用共享路径；后缀仍各自计算':'两个前缀走不同分支',shared?P.green:P.orange);
 }else if(i===4){
  for(let k=0;k<4;k++)z+=chipAt(22+k*93,93,82,37,'Q'+k,blue,18);
  for(let k=0;k<2;k++)z+=chipAt(59+k*186,190,132,40,'K/V '+k,green,18);
  for(let k=0;k<4;k++){let a=63+k*93,b=125+Math.floor(k/2)*186;z+=ar(a,133,b,187,P.green);if(k===1)z+=movement(a,134,b,186,P.green);}
  z+=txt(200,170,'2 个 Q 头共用 1 个 KV 头',P.blue,17)+cardTail(x,y,'示例 4Q / 2KV；GQA 为模型结构',P.blue);
 }else if(i===5){
  z+=chipAt(15,101,74,34,'hₜ',blue,19)+ar(89,118,143,118,P.purple)+chipAt(145,99,103,38,'W↓KV',purple,17)+ar(248,118,280,118,P.purple)+chipAt(282,100,101,36,'cKV',green,18);
  z+=ar(52,137,52,183,P.blue)+chipAt(15,184,74,34,'kRoPE',orange,14)+ar(90,201,200,201,P.orange)+ar(332,137,332,184,P.green)+chipAt(201,182,184,39,'缓存 cKV + kR',green,17)+movement(248,118,280,118,P.purple);
  z+=cardTail(x,y,'低秩 latent；RoPE Key 另存（MLA）',P.purple);
 }else if(i===6){
  z+=lef(16,112,'16 bit',P.orange);for(let k=0;k<16;k++)z+=rect(x+83+k*19,y+93,16,34,P.orangeTint,P.orange,3,1);
  z+=ar(231,129,231,164,P.orange)+lef(16,191,'8 bit',P.orange);for(let k=0;k<16;k++)z+=rect(x+83+k*19,y+172,16,34,k<8?P.orangeTint:P.white,k<8?P.orange:'#d6d0c9',3,1);
  z+=chipAt(87,215,95,27,'scale',gold,14)+txt(273,235,'额外元数据',P.muted,15)+movement(231,133,231,163,P.orange);
  z+=cardTail(x,y,'元素位宽减半；实际收益需实测',P.orange);
 }else if(i===7){
  const start=active?2:1;for(let k=0;k<8;k++)z+=chipAt(12+k*47,117,43,37,'t'+(start+k),k>=4?green:faint,15);
  z+=rect(x+196,y+108,193,55,'none',P.green,8,2.5)+txt(290,194,'窗口 = 4 token',P.green,19)+ar(42,171,113,171,P.orange)+txt(99,213,active?'t1 已出窗口':'旧 token 将移出',P.orange,16)+movement(42,170,112,170,P.orange);
  z+=cardTail(x,y,'仅适用窗口注意力层；不代表全局删除');
 }else if(i===8){
  const use=[true,true,false,false,true];for(let k=0;k<5;k++){z+=chipAt(15+k*75,113,68,40,'p'+k,use[k]?blue:k===2&&complete?green:gold,16)+txt(49+k*75,176,use[k]?'ref=1':'ref=0',use[k]?P.blue:P.orange,14);}
  z+=ar(199,182,199,207,P.orange)+chipAt(112,207,174,34,complete?'p2 → 可重新分配':'p2 为较旧候选',complete?green:gold,17)+movement(199,183,199,205,P.orange);
  z+=cardTail(x,y,'仍在池中；空闲槽不等于返还 HBM',P.orange);
 }else if(i===9){
  z+=rect(x+15,y+90,174,145,P.blueTint,P.blue,10,2)+txt(102,115,'GPU HBM',P.blue,18)+rect(x+210,y+90,174,145,P.grayTint,P.purple,10,2)+txt(297,115,'CPU RAM',P.purple,18);
  for(let k=0;k<3;k++){z+=chipAt(31+k*48,135,43,38,complete?'·':'KV'+(k+1),complete?faint:blue,13)+chipAt(226+k*48,135,43,38,active?'KV'+(k+1):'·',active?purple:faint,13);}
  z+=ar(168,194,228,194,P.purple)+ar(228,214,168,214,P.blue)+txt(200,238,'搬出 / 取回',P.purple,15)+movement(168,194,228,194,P.purple);
  z+=cardTail(x,y,'跨 PCIe 等链路；取回延迟仍要考虑');
 }else if(i===10){
  z+=chipAt(15,94,128,42,'Worker A',blue,19)+chipAt(257,94,128,42,'Worker B',green,19)+ar(80,136,145,182,P.blue)+ar(255,182,321,136,P.green)+chipAt(120,183,160,49,'共享 KV 对象',purple,18);
  z+=txt(200,165,'网络读写',P.muted,18)+movement(80,137,145,182,P.blue)+movement(256,181,321,136,P.green);
  z+=cardTail(x,y,'共享存储后端 ≠ 两台 GPU 直接共享 HBM');
 }else{
  z+=chipAt(14,94,156,39,'Prefill',blue,21)+chipAt(230,94,156,39,'Decode',green,21);
  for(let k=0;k<3;k++){z+=chipAt(20+k*48,150,43,35,'p'+k,blue,15)+chipAt(236+k*48,150,43,35,active?'p'+k:'·',active?green:faint,15);}
  z+=ar(169,168,228,168,P.blue)+ar(169,211,228,211,P.orange)+txt(200,153,'KV',P.blue,14)+txt(200,231,'控制',P.orange,14)+movement(169,168,228,168,P.blue)+movement(169,211,228,211,P.orange);
  z+=cardTail(x,y,'数据到齐 + 调度前提满足，方能 Decode');
 }
 return z;
}
function kvTwelve(step,mode=0,f=0){
 const s=phase(step,12);let z=header('KV Cache：12 个机制速览','分配 · 复用 · 模型表征 · 位宽 · 生命周期 · 存储搬运（独立教学算例）');
 for(let i=0;i<12;i++){
  const x=24+(i%3)*416,y=108+Math.floor(i/3)*305,[title,sub,c,t]=cardSpecs[i],isActive=i===s;
  z+=rect(x,y,400,286,t,c,15,isActive?4:1.7)+text(x+200,y+42,title,P.ink,25,'middle',730,true)+text(x+200,y+71,sub,P.muted,16);
  z+=cardContent(i,x,y,isActive?clamp(f):1,mode,isActive);
 }
 const current=['Q5 使用历史与当前 5 对 KV；留存供后续','页表将逻辑页翻译到离散物理位置',mode===1?'B 命中 P1/P2，仅算 B1':'B 前缀不同，重新计算全部','Radix 树沿共有 token 找到节点','按组共用 KV 头，减少 KV 头数量','用低秩 latent 和位置 Key 缓存','减少元素位宽，不保证实际显存同比下降','注意力窗口只看最近 token','引用中的块不可随意驱逐；空闲块可重用','在 CPU/GPU 之间搬运数据','跨节点后端读写缓存对象','P/D 数据与控制链路分别满足条件'];
 return wrap('KV Cache 十二个机制教学总览',z+footer('当前阶段 '+String(s+1).padStart(2,'0')+'/12',current[s]));
}
export const renderers={'paged-radix':pagedRadix,'kv-twelve':kvTwelve,'kv-compression':kvCompression};
export const sourceNotes={
 'paged-radix':{sources:[{label:'vLLM 自动前缀缓存设计（页表、块哈希、引用计数）',url:'https://docs.vllm.ai/en/latest/design/prefix_caching/'},{label:'SGLang HiCache 与 Radix Tree',url:'https://docs.sglang.io/docs/advanced_features/hicache_design'}],note:'按已核验选题独立重绘；具体页号、页大小与 token 数是教学算例，不是原视频画面或生产测量。两个引擎均可结合分页与前缀复用。'},
 'kv-twelve':{sources:[{label:'Hugging Face Transformers 因果注意力与 KV Cache',url:'https://huggingface.co/docs/transformers/en/cache_explanation#attention-matrices'},{label:'vLLM 自动前缀缓存与块管理',url:'https://docs.vllm.ai/en/latest/design/prefix_caching/'},{label:'SGLang HiCache 设计与分层存储',url:'https://docs.sglang.io/docs/advanced_features/hicache_design'},{label:'DeepSeek-V2 官方 MLA 介绍',url:'https://github.com/deepseek-ai/DeepSeek-V2/blob/main/README.md'},{label:'vLLM 量化 KV Cache',url:'https://docs.vllm.ai/en/latest/features/quantization/quantized_kvcache/'},{label:'GQA 原论文',url:'https://arxiv.org/abs/2305.13245'}],note:'原帖注明参考 Avi Chawla / DailyDoseofDS；尚未核对原作者12项逐帧目录。此图为基于原帖选题并独立核验官方资料后制作的12个不同机制总览，不等同于原视频。'},
 'kv-compression':{sources:[{label:'vLLM KV Cache 位宽与校准',url:'https://docs.vllm.ai/en/latest/features/quantization/quantized_kvcache/'},{label:'vLLM 块管理与空闲队列',url:'https://docs.vllm.ai/en/latest/design/prefix_caching/'},{label:'PyTorch CUDA 内存管理与 caching allocator',url:'https://docs.pytorch.org/docs/stable/notes/cuda.html#cuda-memory-management'},{label:'PyTorch 设备显存与 allocator 的观测差异',url:'https://docs.pytorch.org/docs/stable/torch_cuda_memory.html'}],note:'16/12/6/32单位为独立教学算例；按需重新分配分支特意假定旧 buffer 与 allocator 预留都已真正释放。逻辑有效数据、池已分配与设备报告是不同口径。'}
};
