// 独立教学重绘：四种并行的具体切分维度和通信，不是原帖逐帧复制。
import {P,text,left,rect,line,arrow,path,chip,dot,move,panel,header,footer,wrap} from './harnessworld-rich-kit.mjs';

const blue=P.blue, purple=P.purple, green=P.green, orange=P.orange, gray=P.gray;
const colors=[blue,purple,green,orange], tints=[P.blueTint,P.purpleTint,P.greenTint,P.orangeTint];
const pct=f=>Math.max(0,Math.min(1,Number(f)||0));
const Xs=[24,654], W=602;
const stepMark=(x,y,label,c)=>rect(x,y,32,32,c,c,8,0)+text(x+16,y+23,label,'#fff',19);
const sub=(x,y,s,c=P.muted,size=18)=>text(x,y,s,c,size);
const strip=(x,y,labels,{c=blue,fill=P.blueTint,w=44,h=34,gap=4,size=17}={})=>labels.map((l,i)=>chip(x+i*(w+gap),y,w,h,String(l),fill,c,P.ink,size)).join('');
const tag=(x,y,w,lab,col,tint)=>chip(x,y,w,31,lab,tint,col,col,17);
const bits=(x,y,n,col,fill,w=16,h=29)=>Array.from({length:n},(_,i)=>rect(x+i*(w+3),y,w,h,fill,col,4,1.6)).join('');

// DP: each replica has full weights, routes distinct requests; no shared KV implied.
function dp(x,y,long,cross,active,f,inf){
  const b=blue, tint=P.blueTint, n=long?16:8, lbl=inf?(cross?'节点 A / GPU0':'GPU0'):'GPU0 / DP0';
  let out=panel(x,y,W,446,b,tint,active,'DP · 请求维','同一模型复制两份，独立处理请求 A / B');
  out+=stepMark(x+16,y+15,'1',b);
  out+=chip(x+178,y+100,246,45,inf?'API 网关 / Router':'Prefill 路由器','#fff',b,b,22);
  out+=chip(x+36,y+111,110,39,'请求 A','#dbe8ff',b,b,18)+chip(x+456,y+111,110,39,'请求 B','#f4e5fb',purple,purple,18);
  out+=arrow(x+150,y+131,x+178,y+131,b)+arrow(x+453,y+131,x+424,y+131,purple);
  const lanes=[{ox:x+24,col:b,tint:'#e0ecff',title:lbl,name:'副本 W（完整）',req:'A'},
               {ox:x+309,col:purple,tint:'#f0e3fb',title:inf?(cross?'节点 B / GPU0':'GPU1'):'GPU1 / DP1',name:'副本 W（完整）',req:'B'}];
  lanes.forEach((r,i)=>{
    out+=rect(r.ox,y+191,269,174,'#fff',r.col,13,2);
    out+=text(r.ox+134,y+219,r.title,r.col,22);
    out+=strip(r.ox+16,y+230,['L1','L2','L3','L4'],{c:r.col,fill:r.tint,w:55,h:36,size:18});
    out+=text(r.ox+134,y+286,r.name,P.ink,18);
    const seq=Array.from({length:long&&!inf?4:8},(_,j)=>inf?r.req+(j+1):(long?String(4*j+1)+'–'+String(4*j+4):String(j+1)));
    out+=strip(r.ox+12,y+300,seq,{c:r.col,fill:r.tint,w:long&&!inf?56:28,h:35,gap:long&&!inf?7:3,size:long&&!inf?16:15});
    if(active&&pct(f)>.6) out+=rect(r.ox+9,y+297,251,41,'none',r.col,8,4);
    out+=text(r.ox+134,y+352,inf?'独立 KV / '+r.req:'本地 '+n+' tokens · '+r.req,r.col,15);
  });
  out+=arrow(x+256,y+145,x+110,y+191,b)+arrow(x+346,y+145,x+455,y+191,purple);
  if(active)out+=move(x+256,y+145,x+110,y+191,pct(f),b)+move(x+346,y+145,x+455,y+191,pct(f),purple);
  out+=text(x+301,y+397,inf?'副本间不必为每个 token 归约':'请求 A、B 可同时 Prefill；不切一条长序列',P.ink,19);
  out+=text(x+301,y+423,'权重各有一份 · KV 归属各自实例',b,18);
  return out;
}

// Exact numeric row-parallel linear layer example X=[1,2,3,4], W=[[1,0],[0,2],[1,1],[2,0]].
function tp(x,y,long,cross,active,f,inf){
 let out=panel(x,y,W,446,purple,P.purpleTint,active,'TP · 张量维','按输入特征切矩阵；局部乘积归约为完整输出');
 out+=stepMark(x+16,y+15,inf?'2':'1',purple);
 out+=left(x+24,y+113,'同一个 token 的 X =',P.ink,19);
 out+=strip(x+237,y+91,['1','2','3','4'],{c:purple,fill:'#f1e5ff',w:55,h:34,size:20});
 const cards=[{ox:x+20,label:inf?(cross?'节点 A / Rank0':'GPU0 / Rank0'):'Rank0',xv:['1','2'],mat:[1,0,0,2],partial:['1','4'],c:blue,t:P.blueTint},
             {ox:x+312,label:inf?(cross?'节点 B / Rank1':'GPU1 / Rank1'):'Rank1',xv:['3','4'],mat:[1,1,2,0],partial:['11','3'],c:green,t:P.greenTint}];
 cards.forEach((r,i)=>{
   out+=rect(r.ox,y+144,270,168,'#fff',r.c,12,2);
   out+=text(r.ox+135,y+170,r.label,r.c,20);
   out+=strip(r.ox+19,y+188,r.xv,{c:r.c,fill:r.t,w:37,h:31,size:19,gap:4});
   out+=text(r.ox+109,y+210,'×',P.ink,23);
   for (let j=0;j<4;j++)out+=chip(r.ox+132+(j%2)*38,y+182+Math.floor(j/2)*33,33,29,r.mat[j],r.t,r.c,P.ink,18);
   out+=text(r.ox+217,y+220,'W'+i,P.muted,16);
   out+=left(r.ox+13,y+288,'局部 Y =',P.muted,17);
   out+=strip(r.ox+100,y+261,r.partial,{c:r.c,fill:r.t,w:66,h:36,size:20,gap:5});
 });
 out+=arrow(x+154,y+311,x+154,y+335,purple)+arrow(x+448,y+311,x+448,y+335,purple);
 out+=rect(x+65,y+335,472,59,'#fff',purple,12,2)+text(x+301,y+359,'AllReduce Σ： [1,4] + [11,3]',purple,22);
 out+=text(x+301,y+382,'每 rank 得到 Y = [12, 7]',P.ink,21);
 if(active) {
   const a=pct(f);
   if(a<1/3){
      cards.forEach(r=>{out+=rect(r.ox+11,y+178,204,73,'none',r.c,7,3);});
   }else if(a<2/3){
      cards.forEach(r=>{out+=rect(r.ox+93,y+256,146,46,'none',r.c,7,3);});
   }else{
      out+=move(x+154,y+312,x+154,y+335,(a-2/3)*3,purple)+move(x+448,y+312,x+448,y+335,(a-2/3)*3,purple);
      out+=rect(x+62,y+332,478,65,'none',purple,12,4);
   }
 }
 out+=text(x+301,y+423,inf?(cross?'示意跨节点：NIC / 互联承载集合通信':'示意单机：GPU 高速互联承载归约'):(long?'16 tokens 都做同类分片；归约量随工作负载变化':'8 tokens 都做同类分片；不能当所有算子都归约'),P.muted,17);
 return out;
}

// DEP is the composite data-parallel attention + expert-parallel MoE path,
// demonstrated with attention TP=1, attention DP=2, EP=2 on two ranks.
function dep(x,y,long,active,f){
 const c=blue,tint=P.blueTint, n=long?16:8, a=pct(f);
 let out=panel(x,y,W,446,c,tint,active,'DEP · Attention DP + EP','MoE：注意力按请求切；专家按编号分布');
 out+=stepMark(x+16,y+15,'2',c);
 const r0=x+24,r1=x+309;
 const rs=[{x:r0,rank:'Rank0',req:'A',col:blue,bg:'#dce9ff',es:['E0','E1']},{x:r1,rank:'Rank1',req:'B',col:green,bg:'#dcefe2',es:['E2','E3']}];
 rs.forEach(r=>{
   out+=rect(r.x,y+101,269,94,'#fff',r.col,10,2)+text(r.x+134,y+126,r.rank+' · Attention',r.col,20);
   out+=text(r.x+134,y+151,'请求 '+r.req+'：'+n+' tokens',P.ink,20);
   out+=chip(r.x+12,y+161,120,27,'Attention W',r.bg,r.col,r.col,15)+chip(r.x+138,y+161,118,27,'本地 KV '+r.req,r.bg,r.col,r.col,15);
 });
 out+=text(x+301,y+215,'Router 示例：A1 → E0/E2；B1 → E1/E3',P.ink,18);
 const startY=y+220, targetY=y+275;
 // Four edges: same-rank E0, E3 and cross-rank E2, E1.
 out+=line(r0+134,startY,r0+69,targetY,blue,3)+line(r1+134,startY,r1+199,targetY,green,3);
 out+=line(r0+134,startY,r1+69,targetY,blue,3,'6 5')+line(r1+134,startY,r0+199,targetY,green,3,'6 5');
 out+=rect(x+210,y+235,180,30,'#fff',orange,6,1.6)+text(x+300,y+256,'跨 Rank Dispatch',orange,17);
 rs.forEach((r,i)=>{
   out+=rect(r.x,y+274,269,68,'#fff',r.col,9,2);
   out+=chip(r.x+11,y+283,116,38,r.es[0]+' · A1',r.bg,r.col,P.ink,17);
   out+=chip(r.x+142,y+283,116,38,r.es[1]+' · B1',r.bg,r.col,P.ink,17);
   out+=text(r.x+134,y+338,'EP 专家权重仅本地分片',r.col,14);
 });
 out+=rect(r0,y+367,269,35,'#fff',blue,7,2)+text(r0+134,y+391,'Combine → A1 返回 Rank0',blue,17);
 out+=rect(r1,y+367,269,35,'#fff',green,7,2)+text(r1+134,y+391,'Combine → B1 返回 Rank1',green,17);
 out+=arrow(r0+134,y+342,r0+134,y+366,blue)+arrow(r1+134,y+342,r1+134,y+366,green);
 out+=line(r1+69,y+342,r0+134,y+366,blue,2.5,'5 4')+line(r0+199,y+342,r1+134,y+366,green,2.5,'5 4');
 if(active){if(a<.25){rs.forEach(r=>out+=rect(r.x-2,y+99,273,98,'none',r.col,10,4));}else if(a<.7){
    const j=(a-.25)/.45;
    out+=move(r0+134,startY,r0+69,targetY,j,blue)+move(r0+134,startY,r1+69,targetY,j,blue)+move(r1+134,startY,r0+199,targetY,j,green)+move(r1+134,startY,r1+199,targetY,j,green);
 }else{const j=(a-.7)/.3;out+=move(r0+134,y+342,r0+134,y+366,j,blue)+move(r1+134,y+342,r1+134,y+366,j,green)+move(r1+69,y+342,r0+134,y+366,j,blue)+move(r0+199,y+342,r1+134,y+366,j,green);}}
 out+=text(x+301,y+427,'Attention TP=1 · DP=2 · EP=2；不是复制完整 MoE',c,17);
 return out;
}

function pp(x,y,long,cross,active,f,inf){
 const c=green, tint=P.greenTint, m=inf?3:(long?4:3);
 let out=panel(x,y,W,545,c,tint,active,'PP · 层深维','前段权重 L1–L2，后段权重 L3–L4');
 out+=stepMark(x+16,y+15,'3',c);
 out+=chip(x+24,y+103,115,40,'微批 A','#fff',c,c,20);
 const ox=[x+158,x+358];
 ['Stage 0','Stage 1'].forEach((s,i)=>{
    out+=rect(ox[i],y+97,178,110,'#fff',c,11,2);
    out+=text(ox[i]+89,y+123,s,c,19);
    out+=strip(ox[i]+17,y+134,i===0?['L1','L2']:['L3','L4'],{c,fill:'#d4eedf',w:66,h:35,size:19,gap:7});
    out+=text(ox[i]+89,y+192,inf?(cross?'节点 '+(i===0?'A':'B'):'GPU'+i):'GPU'+i,P.muted,17);
 });
 out+=arrow(x+139,y+123,x+158,y+123,c)+arrow(x+336,y+151,x+358,y+151,c)+arrow(x+536,y+151,x+570,y+151,c);
 if(active)out+=move(x+336,y+151,x+358,y+151,pct(f),c);
 out+=text(x+301,y+237,'Stage 间传的是激活，不是完整模型权重',P.ink,19);
 out+=left(x+25,y+277,'前向流水：每格一个教学节拍',P.muted,18);
 const cellW=83, start=x+121, colors2=['#b3cef6','#c2e5d0','#f8d9aa','#e2c8f4'];
 for(let i=0;i<m+1;i++)out+=text(start+i*cellW+(cellW-5)/2,y+313,'t'+(i+1),P.muted,18);
 ['GPU0','GPU1'].forEach((g,ri)=>{
   out+=left(x+25,y+350+ri*56,g,c,20);
   for(let j=0;j<m+1;j++){
    const idx=j-ri, is=idx>=0&&idx<m;
    const fill=is?colors2[idx]:'#fff';
    out+=chip(start+j*cellW,y+325+ri*56,cellW-5,46,is?String.fromCharCode(65+idx):'气泡',fill,is?c:'#bfc8c2',is?P.ink:P.muted,19);
   }
 });
 const now=Math.min(m,Math.floor(pct(f)*(m+1)));
 if(active)out+=rect(start+now*cellW-2,y+319,cellW-1,108,'none',orange,7,4);
 out+=text(x+301,y+455,'有效格 '+(2*m)+' / '+(2*(m+1))+' · 空闲格 2（理想模型）',c,20);
 out+=text(x+301,y+488,inf?(cross?'跨节点激活交接：需网络链路，不等于强制 hostNetwork':'机内激活交接：GPU 互联路径'):(long?'教学对照：4 个微批；长上下文不保证微批数量':'教学对照：3 个微批；短上下文不代表固定微批'),P.muted,17);
 out+=text(x+301,y+520,'阶段越多、微批越少 → 气泡占比通常越显著',P.ink,17);
 return out;
}

// CP: demonstrative 8×8 causal tiles. In long mode each tile represents two tokens.
function cp(x,y,long,active,f){
 const c=orange,tint=P.orangeTint, size=long?16:8,split=size/2;
 let out=panel(x,y,W,545,c,tint,active,'CP · 上下文维','同一请求切序列，保持全局因果注意力');
 out+=stepMark(x+16,y+15,'4',c);
 const labs=Array.from({length:8},(_,i)=>long?String(2*i+1)+'-'+String(2*i+2):String(i+1));
 out+=left(x+29,y+115,'请求 X：'+size+' tokens',P.ink,19);
 out+=strip(x+30,y+130,labs.slice(0,4),{c:blue,fill:'#dce9ff',w:62,h:38,size:17,gap:5});
 out+=strip(x+304,y+130,labs.slice(4),{c:green,fill:'#d6efdd',w:62,h:38,size:17,gap:5});
 out+=text(x+162,y+194,'Rank0: '+split+' tokens',blue,20)+text(x+437,y+194,'Rank1: '+split+' tokens',green,20);
 out+=arrow(x+162,y+171,x+162,y+213,blue)+arrow(x+437,y+171,x+437,y+213,green);
 out+=rect(x+40,y+216,244,72,'#fff',blue,10,2)+text(x+162,y+241,'本地 Q0/K0/V0',blue,19)+text(x+162,y+270,'W 完整复制',P.muted,16);
 out+=rect(x+316,y+216,244,72,'#fff',green,10,2)+text(x+438,y+241,'本地 Q1/K1/V1',green,19)+text(x+438,y+270,'W 完整复制',P.muted,16);
 out+=arrow(x+283,y+246,x+315,y+246,orange); if(active)out+=move(x+283,y+246,x+315,y+246,pct(f),orange);
 out+=text(x+301,y+314,'全局因果掩码：Q（行）× K（列）',P.ink,19);
 const mx=x+77,my=y+337,sz=21;
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const remote=i>=4&&j<4, local=j<=i;
   const remoteRow=4+Math.min(3,Math.floor(pct(f)*4));
   const fill=local?(remote?(active&&i===remoteRow?'#ebaa69':'#f4c99f'):i<4?'#b7cef5':'#b7dfc4'):'#fff';
   out+=rect(mx+j*sz,my+i*sz,sz-3,sz-3,fill,local?(remote?orange:i<4?blue:green):'#e3dfd8',2,1.4);
 }
 out+=line(mx+4*sz-2,my-6,mx+4*sz-2,my+8*sz-2,orange,2.5,'4 3')+line(mx-6,my+4*sz-2,mx+8*sz-2,my+4*sz-2,orange,2.5,'4 3');
 if(active)out+=rect(mx-3,my+(4+Math.min(3,Math.floor(pct(f)*4)))*sz-2,8*sz+4,sz+2,'none',orange,3,3);
 out+=text(mx+42,y+334,'K0',blue,17)+text(mx+126,y+334,'K1',green,17);
 out+=left(x+30,my+47,'Q0',blue,17)+left(x+30,my+134,'Q1',green,17);
 const legendX=x+315;
 [[blue,'本地早段'],[green,'本地晚段'],[orange,'远端 K/V'],['#b1b8b5','未来掩码']].forEach(([col,l],i)=>{out+=rect(legendX,my+5+i*35,17,17,i===3?'#fff':col,col,3,1.5)+left(legendX+26,my+19+i*35,l,P.ink,18);});
 out+=left(legendX,my+145,'橙区：晚段 Q1',orange,17)+left(legendX,my+169,'仍需早段 K0/V0',orange,17);
 out+=text(x+301,y+527,long?'每格2 token 的块示意 · 块内仍有因果掩码':'每格1 token · 实现也可按头/环等方式交换',P.muted,16);
 return out;
}

// EP: top-2 tensor routing; rank0 holds E0/E1, rank1 E2/E3; local and remote actual assignments.
function ep(x,y,cross,active,f){
 const c=orange, tint=P.orangeTint;
 let out=panel(x,y,W,545,c,tint,active,'EP · 专家维','MoE 路由器为 token 选 Top-2 专家，再汇聚输出');
 out+=stepMark(x+16,y+15,'4',c);
 out+=text(x+301,y+116,'Token A/B 在 Rank0 · C/D 在 Rank1',P.ink,19);
 const xs=[x+30,x+178,x+326,x+474];
 ['A','B','C','D'].forEach((t,i)=>out+=chip(xs[i],y+132,98,38,t,i<2?'#dbe8ff':'#dcefe2',i<2?blue:green,P.ink,22));
 out+=rect(x+30,y+185,542,40,'#fff',c,9,2)+text(x+301,y+211,'Router → 每 token Top-2 expert IDs',orange,19);
 xs.forEach(xx=>out+=arrow(xx+49,y+170,xx+49,y+185,c));
 const A=[0,2], B=[1,3], C=[0,3], D=[1,2], sets=[A,B,C,D];
 const mx=x+175,my=y+263, cw=96,ch=39;
 out+=left(x+30,y+257,'分发矩阵',P.muted,17);
 for(let j=0;j<4;j++)out+=text(mx+j*cw+42,y+257,'E'+j,j<2?blue:green,19);
 ['A','B','C','D'].forEach((tok,i)=>{
   out+=left(x+92,my+i*ch+27,tok,P.ink,20);
   for(let j=0;j<4;j++){
     const selected=sets[i].includes(j),remote=selected&&((i<2)!==(j<2));
     out+=chip(mx+j*cw,my+i*ch,84,33,selected?(remote?'远端':'本地'):'—',selected?(remote?'#f8d4b0':'#dbeee1'):'#fff',selected?(remote?orange:green):'#ddd5ce',selected?(remote?orange:green):P.muted,16);
   }
 });
 if(active)out+=rect(mx-4,my+Math.min(3,Math.floor(pct(f)*4))*ch-4,4*cw-5,ch+2,'none',orange,8,3);
 const tx0=x+24,tx1=x+308;
 out+=rect(tx0,y+430,270,54,'#fff',blue,9,2)+text(tx0+135,y+452,cross?'节点 A / Rank0':'GPU0 / Rank0',blue,17)+text(tx0+135,y+475,'E0(A,C) · E1(B,D)',P.ink,18);
 out+=rect(tx1,y+430,270,54,'#fff',green,9,2)+text(tx1+135,y+452,cross?'节点 B / Rank1':'GPU1 / Rank1',green,17)+text(tx1+135,y+475,'E2(A,D) · E3(B,C)',P.ink,18);
 if(active)out+=move(tx0+270,y+458,tx1,y+458,pct(f),orange);
 out+=text(x+301,y+510,'A 汇聚：0.7×E0(A) + 0.3×E2(A)',orange,20);
 out+=text(x+301,y+533,'教学路由权重；实际负载不一定均衡',P.muted,16);
 return out;
}

function centerPrefill(mode,step,f){
 const long=Number(mode)===1, n=long?16:8;
 let o=rect(24,579,1232,184,'#edf3f6',gray,16,2);
 o+=text(640,615,'四种 Prefill 方案：分别切哪些对象？',P.ink,31,'middle',730,true);
 const labels=['张量 · TP','请求/专家 · DEP','层深 · PP','上下文 · CP'];
 const pc=[purple,blue,green,orange], pt=[P.purpleTint,P.blueTint,P.greenTint,P.orangeTint];
 const dims=['H = 4','DP=2 / EP=2','L = 4','S = '+n];
 labels.forEach((l,i)=>{
   let x=48+i*308;
   o+=rect(x,637,270,71,step===i?pt[i]:'#fff',pc[i],10,step===i?4:2);
   o+=text(x+135,665,l,pc[i],23)+text(x+135,695,dims[i],P.ink,22);
   if(i<3)o+=text(x+289,680,'+',gray,27);
 });
 o+=text(640,742,'DEP 组合 Attention DP 与 EP；各类方案可组合，兼容性依模型/引擎',P.muted,20);
 return o;
}
function centerInference(mode,step,f){
 const cross=Number(mode)===1;
 let o=rect(24,579,1232,184,'#edf3f6',gray,16,2);
 o+=text(640,615,'同一逻辑两 Rank，切换物理部署位置',P.ink,31,'middle',730,true);
 if(cross){
   o+=rect(52,632,320,72,'#fff',blue,11,2)+text(212,659,'节点 A / GPU0',blue,23)+text(212,691,'NIC A',P.ink,19);
   o+=rect(908,632,320,72,'#fff',green,11,2)+text(1068,659,'节点 B / GPU0',green,23)+text(1068,691,'NIC B',P.ink,19);
   o+=arrow(374,668,906,668,colors[step]||gray,'7 6')+rect(487,641,306,50,'#fbfaf7',colors[step],8,2);
   o+=text(640,672,step===0?'请求网络路由':step===1?'跨机集合通信':step===2?'跨机激活交接':'跨机 Dispatch / Combine',colors[step],20);
   if(step>0)o+=move(382,668,480,668,pct(f),colors[step])+move(799,668,900,668,pct(f),colors[step]);
 }else{
   o+=rect(220,631,840,82,'#fff',gray,10,2)+text(640,651,'同一服务器：机内 GPU 互联',gray,16);
   o+=chip(246,658,224,42,'GPU0 / Rank0',P.blueTint,blue,blue,21)+chip(810,658,224,42,'GPU1 / Rank1',P.greenTint,green,green,21);
   o+=arrow(471,679,808,679,colors[step]||gray)+text(640,670,step===0?'独立请求':step===1?'AllReduce':step===2?'P2P 激活':'All-to-All 类路径',colors[step],18);
   if(step>0)o+=move(483,679,798,679,pct(f),colors[step]);
 }
 o+=text(640,742,cross?'跨机需要可达链路/正确进程组；具体 NIC/RDMA/hostNetwork 依部署':'机内互联≠hostNetwork；具体 NCCL/HCCL/P2P 由硬件与配置决定',P.muted,19);
 return o;
}
function prefillRender(stage,mode,f=0){
 const s=Math.max(0,Math.min(3,Number(stage)||0)), long=Number(mode)===1;
 const summaries=['TP：按张量特征分片；局部 Y 需要归约','DEP：Attention 请求按 DP；MoE 专家跨 Rank 分发汇聚','PP：按层分段；流水微批间存在气泡','CP：按 token 序列分片；仍保留全局上下文'];
 let o=header('Prefill 的四类并行','TP / DEP / PP / CP · 独立重绘，短/长序列教学算例');
 o+=tp(Xs[0],118,long,false,s===0,f,false)+dep(Xs[1],118,long,s===1,f);
 o+=centerPrefill(mode,s,f)+pp(Xs[0],781,long,false,s===2,f,false)+cp(Xs[1],781,long,s===3,f);
 o+=footer('当前观察',summaries[s]);
 return wrap('Prefill 四种并行：TP DEP PP CP',o);
}
function inferenceRender(stage,mode,f=0){
 const s=Math.max(0,Math.min(3,Number(stage)||0)), cross=Number(mode)===1;
 const summaries=['DP：请求分流；独立副本的 KV 无需跨 Rank 归约','TP：同层矩阵计算需归约部分结果','PP：不同层段传递激活；不移动整套权重','EP：按 Top-2 路由分发并汇聚不同专家结果'];
 let o=header('推理并行：DP / TP / PP / EP','独立教学重绘 · 机内 / 跨节点两 Rank 教学拓扑');
 o+=dp(Xs[0],118,false,cross,s===0,f,true)+tp(Xs[1],118,false,cross,s===1,f,true);
 o+=centerInference(mode,s,f)+pp(Xs[0],781,false,cross,s===2,f,true)+ep(Xs[1],781,cross,s===3,f);
 o+=footer('当前观察',summaries[s]);
 return wrap('推理并行：DP TP PP EP',o);
}
export const renderers={'prefill-parallel':prefillRender,'inference-parallel':inferenceRender};
export const sourceNotes={
 'prefill-parallel':{steps:['TP：张量分片','DEP：注意力 DP + EP','PP：分层流水','CP：上下文切分'],sources:[{label:'SGLang 官方：DP 与 DPA 部署指南',url:'https://github.com/sgl-project/sglang/blob/main/docs_new/docs/advanced_features/dp_dpa_smg_guide.mdx'},{label:'vLLM 官方：Expert Parallel Deployment',url:'https://docs.vllm.ai/en/latest/serving/expert_parallel_deployment/'},{label:'vLLM 官方：Parallelism and Scaling',url:'https://docs.vllm.ai/en/latest/serving/parallelism_scaling/'},{label:'vLLM 官方：Data Parallel Deployment',url:'https://docs.vllm.ai/en/latest/serving/data_parallel_deployment/'},{label:'vLLM 官方：Context Parallel Deployment',url:'https://docs.vllm.ai/en/latest/serving/context_parallel_deployment/'},{label:'NVIDIA Megatron Core：Context Parallel Overview',url:'https://docs.nvidia.com/megatron/parallelism-guide/context-parallel'}],note:'原帖静态封面为 TP/DEP/PP/CP；未取得原帖完整动画。本页依据 SGLang/vLLM 等官方文档独立重绘，不复现原标题的实测结论。DEP 此处指 attention DP 配合 MoE EP；示例固定 attention TP=1、DP=2、EP=2，每 rank 保留本地 KV，专家权重分片。短/长模式是 8/16 token 教学例；PP 微批个数另设，CP 用连续切分和因果块示意。'},
 'inference-parallel':{sources:[{label:'vLLM 官方：Parallelism and Scaling',url:'https://docs.vllm.ai/en/latest/serving/parallelism_scaling/'},{label:'vLLM 官方：Data Parallel Deployment',url:'https://docs.vllm.ai/en/latest/serving/data_parallel_deployment/'},{label:'vLLM 官方：Expert Parallel Deployment',url:'https://docs.vllm.ai/en/latest/serving/expert_parallel_deployment/'},{label:'vLLM-Ascend 官方：Pipeline Parallelism',url:'https://docs.vllm.ai/projects/ascend/en/latest/user_guide/feature_guide/pipeline_parallel.html'}],note:'依据官方文档独立制作的教学重绘，未取得原帖完整动画。行并行矩阵、微批和专家权重均为合成算例；两 Rank 仅示意互联路径，不能推广为真实模型配置或性能结果。'}
};
