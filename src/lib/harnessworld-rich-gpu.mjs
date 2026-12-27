// Re-authored teaching diagrams, based on public CUDA / vLLM documentation.
// Shapes and numbers illustrate the mechanisms; not reproduction of source animation.
import {P,text,left,rect,line,arrow,path,chip,dot,move,panel,cellGrid,header,footer,wrap} from './harnessworld-rich-kit.mjs';
const A=[P.blue,P.purple,P.green,P.orange,P.gold,P.red];
const T=[P.blueTint,P.purpleTint,P.greenTint,P.orangeTint,P.goldTint,P.redTint];
const clamp=(v,n)=>Math.min(n,Math.max(0,Number.isFinite(v)?v:0));
const sub=(x,y,t,c=P.muted)=>text(x,y,t,c,19);
const badge=(x,y,w,label,c=P.blue)=>chip(x,y,w,36,label,P.white,c,c,18);
const empty=(x,y,w,h,c=P.gray)=>rect(x,y,w,h,P.white,c,5,1.5);
const stage=(s,n)=>s>=n;
const progress=(s,n,f)=>s>n?1:s===n?f:0;
function row(x,y,labels,active,c,w=52,h=42){
 return labels.map((t,i)=>chip(x+i*(w+5),y,w,h,t,i<active?c:P.white,c,i<active?P.white:P.ink,19)).join('');
}
function laneGrid(x,y,lanes,active,c,cols=16,w=32,h=31,offset=0){
 return Array.from({length:lanes},(_,i)=>chip(x+(i%cols)*w,y+Math.floor(i/cols)*h,w-3,h-3,String(i+offset),active(i)?c:P.white,active(i)?c:'#c7c7c8',active(i)?P.white:P.muted,14)).join('');
}
function boxes(x,y,step,labels,w=57,h=34,c=P.blue){
 return labels.map((l,i)=>chip(x+i*(w+5),y,w,h,l,i<=step?c:P.white,c,i<=step?P.white:P.muted,17)).join('');
}
const gpuSteps=['Host 传输','Grid / Block','全局内存','合并访存','L2 Cache','Shared 复用','寄存器','Warp / SIMT','分支发散','Warp 调度','Tensor Core','资源占用'];
function gpuMechanisms(step=0,mode=0,f=0){
 const s=clamp(step,11),t=clamp(f,1),scatter=Number(mode)===1;
 const tick=(n)=>progress(s,n,t),hot=(n)=>s===n;
 const labels=['从 CPU 到 GPU：传输与工作分派','HBM：地址布局决定访存交易量','片上缓存：减少冗余访问','SM：线程局部状态和执行单位','调度：掩码执行、切换就绪 Warp','执行与资源：算力和并行度皆有限'];
 let a=header('一张图看懂 GPU 的 12 个核心机制','独立教学重绘 · NVIDIA CUDA 通用执行模型 · 数量非某款 GPU 规格');
 const xs=[24,656],ys=[108,520,932],H=382,W=600;
 for(let j=0;j<6;j++){let x=xs[j%2],y=ys[Math.floor(j/2)];a+=panel(x,y,W,H,A[j],T[j],Math.floor(s/2)===j,labels[j],`${String(2*j+1).padStart(2,'0')} / ${String(2*j+2).padStart(2,'0')}  ·  ${gpuSteps[2*j]}  →  ${gpuSteps[2*j+1]}`);}
 // 01/02 Host DMA & distribution: separate launch control and data route.
 a+=left(48,226,'主机内存',P.blue,21)+row(48,242,['a','b','c','d'],4,P.blue,45,40);
 a+=chip(393,222,192,55,'HBM / Device',P.white,P.blue,P.ink,22);
 a+=arrow(265,262,385,250,P.blue);if(hot(0))a+=move(265,262,385,250,t,P.blue);
 a+=sub(329,291,'数据复制（示意）');
 a+=rect(47,310,151,111,P.white,P.blue,8,2)+text(122,337,'CPU launch',P.blue,19)+chip(61,349,124,46,'Kernel',P.blueTint,P.blue,P.ink,19);
 a+=arrow(199,364,240,364,P.purple,'6 5');
 a+=rect(241,310,150,111,P.white,P.purple,8,2)+text(316,337,'Grid',P.purple,20)+cellGrid(253,348,4,2,32,30,['B0','B1','B2','B3','B4','B5','B6','B7'],(i)=>({fill:i<4?P.purpleTint:P.white,stroke:P.purple,size:14}));
 a+=arrow(395,364,427,364,P.purple);
 for(let i=0;i<2;i++){a+=rect(433,314+i*49,151,42,P.white,P.green,7)+text(506,340+i*49,`SM ${i} ← B${i}`,stage(s,1)?P.green:P.muted,18);}
 if(hot(1))a+=move(395,364,427,364,t,P.purple);
 a+=sub(324,461,'Grid 中的 Block 由资源允许的 SM 接收');
 // 03/04 memory: eight lanes addresses and 32B segments.
 a+=left(680,224,'全局内存 · 八个线程各读 4B（对齐）',P.blue,20);
 for(let j=0;j<8;j++){let xx=683+j*70;a+=chip(xx,241,63,42,`T${j}`,P.blue,P.blue,P.white,20);}
 const segY=325,segW=64;
 for(let j=0;j<8;j++){let xx=682+j*70;a+=rect(xx,segY,segW,56,P.white,P.blue,5,1.4);for(let k=0;k<8;k++)a+=rect(xx+2+k*7.5,segY+4,6,25,(scatter?k===0:j===0)?P.goldTint:P.white,'#d4d6d9',1,1);a+=text(xx+32,segY+47,`S${j}`,P.muted,15);}
 for(let j=0;j<8;j++){const sx=714+j*70,ex=scatter?sx:685+j*7.5;a+=line(sx,284,ex,325,scatter?P.orange:P.green,1.5);if(hot(3))a+=move(sx,284,ex,325,t,scatter?P.orange:P.green);}
 a+=text(956,420,scatter?'8 个片段 × 32B = 256B':'1 个片段 × 32B = 32B',scatter?P.orange:P.green,27);
 a+=sub(956,451,'只画 8 lanes；实际交易量受架构与命中影响');
 // 05/06 L2 hit versus explicit shared tile reuse.
 a+=left(48,630,'L2: 第一次读 X；下一次复用同一地址',P.green,20);
 a+=chip(49,645,129,52,'HBM: X',P.white,P.blue,P.ink,20)+arrow(181,671,235,671,P.blue);
 a+=chip(237,645,141,52,stage(s,4)?'L2: X':'L2: 空',stage(s,4)?P.greenTint:P.white,P.green,P.ink,20)+arrow(381,671,435,671,P.green);
 a+=chip(439,645,140,52,'SM 请求 X',P.white,P.green,P.ink,19);
 if(hot(4))a+=move(t<.5?181:381,671,t<.5?235:435,671,t<.5?t*2:(t-.5)*2,P.green);
 a+=sub(324,729,'Cache hit 不需要再次访问外部显存');
 a+=left(48,773,'Shared memory: 取一块 Tile，供本 Block 复用',P.green,20);
 a+=cellGrid(51,790,4,2,39,40,['a','b','c','d','e','f','g','h'],()=>({fill:P.blueTint,stroke:P.blue,size:17}));
 a+=arrow(212,828,251,828,P.green);
 a+=cellGrid(257,790,4,2,36,40,['a','b','c','d','e','f','g','h'],(i)=>({fill:i<Math.round(tick(5)*8)?'#bfe6cb':P.white,stroke:P.green,size:16}));
 a+=arrow(410,828,447,828,P.green);
 for(let i=0;i<3;i++)a+=chip(454,784+i*30,117,26,`Thread ${i}`,stage(s,5)?P.greenTint:P.white,P.green,P.ink,15);
 a+=sub(324,886,'片上复用 vs 重复读 HBM：同步正确性仍需保障');
 // 07/08 registers and warp lanes.
 a+=left(680,630,'线程私有寄存器：保存中间值',P.orange,20);
 for(let i=0;i<4;i++){const xx=683+i*135;a+=rect(xx,645,125,78,P.white,P.orange,6);a+=text(xx+62,670,`T${i}`,P.orange,17)+chip(xx+9,681,50,33,'r0',P.orangeTint,P.orange,P.ink,16)+chip(xx+64,681,50,33,stage(s,6)?'r1':'—',P.white,P.orange,P.ink,16);}
 a+=sub(956,750,'寄存器总量有限；单线程使用量影响同驻 Block');
 a+=left(680,786,'Warp 0：32 个 lanes 同组执行',P.orange,20);
 a+=laneGrid(683,800,32,i=>stage(s,7)&&i<Math.max(1,Math.floor(tick(7)*32)),P.orange,16,33,33);
 if(hot(7))a+=dot(699+Math.floor(t*15)*33,795,P.orange);
 a+=sub(956,885,'32 线程为一 Warp；执行单元与周期并非固定 1:1');
 // 09/10 mask and ready warp switch.
 a+=left(48,1046,'Warp 发散: if lane < 16（示意）',P.gold,20);
 const branch=hot(8)&&t<.5?0:1;
 a+=left(48,1088,'路径 A',P.green,17)+laneGrid(143,1061,16,i=>stage(s,8)&&(branch===0||s>8),P.green,16,28,32);
 a+=left(48,1133,'路径 B',P.orange,17)+laneGrid(143,1106,16,i=>stage(s,8)&&branch===1,P.orange,16,28,32,16);
 a+=sub(324,1166,'A/B 路径分别掩码执行；有效 lane 减少');
 a+=left(48,1201,'SM Warp 调度: W0 等待访存时，选择就绪 W1',P.gold,20);
 const sched=stage(s,9)&&tick(9)>.35;
 a+=chip(49,1218,162,53,'W0 · 等待',P.white,P.orange,P.orange,19)+chip(220,1218,162,53,sched?'W1 · 发射':'W1 · 就绪',sched?P.green:P.white,P.green,sched?P.white:P.green,19)+arrow(384,1245,427,1245,P.green)+chip(429,1218,149,53,'ALU / Pipe',P.white,P.green,P.ink,20);
 if(hot(9))a+=move(384,1245,427,1245,t,P.green);
 a+=sub(324,1296,'Warp 切换隐藏等待；不是每个线程独立迁移');
 // 11/12 matrix / occupancy samples.
 a+=left(680,1046,'矩阵乘加 D = A × B + C（形状为示意）',P.red,21);
 const mat=(x,y,c,values,on)=>cellGrid(x,y,3,3,29,27,values.map(v=>on?String(v):'—'),()=>({fill:on?c:P.white,stroke:P.red,color:P.ink,size:13}));
 a+=mat(685,1061,P.blueTint,[1,2,3,4,5,6,7,8,9],true);a+=text(785,1108,'×',P.ink,25)+mat(804,1061,P.greenTint,[1,0,0,0,1,0,0,0,1],true);a+=text(904,1108,'+',P.ink,24)+mat(923,1061,P.goldTint,[1,1,1,1,1,1,1,1,1],true);a+=arrow(1016,1100,1047,1100,P.red);a+=mat(1059,1061,P.redTint,[2,3,4,5,6,7,8,9,10],stage(s,10));
 a+=sub(956,1165,'Tensor Core 擅长矩阵乘加；实现依精度/架构');
 a+=left(680,1201,'同驻资源算例：假设每 SM 最多 16 warps',P.red,19);
 for(let i=0;i<16;i++)a+=chip(682+(i%8)*70,1211+Math.floor(i/8)*31,64,27,`W${i}`,stage(s,11)&&i<8?P.purple:P.white,P.purple,stage(s,11)&&i<8?P.white:P.muted,15);
 a+=text(956,1291,stage(s,11)?'8 / 16 = 50% 教学占用率':'等待资源核算：寄存器、共享内存、线程数',P.red,20);
 a+=footer('当前机制',gpuSteps[s]+'  ·  '+(scatter?'分散访存对照':'连续访存对照'));
 return wrap('GPU 的 12 个核心机制',a);
}

const cudaSteps=['Grid 提交','Block 派发','Warp 划分','Warp 执行','切换就绪 Warp'];
function cudaScheduling(step=0,mode=0,f=0){
 const s=clamp(step,4),t=clamp(f,1),div=Number(mode)===1,issued=stage(s,4)&&progress(s,4,t)>.35;
 let a=header('CUDA：百万线程怎样进入 SM？','独立教学重绘 · 8192 Blocks × 128 Threads = 1,048,576 Threads · 仅绘示部分单元');
 a+=panel(24,108,1232,290,P.blue,P.blueTint,s===0||s===1,'01  CPU 提交 Grid；02  选择资源允许的 SM','示意分派非固定硬件策略：Block 必须完整驻留在一个 SM');
 a+=rect(48,220,184,128,P.white,P.blue,11)+text(140,250,'CPU',P.blue,24)+chip(65,268,150,53,'Kernel<<<>>>',P.blue,P.blue,P.white,17);
 a+=arrow(236,284,282,284,P.blue);if(s===0)a+=move(236,284,282,284,t,P.blue);
 a+=rect(286,220,360,128,P.white,P.purple,11)+text(466,248,'Grid: 8192 Blocks',P.purple,23);
 a+=cellGrid(309,263,4,2,80,38,Array.from({length:8},(_,i)=>`B${i}`),(i)=>({fill:i<Math.floor(progress(s,1,t)*8)?P.purple:P.purpleTint,stroke:P.purple,color:i<Math.floor(progress(s,1,t)*8)?P.white:P.ink,size:18}));
 a+=arrow(648,284,708,284,P.purple);if(s===1)a+=move(648,284,708,284,t,P.purple);
 for(let i=0;i<4;i++){let xx=712+(i%2)*254,yy=219+Math.floor(i/2)*68;
   a+=rect(xx,yy,245,60,P.white,P.green,7)+text(xx+48,yy+37,`SM ${i}`,P.green,20);
   a+=chip(xx+86,yy+9,71,42,stage(s,1)?`B${i*2}`:'—',stage(s,1)?P.greenTint:P.white,P.green,P.ink,18)+chip(xx+163,yy+9,71,42,stage(s,1)?`B${i*2+1}`:'—',stage(s,1)?P.greenTint:P.white,P.green,P.ink,18);}
 a+=sub(640,380,'只绘 4 个假设 SM，每 SM 同驻 2 Blocks；调度取决于可用资源');
 // Middle left: a complete block and its four 32-thread warps.
 a+=panel(24,420,600,420,P.purple,P.purpleTint,s===2,'03  Block → Warp','128 threads / Block → 4 warps，lane 0…31');
 for(let w=0;w<4;w++){let y=528+w*65;a+=left(46,y+30,`W${w}`,P.purple,20)+laneGrid(116,y,32,i=>stage(s,2)&&w<Math.max(1,Math.ceil(progress(s,2,t)*4)),A[w],16,30,28);}
 a+=sub(324,811,'每一小格是一个 lane；全 Block 的线程编号连续');
 // Middle right: divergence SIMT visualization with active masks.
 a+=panel(656,420,600,420,P.orange,P.orangeTint,s===3,'04  SIMT 执行与分支','同一 Warp 的活跃 lanes 执行指令；分支产生掩码');
 a+=left(681,538,'执行指令 I0',P.muted,20)+laneGrid(682,551,32,i=>stage(s,3),P.blue,16,33,29);
 a+=left(681,636,div?'if lane < 16：路径 A':'所有 lanes：执行 I1',P.green,20);
 a+=laneGrid(682,650,32,i=>stage(s,3)&&(!div||i<16),P.green,16,33,29);
 a+=left(681,735,div?'else：路径 B':'下一条 I2',P.orange,20);
 a+=laneGrid(682,748,32,i=>stage(s,3)&&(!div||i>=16),div?P.orange:P.green,16,33,29);
 if(s===3)a+=dot(1241,div&&t>.5?772:676,div?P.orange:P.green);
 a+=sub(956,821,div?'两条路径的 lane 掩码各不相同；并非 2 个物理 Warp':'统一路径：32 lanes 参与；不等于实际 GPU 利用率 100%');
 // Bottom: resource limits and ready warp schedule.
 a+=panel(24,862,600,450,P.green,P.greenTint,s===1||s===2,'同驻资源约束','仅作模型：每 SM 假设上限 16 warps');
 for(let w=0;w<16;w++){let x=49+(w%8)*69,y=974+Math.floor(w/8)*46;a+=chip(x,y,63,39,`W${w}`,w<8&&stage(s,1)?(w<4?P.purple:P.blue):P.white,w<4?P.purple:P.blue,w<8&&stage(s,1)?P.white:P.muted,17);}
 a+=left(50,1091,'Block 0: 4 warps',P.purple,22)+left(50,1127,'Block 1: 4 warps',P.blue,22);
 a+=rect(50,1145,537,64,P.white,P.green,8)+rect(52,1147,stage(s,1)?267:0,60,'#b6dfc5',P.green,5,1)+text(319,1187,stage(s,1)?'8 / 16 = 50%':'0 / 16',P.green,29);
 a+=sub(324,1249,'真实限制：寄存器、Shared memory、Max blocks/SM');
 a+=sub(324,1282,'驻留 ≠ 就绪 ≠ 当前发射；占用率并非吞吐率');
 a+=panel(656,862,600,450,P.red,P.redTint,s===4,'05  就绪 Warp 隐藏延迟','W0 等待 HBM 数据；调度器选择 W1（简化）');
 const states=[['W0','访存等待',P.orange],['W1',issued?'发射':'就绪',P.green],['W2','依赖等待',P.gray],['W3','就绪',P.blue]];
 states.forEach(([w,z,c],i)=>{let y=971+i*53;a+=chip(680,y,76,43,w,c,c,P.white,19)+chip(764,y,152,43,z,P.white,c,c,18);});
 a+=rect(1003,1015,223,143,P.white,P.red,9)+text(1114,1053,'Issue / Execute',P.red,22)+chip(1019,1072,192,53,issued?'W1 发射 I0':'等待就绪选择',issued?P.green:P.white,P.green,issued?P.white:P.ink,20);
 a+=arrow(917,1045,995,1084,P.green);if(s===4)a+=move(917,1045,995,1084,t,P.green);
 a+=rect(680,1195,545,54,P.white,P.gray,8)+text(952,1230,issued?'周期示意：先发射 W1，无需等 W0 完成':'W0 数据未回来，其他 Warp 仍可被检查',P.ink,20);
 a+=sub(956,1284,'真实 SM 可能有多个调度器与执行管线');
 a+=footer('当前阶段',cudaSteps[s]+' · '+(div?'分支发散对照':'统一执行对照'));
 return wrap('CUDA Grid Block Warp 与 SM 调度',a);
}

const capSteps=['总设备显存','模型权重 560 GiB','运行开销 48 GiB','KV 预留 64 GiB','检查剩余'];
function gpuCapacity(step=0,mode=0,f=0){
 const s=clamp(step,4),t=clamp(f,1),cap=Number(mode)===1?96:80;
 const required=84,weights=70,over=6,kv=8,limit=cap*8;
 const components=[weights,over,kv],cs=[P.blue,P.purple,P.gold],ts=[P.blueTint,P.purpleTint,P.goldTint],names=['权重','开销','KV'];
 const frac=i=>progress(s,i+1,t),shown=components.map((v,i)=>v*frac(i)),used=shown.reduce((a,b)=>a+b,0);
 let a=header('GPU 部署容量：权重装得下就够吗？','8 卡匀切教学算例 · GiB (2³⁰ B) · 非 Kimi K3 实际权重、非真实 GPU 规格承诺');
 a+=panel(24,108,1232,240,P.gray,P.grayTint,s===0,'一  容量 = 卡数 × 每卡物理预算','8 张卡；假设权重、运行开销和 KV 预算均匀分布');
 a+=chip(49,214,331,100,`8 × ${cap} GiB`,P.white,P.blue,P.blue,30);
 a+=text(420,276,'=',P.muted,39)+chip(466,214,332,100,`${limit} GiB`,P.blue,P.blue,P.white,32);
 a+=rect(828,214,404,100,P.white,P.gray,10)+text(1030,249,'可切换 8×80 与 8×96',P.muted,20)+text(1030,290,cap===80?'总物理预算 640 GiB':'总物理预算 768 GiB',P.ink,24);
 // Concrete rank-by-rank allocated amount, overflow hatching outside boundary.
 a+=panel(24,370,1232,550,P.blue,P.blueTint,s===1||s===2||s===3,'二  逐卡装箱：每个 Rank 都有自己的显存边界','理想均分：70 GiB 权重 + 6 GiB 开销 + 8 GiB KV = 84 GiB / Rank');
 const top=494,base=830,h=306,scale=h/96;
 let legendX=52;names.forEach((n,i)=>{a+=rect(legendX,472,22,20,cs[i],cs[i],2)+left(legendX+30,489,n,P.ink,19);legendX+=150;});
 a+=rect(legendX,472,22,20,P.redTint,P.red,2)+left(legendX+30,489,'越界',P.red,19);
 for(let r=0;r<8;r++){
  const x=48+r*150,bw=116,capH=cap*scale;
  a+=rect(x,base-capH,bw,capH,P.white,P.gray,7,2);
  let prev=0;
  for(let i=0;i<3;i++){
   let v=shown[i],within=Math.max(0,Math.min(v,cap-prev)),out=Math.max(0,v-within);
   if(within>0.05){const sh=within*scale;a+=rect(x,base-(prev+within)*scale,bw,sh,cs[i],cs[i],3,1);if(sh>21)a+=text(x+bw/2,base-(prev+within/2)*scale+7,`${Math.round(v)}`,i===2?P.ink:P.white,20);}
   if(out>0.05){const y=base-(prev+v)*scale,avail=out*scale;a+=rect(x,y,bw,avail,P.redTint,P.red,3,1.8);for(let k=0;k<3;k++)a+=line(x+10+k*36,y+avail-1,x+18+k*36,y+1,P.red,1.6);}
   prev+=v;}
  a+=line(x-4,base-capH,x+bw+4,base-capH,P.red,2,'5 4');
  a+=text(x+bw/2,base-Math.max(cap,used)*scale-10,`${cap}GiB`,P.red,16);
  a+=text(x+bw/2,862,`Rank ${r}`,P.ink,21)+text(x+bw/2,890,stage(s,4)?(cap>=required?'余 12':'缺 4'):`${Math.round(used)} /${cap}`,cap===80&&stage(s,4)?P.red:P.green,19);
 }
 a+=rect(944,468,276,32,P.white,P.gray,6)+text(1082,490,'红虚线 = 每卡上限',P.red,18);
 // Lower left: fixed totals and balance.
 a+=panel(24,942,600,370,P.green,P.greenTint,s===4,'三  总量核算','以下均为同一 8 卡模型算例');
 const totalRows=[['模型权重 560 GiB',P.blue],['运行开销 48 GiB',P.purple],['KV 预留 64 GiB',P.gold]];
 totalRows.forEach(([n,c],i)=>{let y=1055+i*40;a+=rect(49,y-24,25,25,c,c,4)+left(86,y-3,n,P.ink,23)+text(583,y-3,stage(s,i+1)?String(components[i]*8):'待计',stage(s,i+1)?c:P.muted,22,'end');});
 a+=line(50,1151,589,1151,P.gray,2);
 a+=left(50,1184,'完整需求',P.muted,22)+text(582,1184,'672 GiB',P.ink,25,'end');
 a+=rect(49,1200,539,67,cap>=84?P.greenTint:P.redTint,cap>=84?P.green:P.red,8,2)+text(319,1244,stage(s,4)?(cap>=84?'768 − 672 = 96 GiB 余量':'640 − 672 = −32 GiB 缺口'):'逐项计入，最后核对需求',cap>=84?P.green:P.red,25);
 a+=sub(324,1293,'权重能装下，不等于服务启动成功');
 // Lower right: aggregate inequality counterexample.
 a+=panel(656,942,600,370,P.orange,P.orangeTint,s===4,'四  总量通过，单 Rank 仍可能失败','另例：保持总权重 560 GiB，Rank 7 权重偏大');
 for(let i=0;i<8;i++){
   const x=684+i*68,total=(i===7?84:68)+6+8,bar=90;
   a+=rect(x,1138-bar,61,bar,P.white,P.gray,4,1);
   const hh=Math.min(total,96)*bar/96,overage=total>96;
   a+=rect(x,1138-hh,61,hh,i===7?P.orange:'#9cc8a8',i===7?P.orange:P.green,3,1);
   if(overage)a+=rect(x,1138-total*bar/96,61,(total-96)*bar/96,P.red,P.red,0,1);
   a+=text(x+30,1140+22,`R${i}`,P.muted,16)+text(x+30,1138-hh-5,String(total),overage?P.red:P.green,17);
 }
 a+=line(680,1048,1227,1048,P.red,2,'5 4')+text(682,1041,'96GiB 上限',P.red,15,'start');
 a+=text(956,1199,'7 × 82 + 98 = 672 GiB',P.ink,25);
 a+=text(956,1241,'Rank 7: 98 > 96 GiB，局部失败',P.red,24);
 a+=sub(956,1278,'实际需逐 Rank 峰值、KV profile、通信与图捕获');
 a+=footer('当前阶段',capSteps[s]+' · '+(cap>=84?'8×96 GiB':'8×80 GiB'));
 return wrap('GPU 部署逐卡容量和 KV 预算',a);
}

export const renderers={'gpu-mechanisms':gpuMechanisms,'cuda-scheduling':cudaScheduling,'gpu-capacity':gpuCapacity};
const pm='https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html';
const bp='https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html';
const va='https://docs.vllm.ai/en/latest/configuration/engine_args.html';
export const sourceNotes={
 'gpu-mechanisms':{steps:gpuSteps,sources:[{label:'NVIDIA CUDA Programming Model：线程层次与执行模型',url:pm},{label:'CUDA Best Practices Guide：访存合并、L2、Shared、Occupancy',url:bp}],note:'独立教学重绘，已核验 CUDA 官方机制；12 项为原创教学目录，并非已核验的原作者动画目录。示意数量不代表具体 GPU 规格。'},
 'cuda-scheduling':{sources:[{label:'NVIDIA CUDA Programming Model：Grid、Block、Warp、SIMT',url:pm},{label:'CUDA Best Practices Guide：资源约束与 Occupancy',url:bp}],note:'独立教学重绘。4 SM 和 16 warp 上限是虚构的简化模型，不是实机调度或性能结果；8192×128 的线程总数可复算。'},
 'gpu-capacity':{sources:[{label:'vLLM Engine Arguments：GPU memory utilization / KV cache memory budget',url:va}],note:'独立教学重绘，沿用 560+48+64=672 GiB 的假设预算。非 Kimi K3 权重大小、GPU 实机 SKU 或部署测试；第二个反例在总量不变时模拟 Rank 7 的局部超限。'}
};
