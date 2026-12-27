// Faithful visual reconstruction of the user-supplied reference frame;
// subsequent motion is independently implemented, with explicit teaching assumptions.
const P={ink:'#211c22',muted:'#716b72',purple:'#8053a2',purpleTint:'#f8f2fb',blue:'#315eac',blueTint:'#f0f5ff',green:'#24804e',greenTint:'#eff8f2',orange:'#cf6c25',orangeTint:'#fff6ed',gold:'#d3a529',goldTint:'#fff8dc',gray:'#637285',grayTint:'#edf2f5',paper:'#faf9f6'};
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
const text=(x,y,t,c=P.ink,size=28,anchor='middle',weight=650,serif=false)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:${c};stroke:none!important;stroke-width:0!important;paint-order:normal;font-family:${serif?'Georgia, Songti SC, serif':'system-ui, sans-serif'}">${esc(t)}</text>`;
const left=(x,y,t,c=P.ink,size=24,weight=600)=>text(x,y,t,c,size,'start',weight);
const rect=(x,y,w,h,fill=P.paper,stroke='#bbc0c5',rx=9,sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const line=(x,y,x2,y2,c=P.gray,width=3,dash='')=>`<path d="M${x} ${y} L${x2} ${y2}" stroke="${c}" stroke-width="${width}" fill="none" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const arrow=(x,y,x2,y2,c=P.gray,dash='')=>line(x,y,x2,y2,c,3,dash)+`<path d="M ${x2} ${y2} l ${-12*Math.cos(Math.atan2(y2-y,x2-x)-.42)} ${-12*Math.sin(Math.atan2(y2-y,x2-x)-.42)} L ${x2-12*Math.cos(Math.atan2(y2-y,x2-x)+.42)} ${y2-12*Math.sin(Math.atan2(y2-y,x2-x)+.42)} Z" fill="${c}"/>`;
const chip=(x,y,w,h,label,fill,stroke,color=P.ink,sz=24)=>rect(x,y,w,h,fill,stroke,8,2.3)+(label?text(x+w/2,y+h/2+sz*.34,label,color,sz):'');
const empty=(x,y,w,h,c)=>rect(x,y,w,h,'#fdfcf8',c,7,1.8);
const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="12" fill="${c}" opacity=".18"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`;
const moving=(x,y,x2,y2,f,c)=>dot(x+(x2-x)*f,y+(y2-y)*f,c);
const panel=(x,y,w,h,c,tint,active,title,subtitle)=>rect(x,y,w,h,tint,c,18,active?4:2)+text(x+w/2,y+49,title,P.ink,35,'middle',720,true)+text(x+w/2,y+82,subtitle,P.ink,21);
const colors={A:'#8053a2',B:'#a582c5',C:'#734b93',D:'#aa8bc7',E:'#d59b36',F:'#d59b36',G:'#d59b36'};
const schedules={optimized:[['A','A','A','E','E','E','E','E'],['B','B','B','B','B','B','B','B'],['C','C','C','C','C','F','F','F'],['D','D','D','D','G','G','G','G']],baseline:[['A','A','A','','','','',''],['B','B','B','B','B','B','B','B'],['C','C','C','C','C','','',''],['D','D','D','D','','','','']]};
// Source-frame example: A3 B8 C5 D4; wait E,G,F. Continuous mode fills the newly free slot immediately; static waits for the longest request. Eight teaching steps, not measured latency.
export function fourOptimizationState(step,mode,f){
 const opt=mode===0;
 const phase=Math.max(0,Math.min(4,step));
 const batchingCol=phase>=1?phase===1?Math.min(7,1+Math.floor(f*7)):7:0;
 const draftCount=phase>=2?phase===2?Math.min(4,1+Math.floor(f*8)):4:0;
 const verified=phase>2||phase===2&&f>=.55;
 const out=phase>2||phase===2&&f>=.8;
 const prefixA=phase>=3?4:2;
 const reused=opt&&phase>=3;
 const bits=opt&&phase>=4?4:16;
 return {opt,phase,batchingCol,draftCount,verified,out,prefixA,reused,bits,schedule:opt?schedules.optimized:schedules.baseline,weights:bits===4?15:60,kvBudget:bits===4?75:30,overhead:10};
}
export function renderFourOptimization(step,mode=0,f=0){
 const z=fourOptimizationState(step,mode,f),{opt,phase,batchingCol,draftCount,verified,out,reused,bits,schedule,weights,kvBudget,overhead}=z;
 let a=text(640,53,'LLM 推理的 4 种优化方法',P.ink,47,'middle',750,true)+text(640,83,'同一模型服务的调度、生成、计算和显存 · 可编辑教学重绘',P.muted,21);
 // Top left: continuous batching, explicit requests and the freed slot being reused.
 a+=panel(24,108,600,426,P.purple,P.purpleTint,phase===1,'Continuous batching','连续批处理：一有空位，等待请求即可补入');
 const cell=55,gx=155,gy=215;
 for(let row=0;row<4;row++){a+=left(46,gy+34+row*57,'槽位 '+(row+1),P.ink,24);for(let col=0;col<8;col++){const v=schedule[row][col],shown=col<=batchingCol&&v; a+=shown?chip(gx+col*cell,gy+row*57,49,48,v,colors[v],colors[v],v==='E'||v==='F'||v==='G'?P.ink:'#fff',25):empty(gx+col*cell,gy+row*57,49,48,'#d5c0e4');}}
 a+=left(46,486,'等待中',P.ink,24);
 const arrived=['E','G','F'].filter(v=>!schedule.some(row=>row.slice(0,batchingCol+1).includes(v)));
 for(let i=0;i<3;i++){let v=arrived[i];a+=v?chip(154+i*55,452,47,47,v,'#ffde72','#a27017',P.ink,24):empty(154+i*55,452,47,47,'#e2cfaa');}
 a+=arrow(332,477,591,477,P.purple)+text(467,505,'时间 →（8 个教学步）',P.muted,18);
 a+=line(gx+batchingCol*cell+24,205,gx+batchingCol*cell+24,444,P.purple,1.8,'4 6');
 // Top right: draft, target verify (matching prefix, correction), output.
 a+=panel(656,108,600,426,P.blue,P.blueTint,phase===2,'Speculative decoding','草稿生成候选，目标模型并行验证');
 const tok=['在','那块','红色','垫子上'],truth=['在','那块','蓝色','垫子上'];
 a+=chip(680,215,142,53,'Draft','#dce9fb',P.blue,P.ink,24)+arrow(824,241,858,241,P.blue);
 a+=chip(680,302,142,53,'Target',P.blue,P.blue,'#fff',24)+arrow(824,329,858,329,P.blue);
 for(let i=0;i<4;i++){let x=864+i*90;a+=draftCount>i&&opt?chip(x,215,82,53,tok[i],'#dce9fb',P.blue,P.ink,24):empty(x,215,82,53,'#b7c7e1');let v=verified&&(opt||i===0);a+=v?chip(x,302,82,53,opt?i===2?'蓝色':i===3?'—':truth[i]:truth[i],i<2?'#e1f3e6':i===2?'#ffe5cf':'#f7f5f5',i<2?P.green:P.orange,P.ink,23):empty(x,302,82,53,'#b7c7e1');if(verified&&opt)a+=text(x+41,376,i<2?'接受':i===2?'纠正':'丢弃',i<2?P.green:P.orange,18);}
 a+=left(682,430,'有效输出',P.ink,23);
 for(let i=0;i<3;i++)a+=out&&(opt||i===0)?chip(864+i*90,399,82,52,truth[i],'#d9efdf',P.green,P.ink,23):empty(864+i*90,399,82,52,'#b7c7e1');
 a+=text(956,503,opt?(out?'接受 2 个草稿 token + 1 个纠正 token':'同一轮验证，不自动接受所有候选'):'只逐步生成；无草稿模型',P.blue,20);
 // Center: full model serving flow. Links connect each method to real stages.
 a+=line(250,534,250,578,P.purple,2.8,'6 8')+line(1046,534,1046,578,P.blue,2.8,'6 8');
 a+=rect(24,578,1232,264,P.grayTint,P.gray,18,2.5)+text(640,623,'模型服务链路',P.ink,35,'middle',740,true);
 a+=rect(49,641,342,96,'#fffdf6',P.gray,12,2)+text(220,671,'请求队列',P.ink,25);
 ['请求','怎么','这么','慢？'].forEach((v,i)=>a+=phase===0?chip(63+i*80,688,74,36,v,'#fff',P.gray,P.ink,19):empty(63+i*80,688,74,36,'#c4c9cc'));
 a+=arrow(394,692,430,692,P.gray)+rect(431,641,344,96,'#fffdf6',P.gray,12,2)+text(603,671,'Prefill',P.ink,27);
 ['请求','怎么','这么','慢？'].forEach((v,i)=>a+=chip(450+i*79,688,71,36,v,phase>=3&&reused&&i<3?'#cbe6d4':phase>=1?'#e8eefd':'#fff',phase>=3&&reused&&i<3?P.green:P.blue,P.ink,19));
 a+=arrow(777,692,815,692,P.gray)+rect(816,641,415,96,'#fffdf6',P.gray,12,2)+text(1024,671,'Decode',P.ink,27);
 const serverOutput=['请求','还在','排队','等处理'];for(let i=0;i<4;i++)a+=out&&i<(opt?4:1)?chip(830+i*97,688,88,36,serverOutput[i],'#dcebdd',P.green,P.ink,19):empty(830+i*97,688,88,36,'#c4c9cc');
 a+=arrow(603,738,603,758,P.gray)+arrow(1024,759,1024,738,P.gray);
 a+=rect(431,760,800,59,P.goldTint,P.gold,10,2)+left(451,797,'KV Cache',P.ink,25);
 for(let i=0;i<9;i++){let x=635+i*63;a+=phase>=1&&i<(reused?6:4)?chip(x,773,55,34,i<3?'P'+(i+1):'KV',i<3&&reused?'#d2e9d9':'#f7e2a1',i<3&&reused?P.green:P.gold,P.ink,14):empty(x,773,55,34,'#dec675');}
 if(phase===0)a+=moving(394,692,431,692,f,P.gray);if(phase===1)a+=moving(250,534,250,578,f,P.purple);if(phase===2)a+=moving(1046,534,1046,578,f,P.blue);if(phase===3)a+=moving(603,738,603,758,f,P.green);
 a+=line(528,842,528,885,P.green,2.8,'6 8')+line(1003,842,1003,885,P.orange,2.8,'6 8');
 // Bottom left: shared prefix data flow with exact named tokens.
 a+=panel(24,885,600,430,P.green,P.greenTint,phase===3,'Prefix caching','相同 token 前缀只需计算一次，后续请求复用');
 a+=left(48,1023,'请求 1',P.ink,24);const req1=['P1','P2','P3','A1'],req2=['P1','P2','P3','B1'];
 for(let i=0;i<4;i++)a+=chip(179+i*97,987,88,51,req1[i],i<3?'#b9dfc8':'#fdfcf7',i<3?P.green:'#adcbbb',P.ink,23);
 a+=arrow(223,1039,223,1053,P.green)+arrow(320,1039,320,1053,P.green)+arrow(417,1039,417,1053,P.green);
 a+=left(48,1088,'KV cache',P.ink,24);a+=rect(179,1055,382,71,'#fdfcf7',P.green,10,2.5);
 ['P1','P2','P3','A1'].forEach((v,i)=>a+=phase>=3?chip(188+i*92,1067,82,47,v,i<3?'#b9dfc8':'#e1ece4',P.green,P.ink,21):empty(188+i*92,1067,82,47,'#aaccb6'));
 a+=left(48,1182,'请求 2',P.ink,24);for(let i=0;i<4;i++)a+=chip(179+i*97,1146,88,51,req2[i],reused&&i<3?'#b9dfc8':'#fdfcf7',reused&&i<3?P.green:'#adcbbb',P.ink,23);
 if(reused){a+=arrow(223,1145,223,1129,P.green)+arrow(320,1145,320,1129,P.green)+arrow(417,1145,417,1129,P.green)+moving(223,1145,223,1129,f,P.green);}
 a+=text(324,1240,reused?'命中 P1/P2/P3，仅计算 B1':'尚未复用；若关闭缓存则重算整个前缀',P.green,20)+text(324,1283,reused?'本例：重复请求 Prefill 4 → 1 个 token':'教学前提：相同 token 序列与兼容缓存上下文',P.muted,18);
 // Bottom right: quantization of weight representation, freed physical budget for KV.
 a+=panel(656,885,600,430,P.orange,P.orangeTint,phase===4,'Quantization','压缩模型权重表示，为 KV 缓存腾出显存预算');
 a+=left(680,1003,'单个权重',P.ink,24);
 for(let i=0;i<16;i++){let x=823+i*25;a+=i<bits?rect(x,972,22,44,i<4?'#e68b45':'#f5c3a1',P.orange,4,1.8):empty(x,972,22,44,'#e2b999');}
 a+=text(1020,1053,bits+' 位',P.orange,28);
 a+=text(956,1090,'GPU 显存 · 教学预算 100 单位',P.ink,24);
 let x=686,barW=542,vals=[weights,kvBudget,overhead],cols=['#e9984e','#f6df8d','#c6cdd3'],labels=['权重','KV预算','其他'];
 for(let i=0;i<3;i++){let w=barW*vals[i]/100;a+=rect(x,1111,w,68,cols[i],'#806f64',5,1.8)+text(x+w/2,1140,labels[i],P.ink,i===2?15:22)+text(x+w/2,1165,vals[i]+'',P.ink,19);x+=w;}
 a+=text(956,1226,bits===4?'16 → 4 位，权重 60 → 15':'16 位权重占用 60；量化尚未生效',P.orange,21)+text(956,1260,bits===4?'KV 可用预算 30 → 75（理想化）':'KV 预算 30；另保留运行开销 10',P.muted,18)+text(956,1292,'未计 scale 与额外开销；精度可能下降',P.muted,17);
 const summaries=['请求输入：看模型服务全链路','批处理中：空出的槽位立刻接纳新请求','草稿验证：接受匹配前缀，纠正不匹配 token','前缀缓存：只重算新 suffix','权重量化：显存预算重新分配'];
 a+=rect(24,1337,1232,69,'#f0ece6','#ded8d0',12,1.5)+left(45,1364,'当前画面',P.muted,18,600)+text(640,1381,summaries[phase],P.ink,26);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1424" role="img" aria-label="四项优化原帖画面参照重绘：连续批处理、投机解码、前缀缓存、权重量化，共用模型服务链路"><rect width="1280" height="1424" fill="${P.paper}"/>${a}</svg>`;
}
