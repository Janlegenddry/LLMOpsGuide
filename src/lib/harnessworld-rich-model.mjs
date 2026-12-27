import {P,text,left,rect,line,arrow,path,chip,move,panel,header,footer,wrap} from './harnessworld-rich-kit.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=v=>(v*100).toFixed(1)+'%';
const sum=a=>a.reduce((s,v)=>s+v,0);
const normalize=a=>{let z=sum(a);return a.map(v=>z?v/z:0)};
const words=['蓝色','红色','白色','绿色','黄色','黑色'];
const logits=[2.5,1.3,1.1,.8,.2,-.7];
const color=[P.blue,P.red,P.purple,P.green,P.gold,P.gray];
const tint=[P.blueTint,P.redTint,P.purpleTint,P.greenTint,P.goldTint,P.grayTint];
const logitLabel=x=>x.toFixed(1);
const sm=(l,T)=>normalize(l.map(x=>Math.exp((x-Math.max(...l))/T)));
export function samplingState(mode=0){
 const T=mode===1?.5:1,prob=sm(logits,T),k=normalize(prob.map((x,i)=>i<3?x:0));let c=0,n=0;
 while(c<.8&&n<k.length){c+=k[n];n++}
 const p=normalize(k.map((x,i)=>i<n?x:0));return {T,prob,k,n,c,p};
}
function sampling(step,mode=0,f=0){
 const s=clamp(step,0,4),q=samplingState(mode),compare=samplingState(1-mode),held=s===0?logits:s===1?q.prob:s===2?q.k:s===3?q.k.map((x,i)=>i<q.n?x:0):q.p;
 let a=header('温度、Top-K、Top-P 到底怎么改变生成？','相同模型输出 · 真实 Softmax 计算 · 仅为 6 个候选 token 的教学算例');
 // Model outputs a ranked vector before sampling.
 a+=panel(24,108,1232,241,P.gray,P.grayTint,s===0,'① 模型输出固定 logits','Prompt：「垫子是」 → LM Head 产生未归一化分数');
 for(let i=0;i<6;i++){const x=45+i*199;a+=chip(x,217,177,43,words[i],tint[i],color[i],color[i],25)+chip(x,269,177,46,logitLabel(logits[i]),'#fff',color[i],P.ink,28)}
 if(s===0)a+=move(42,326,1220,326,f,P.gray);
 // Two probability charts calculated from same logits, showing mode contrast in-place.
 a+=panel(24,369,600,420,P.blue,P.blueTint,s===1,'② Temperature · T = '+q.T,'先缩放 z/T，再做 Softmax');
 a+=panel(656,369,600,420,P.purple,P.purpleTint,s===1,'对照 · T = '+compare.T,'同一组 logits，温度较小会使分布变尖');
 for(const [base,st] of [[24,q],[656,compare]]){
  for(let i=0;i<6;i++){
   const y=475+i*43,x=base+113,w=385*st.prob[i];
   a+=left(base+20,y+26,words[i],P.ink,20);
   a+=rect(x,y,385,31,'#ffffff','#c8d3dd',5,1);
   a+=rect(x,y,Math.max(1,w*(s===1?Math.min(1,.12+f*1.6):1)),31,color[i],color[i],5,1);
   a+=text(base+548,y+24,pct(st.prob[i]),color[i],19);
  }
  a+=text(base+300,765,'Σ exp(z/T) 归一；概率合计 100%',P.muted,19);
 }
 // Sequential cutoff table, comparing the normalized K and P masses.
 a+=panel(24,809,1232,300,P.green,P.greenTint,s===2||s===3,'③ Top-K 保留前三 · Top-P 取最短累计前缀','本例先 Top-K=3 并归一，再 Top-P=0.8；具体实现顺序以引擎为准');
 const tableX=48,cols=[170,192,192,180,190,178],hdr=['Token','原概率','Top-K 后','累计概率','Top-P 保留','最终概率'];
 let xs=[tableX];for(let i=0;i<cols.length-1;i++)xs.push(xs[i]+cols[i]);
 for(let i=0;i<hdr.length;i++)a+=text(xs[i]+cols[i]/2,917,hdr[i],P.gray,19);
 let cumulative=0;
 for(let i=0;i<6;i++){
  let y=927+i*23; cumulative+=q.k[i];
  const inK=i<3,inP=i<q.n;
  a+=rect(tableX,y,1102,23,i%2?'#f8fbf8':'#fff','#d3e7d7',2,1);
  const vals=[words[i],pct(q.prob[i]),inK?pct(q.k[i]):'×',inK?pct(cumulative):'—',inP?'保留':'屏蔽',inP?pct(q.p[i]):'0.0%'];
  vals.forEach((v,j)=>{const col=j===0?color[i]:j===4?(inP?P.green:P.red):P.ink;a+=text(xs[j]+cols[j]/2,y+18,v,col,17,'middle',j===4?750:550);});
  if((s===2&&inK)||(s===3&&inP))a+=rect(48,y+2,4,19,s===2?P.blue:P.green,'none',2,0);
 }
 a+=text(1174,1068,'p=0.8',P.green,19);
 // Output and visible step-stage; keep a live strip with explicit math.
 a+=panel(24,1129,1232,186,P.orange,P.orangeTint,s===4,'④ 重新归一，再按概率抽样','保留的候选概率重新除以总质量；不是每次都选最大值');
 let x=49,w=1182;
 for(let i=0;i<q.p.length;i++){if(!q.p[i])continue;const span=w*q.p[i];a+=rect(x,1221,span,48,tint[i],color[i],2,2)+text(x+span/2,1252,words[i]+' '+pct(q.p[i]),color[i],22);x+=span}
 const draw=.72,chosen=q.p.findIndex((_,i)=>sum(q.p.slice(0,i+1))>=draw);
 if(s===4){const sx=49+w*draw*f;a+=move(49,1280,49+w*draw,1280,f,P.orange)+line(sx,1213,sx,1276,P.orange,3)}
 a+=text(640,1298,'示例随机数 u=0.72 → '+words[chosen]+'；仅演示一次抽样',P.orange,20);
 const desc=['原始 logits 可排序但不是概率','温度变化不改排序、改变概率集中度','Top-K 屏蔽尾部；剩余集合内归一','Top-P 取累计概率达到 0.8 的最短前缀','最终分布合计 100%，按概率取 token'][s];
 a+=footer('当前步骤 '+(s+1)+'/5',desc);
 return wrap('温度 Top-K Top-P：计算实际概率与候选截断',a);
}

const hidden=[[1,2],[2,1.75],[2.875,1.25],[3.5,.53125]];
const hfmt=x=>Number(x.toFixed(5)).toString();
function loopTransformer(step,mode=0,f=0){
 const s=clamp(step,0,4),r=mode===1?3:1,completed=Math.min(s,r),active=Math.min(Math.max(1,s),r);
 let a=header('循环 Transformer：同一权重，多次计算','示例 1 或 3 次循环 · 状态改变不代表权重复制；非原帖逐帧');
 a+=panel(24,108,1232,300,P.blue,P.blueTint,s<=3,'① 权重存储与逻辑执行不是一回事','只存一组 W，按循环次数重复调用；循环次数属于计算深度');
 a+=left(51,223,'物理权重',P.blue,24)+rect(210,195,239,112,'#e1ebff',P.blue,11,2);
 a+=text(329,226,'W（共享层）',P.blue,23)+text(329,267,'1 组物理权重',P.ink,26);
 a+=path('M449 250 H493 V182 H1110 V209',P.blue,3,'6 6');
 for(let i=0;i<3;i++){
  const x=521+i*231,live=i<r;
  a+=chip(x,246,207,64,'执行 '+(i+1),live?(completed>i?P.blueTint:'#fff'):'#eee',live?P.blue:'#c7c7c7',live?P.blue:P.muted,24);
  if(live)a+=path('M'+(x+103)+' 185 V245',P.blue,2,'5 5');
  if(i<2)a+=arrow(x+209,278,x+231,278,P.gray);
  if(s===i+1&&live)a+=move(x,233,x+207,233,f,P.orange);
 }
 a+=text(640,372,'物理权重：1　｜　配置执行：'+r+' 次　｜　已执行：'+completed+' 次',P.blue,29);
 // Hidden state vector + exact repeated arithmetic (toy linear map).
 a+=panel(24,428,1232,389,P.purple,P.purpleTint,s>=0&&s<=3,'② 每次调用接收前一轮的 Hidden State','为便于复算，用 2 维线性 toy F(h)=Wh；真实 Transformer 还含注意力、非线性等');
 a+=text(141,552,'W（不变）',P.purple,23);
 [[1,.5],[-.25,1]].forEach((row,j)=>row.forEach((v,i)=>a+=chip(58+i*80,573+j*65,75,61,String(v),'#fff',P.purple,P.ink,25)));
 a+=text(137,724,'固定矩阵',P.muted,20);
 const x0=272,cw=228;
 for(let i=0;i<4;i++){
  const x=x0+i*cw,valid=i<=r,done=i<=completed;
  a+=text(x+85,550,i===0?'输入 h⁰':'h'+['⁰','¹','²','³'][i],valid?P.purple:P.muted,26);
  a+=rect(x,566,172,146,done?'#fff':P.grayTint,valid?P.purple:'#ccc',9,2);
  hidden[i].forEach((v,j)=>a+=chip(x+15,579+j*58,142,53,done?hfmt(v):'—',done?tint[j]:'#eee',done?color[j]:'#ccc',done?P.ink:P.muted,25));
  if(i<3){a+=arrow(x+176,640,x+cw-4,640,i<r?P.purple:'#ccc');if(s===i+1&&i<r)a+=move(x+176,640,x+cw-4,640,f,P.orange)}
  a+=text(x+85,746,i===0?'Embedding 后':valid?'第 '+i+' 次新状态':'不执行',valid?P.purple:P.muted,19);
 }
 a+=text(640,788,'同一个 W × 不同的 h，结果不同；循环 3 次 ≠ 把一次计算结果简单复制 3 份',P.ink,21);
 // Separate hidden from KV; toy full cache banks, no unsupported real model claim.
 a+=panel(24,837,600,478,P.green,P.greenTint,s===4,'③ KV Cache 取决于具体设计','普通循环注意力：同权重不等于同 K、V');
 a+=left(45,945,'每次算 K/V 的输入状态不同',P.ink,21);
 for(let i=0;i<3;i++){
  const y=977+i*76,visible=i<r,committed=i<completed;
  a+=chip(49,y,123,49,'h'+['⁰','¹','²'][i],visible?P.purpleTint:'#eee',visible?P.purple:'#ccc',visible?P.purple:P.muted,23);
  a+=arrow(176,y+24,228,y+24,visible?P.green:'#ccc');
  a+=chip(233,y,143,49,committed?'K'+(i+1):'K —',committed?P.greenTint:'#fff',visible?P.green:'#ccc',visible?P.green:P.muted,23);
  a+=chip(388,y,143,49,committed?'V'+(i+1):'V —',committed?P.goldTint:'#fff',visible?P.gold:'#ccc',visible?P.gold:P.muted,23);
  if(s===i+1&&visible)a+=move(176,y+24,228,y+24,f,P.green);
 }
 a+=text(324,1245,'教学：按执行轮次分别缓存 '+completed+' 组',P.green,24);
 a+=text(324,1281,'共享/压缩必须由模型专门定义，不能默认复用',P.muted,18);
 a+=panel(656,837,600,478,P.orange,P.orangeTint,s===4,'④ 资源怎么变：只举 toy 例','固定 1 组权重，执行次数与 KV 槽位会变化');
 const rows=[['权重份数',1,1,P.blue],['执行深度',1,3,P.purple],['独立 KV 组',1,3,P.green]];
 rows.forEach(([label,b,c,col],i)=>{
  const yy=946+i*86;
  a+=left(678,yy+24,label,P.ink,22);
  for(let j=0;j<3;j++){
   const on=j<(r===3?c:b);
   a+=chip(852+j*116,yy,105,48,on?String(j+1):'—',on?'#fff':'#eee',on?col:'#ccc',on?col:P.muted,23);
  }
  a+=text(1024,yy+69,(r===3?c:b)+' 单位',col,19);
 });
 a+=text(955,1229,'最终输出取 h'+['⁰','¹','²','³'][r]+' → LM Head',P.orange,25);
 a+=text(955,1275,'FLOPs / TPOT / 缓存容量仍要实测',P.muted,20);
 const desc=['输入状态 h⁰ 准备就绪','第1次执行共享 W，形成 h¹','第二阶段：'+(r===1?'单次模式到此不再执行':'重复用 W，h¹→h²'),'第三阶段：'+(r===1?'单次模式到此不再执行':'重复用 W，h²→h³'),'选最终隐藏状态输出；KV 组织独立于参数复用'][s];
 a+=footer('当前步骤 '+(s+1)+'/5',desc);
 return wrap('循环 Transformer 权重共享、隐藏状态与 KV 分离',a);
}

const add=(x,y)=>Math.fround(Math.fround(x)+Math.fround(y));
export function batchArithmetic(mode=0){
 const a=1e8,b=-1e8,c=1;
 const leftPartial=add(a,b),rightPartial=add(b,c),leftSum=add(leftPartial,c),rightSum=add(a,rightPartial);
 const logit=x=>add(2,Math.fround(x*.0001)),fixed=Math.fround(2.00005);
 const v1=logit(leftSum),v2=logit(mode===1?leftSum:rightSum);
 return {leftPartial,rightPartial,leftSum,rightSum,v1,v2,fixed,output1:v1>fixed?'A':'B',output2:v2>fixed?'A':'B'};
}
function batchInvariance(step,mode=0,f=0){
 const s=clamp(step,0,4),fixed=mode===1,q=batchArithmetic(mode);
 let a=header('同一个 Prompt，为何输出可能不同？','贪心推理也受浮点归约顺序影响 · 本图是 FP32 反例，不是实际模型 benchmark');
 a+=panel(24,108,1232,304,P.blue,P.blueTint,s<=1,'① 两次请求的 Prompt 相同，但批次形状不同','服务端动态合批可能切换算子策略；以下只演示条件性的归约差异');
 const sample=(x,y,n)=>{let v='';for(let i=0;i<n;i++){let yy=y+i*48;v+=chip(x,yy,136,41,i===0?'Prompt x':'请求 '+i,i===0?P.blueTint:'#fff',i===0?P.blue:P.gray,i===0?P.blue:P.muted,22);for(let j=0;j<6;j++)v+=chip(x+143+j*62,yy,58,41,i===0?String(j+1):'·',i===0?'#e5edfa':'#eee',i===0?P.blue:'#ccc',i===0?P.blue:P.muted,19)}return v};
 a+=text(319,220,'批次 A：1 × 6',P.blue,25)+sample(61,243,1);
 a+=text(957,220,'批次 B：3 × 6',P.blue,25)+sample(698,243,3);
 a+=line(640,194,640,380,'#c6d7e7',2,'5 5');
 if(s===1)a+=move(221,297,509,297,f,P.blue)+move(840,388,1128,388,f,P.blue);
 a+=text(319,350,'同一目标序列 x',P.blue,23);
 // Concrete float32 sums. The two expressions are mathematically equal but rounded differently.
 a+=panel(24,432,600,465,P.purple,P.purpleTint,s===2,'② A · 归约顺序一','(a + b) + c');
 a+=panel(656,432,600,465,P.orange,P.orangeTint,s===2,'B · '+(fixed?'归约顺序一':'归约顺序二'),fixed?'(a + b) + c':'a + (b + c)');
 function tree(base,reverse){
  let z='',x1=base+123,x2=base+302,x3=base+481;
  ['1e8','−1e8','1'].forEach((v,i)=>{const xx=[x1,x2,x3][i];z+=chip(xx-74,547,148,54,v,'#fff',P.gray,P.ink,25)+text(xx,533,['a','b','c'][i],P.muted,19);});
  let nodeX=reverse?(x2+x3)/2:(x1+x2)/2,other=reverse?x1:x3;
  z+=path('M'+(reverse?x2:x1)+' 601 V630 H'+nodeX+' V656',P.gray,3)+path('M'+(reverse?x3:x2)+' 601 V630 H'+nodeX+' V656',P.gray,3);
  z+=chip(nodeX-107,655,214,57,reverse?'−1e8':'0',s>=2?P.goldTint:'#fff',P.gold,P.ink,26);
  z+=text(nodeX,738,reverse?'1 被舍入丢失':'正负大数先抵消',P.orange,19);
  z+=path('M'+nodeX+' 712 V762 H'+(base+300)+' V781',P.gray,3)+path('M'+other+' 601 V762 H'+(base+300)+' V781',P.gray,3);
  z+=chip(base+192,780,216,59,'sum = '+(reverse?'0':'1'),s>=2?P.greenTint:'#fff',P.green,P.green,26);
  if(s===2)z+=move(nodeX,601,nodeX,655,f,P.purple);
  z+=text(base+300,870,'每次加法均按 IEEE float32 舍入',P.muted,19);
  return z;
 }
 a+=tree(24,false)+tree(656,!fixed);
 // Near tie logits from illustrative downstream scaling; compare two outcomes precisely.
 a+=panel(24,917,1232,398,P.green,P.greenTint,s>=3,'③ 微小 logit 差异，足以翻转 argmax','示例映射：候选 A = 2 + sum×10⁻⁴；候选 B 固定 2.00005（均按 FP32）');
 const logitsPanel=(x,title,v,output)=>{
  let z=text(x+266,1031,title,P.ink,25),vals=[v,q.fixed];
  for(let i=0;i<2;i++){
   const yy=1047+i*67,on=(i===0?'A':'B')===output;
   z+=chip(x+12,yy,91,50,i===0?'A':'B',on?P.greenTint:'#fff',on?P.green:P.gray,on?P.green:P.ink,26);
   z+=rect(x+124,yy,300,50,'#fff','#c0cbbb',5,1.6);
   const wid=300*clamp((vals[i]-2)/.000105,0,1);
   z+=rect(x+124,yy,wid,50,i===0?'#8fadd9':'#b8d3b8',i===0?P.blue:P.green,4,1);
   z+=text(x+490,yy+33,vals[i].toFixed(5),on?P.green:P.ink,22);
  }
  z+=text(x+270,1223,'Temperature = 0 → '+output,s>=4?P.green:P.gray,29);
  if(s===4)z+=chip(x+87,1242,366,47,output==='A'?'输出 A':'输出 B',P.greenTint,P.green,P.green,25);
  return z;
 };
 a+=logitsPanel(50,'批次 A',q.v1,q.output1)+logitsPanel(660,'批次 B',q.v2,q.output2);
 a+=line(640,1010,640,1289,'#b8ceb9',2,'6 6');
 a+=text(640,1304,fixed?'固定同一归约顺序，此 toy 两批结果一致；完整系统仍需逐层验证':'改变归约策略，此 toy 输出不同；不是不同请求内容互相混入',P.muted,18);
 const desc=['同一序列 x 进入推理','合批形状不同，可能触发不同归约策略','FP32 非结合：理论同和，逐步舍入不同','微小差异落在 logit 决策边界附近','贪心选择 '+q.output1+' / '+q.output2+'；'+(fixed?'此例固定归约后相同':'此例结果翻转')][s];
 a+=footer('当前步骤 '+(s+1)+'/5',desc);
 return wrap('批次依赖归约与固定归约顺序具体 FP32 反例',a);
}

export const renderers={'sampling':sampling,'loop-transformer':loopTransformer,'batch-invariance':batchInvariance};
export const sourceNotes={
 sampling:{sources:[{label:'vLLM SamplingParams 官方文档',url:'https://docs.vllm.ai/en/stable/api/vllm/sampling_params/'}],note:'独立教学重绘，未核验原作者逐帧画面；6 个 logits、概率及示例随机数均为本站可复算 toy。Top-K 后重新归一再 Top-P 是本图定义的演示次序。'},
 'loop-transformer':{sources:[{label:'Looped Transformers KV 共享研究（arXiv v2）',url:'https://arxiv.org/abs/2611.39694v2'},{label:'GLM-5.4 官方循环配置',url:'https://huggingface.co/zai-org/GLM-5.4/blob/main/config.json'}],note:'独立教学重绘，未核验原作者逐帧画面；2维线性例仅演示参数共享与多次调用，真实 Transformer 的注意力和缓存组织由具体模型定义。未宣称 750B/3000B 能力等价。'},
 'batch-invariance':{sources:[{label:'Thinking Machines Lab：Defeating Nondeterminism in LLM Inference',url:'https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/'}],note:'独立教学重绘，未核验原作者逐帧画面；归约反例用 JS Math.fround 执行 FP32 舍入，logit 映射为自定义 toy；不是论文真实基准或完整确定性保证。'}
};
