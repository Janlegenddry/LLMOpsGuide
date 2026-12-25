export type AnimationNode={id:string;label:string;detail:string;column?:number;row?:number;tone?:string;shortLabel?:string;subtitle?:string};
export type AnimationEdge={from:string;to:string;label:string;shortLabel?:string};
export type AnimationScene={label:string;description:string;edges:number[]};
// Explicit scene selections from the already published diagrams. None is a measured trace.
const curated: Record<string,{label:string;description:string;nodes:string[]}[]>={
 'q=4：一次拒绝与全部接受如何改变有效 KV（原稿 §4.2 + 教学反例，非实测）':[
 {label:'原稿算例：拒绝 d3，输出 3 / KV +3',description:'target 验证四行；d1、d2 接受，d3 被拒绝并补采样 x。有效历史包含 g、d1、d2；x 尚无 KV。',nodes:['n0','n1','n2','n3','n4']},
 {label:'对照反例：全部接受，输出 4 / KV +4',description:'相同 q=4；三个草稿皆通过，target 再采样 bonus y。有效历史包含 g、d1、d2、d3；y 尚无 KV。无 EOS 或长度提前停止。',nodes:['n0','n1','n5','n6','n4']}],
 '前缀资格判断与视觉任务分支':[
 {label:'图像前缀未覆盖：需要 Encoder',description:'先构造 token 与图像区间，再核对连续前缀资格；未覆盖的图像进入 Encoder，embedding 送到 Prefill。',nodes:['router','render','lookup','encoder','prefill']},
 {label:'完整前缀确实可复用：跳过 Encoder',description:'只有 P 实际复用连续 KV、覆盖完整图像区间时才走此路径；预测命中不等于实际命中。',nodes:['router','render','lookup','prefill']}],
 '未调度请求：接收完成不等于消费完成':[
 {label:'正常调度消费',description:'接收缓冲中的 embedding 登记引用后交由正常调度释放链路。',nodes:['receive','refs','schedule']},
 {label:'退出且无其他活引用',description:'未调度退出后核对所有权；只有未被其他活动请求使用并满足释放条件才退休槽。',nodes:['receive','refs','cancel','check','retire']},
 {label:'退出但共享项仍有人用',description:'解除本请求引用，不代表共享向量可以被释放。',nodes:['receive','refs','cancel','check','keep']},
 {label:'迟到消息',description:'旧 transfer ID 不可当作下一次请求的成功回执。',nodes:['late','check']}],
 '物理权重共享 vs. 两轮独立缓存责任':[
 {label:'逻辑前向：26 + 28 × 2 + 24',description:'中间 28 层执行两次，但两轮共享物理权重；106 次逻辑层执行不等于 106 份权重。',nodes:['pre','pass0','pass1','post']},
 {label:'共享中段权重',description:'同组物理参数分别参与两次执行，权重仍然是一份。',nodes:['weights','pass0','pass1']},
 {label:'长程 KV 供次轮读取',description:'首轮长程状态供第二轮读取，第二轮窗口状态另行管理。',nodes:['pass0','fullbank','pass1','swabank','alloc']},
 {label:'首轮 KV 的交接',description:'两个状态 bank 分开核对布局和传输，并非第二份完整长程缓存。',nodes:['pass0','fullbank','alloc']}],
 '从固定 Engram 表到跨阶段恢复：权重、请求状态、草稿分账':[
 {label:'Engram 查表与主干',description:'固定查找表是模型权重；请求状态另由主干计算并保留。',nodes:['tokens','engram','backbone','resume']},
 {label:'恢复后草稿与目标验证',description:'草稿依赖正确的目标状态，目标校验后只提交连续合法前缀；草拟数不等于提交数。',nodes:['backbone','resume','draft','verify','commit']},
 {label:'锚点与 mask 的候选验证',description:'从已知锚点生成候选，经目标模型验证再提交。',nodes:['anchor','draft','verify','commit']}],
 '只改路由 vs. 在准入环节限制负载':[
 {label:'冷回流过载的反馈回路',description:'热 KV 丢失，重算增加，幸存池排队，溢出又可能带来冷前缀；这是因果回路，不是计时 trace。',nodes:['miss','work','sat','spill','miss']},
 {label:'受控回流与准入',description:'从原始到达到入口准入，再派发给匹配且可承载的池，最终核对用户有效完成。',nodes:['arrival','gate','route','final']}],
};
export function buildAnimationScenes(title:string,nodes:AnimationNode[],edges:AnimationEdge[]):AnimationScene[]{
 const scenes:AnimationScene[]=[];const seen=new Set<string>();const covered=new Set<number>();
 function add(path:number[],label?:string,description?:string){if(!path.length)return;const k=path.join(',');if(seen.has(k))return;seen.add(k);path.forEach(e=>covered.add(e));const names=path.map(i=>nodes.find(n=>n.id===edges[i].from)?.label||edges[i].from);const end=nodes.find(n=>n.id===edges[path.at(-1)!].to)?.label||edges[path.at(-1)!].to;scenes.push({label:label||`${names[0]} → ${end}${path.length>1?`（${path.length} 段）`:''}`,description:description||'沿原图中的有向关系逐步讲解，未声明真实调度时序、耗时或全部分支同时成立。',edges:path});}
 for(const spec of curated[title]||[]){const p=spec.nodes.slice(1).map((to,i)=>edges.findIndex(e=>e.from===spec.nodes[i]&&e.to===to));if(p.every(i=>i>=0))add(p,spec.label,spec.description);}
 const outgoing=new Map<string,number[]>();for(let i=0;i<edges.length;i++){const e=edges[i];outgoing.set(e.from,[...(outgoing.get(e.from)||[]),i]);}
 const candidates:number[][]=[];
 function walk(at:string,path:number[],visited:Set<string>){if(candidates.length>=96)return;const options=outgoing.get(at)||[];if(!options.length){if(path.length)candidates.push(path);return;}for(const i of options){if(path.includes(i))continue;const e=edges[i],next=path.concat(i);if(visited.has(e.to)){candidates.push(next);continue;}walk(e.to,next,new Set([...visited,e.to]));}if(!options.some(i=>!path.includes(i))&&path.length)candidates.push(path);}
 const roots=nodes.filter(n=>!edges.some(e=>e.to===n.id));for(const n of [...roots,...nodes])walk(n.id,[],new Set([n.id]));candidates.sort((a,b)=>b.length-a.length||a[0]-b[0]);
 for(const p of candidates)if(p.some(i=>!covered.has(i)))add(p);
 for(let i=0;i<edges.length;i++)if(!covered.has(i))add([i]);
 return scenes;
}
export function semanticKind(label:string,tone?:string):'kv'|'compute'|'control'|'communication'|'token'|'danger'|'weights'|'neutral'{
 if(tone==='danger'||/故障|失败|错误|异常|退出|超时|取消|丢弃|拒绝/.test(label))return 'danger';
 if(/权重|参数|weight/i.test(label))return 'weights';
 if(tone==='kv'||/\bkv\b|缓存|槽位|cache|buffer|显存|内存|bank/i.test(label))return 'kv';
 if(tone==='communication'||/传输|通信|rdma|nic|network|连接|发送|接收|handoff/i.test(label))return 'communication';
 if(tone==='control'||/路由|准入|判定|控制|调度|校验|选择|router|scheduler|gate/i.test(label))return 'control';
 if(/token|序列|prompt|id\b|文本|输入|输出|请求/i.test(label))return 'token';
 if(tone==='compute'||/计算|prefill|decode|encoder|gpu|npu|rank|前向|专家|kernel/i.test(label))return 'compute';
 return 'neutral';
}
export function animationLayout(nodes:AnimationNode[],edges:AnimationEdge[]){
 const hasGrid=nodes.every(n=>Number.isInteger(n.column)&&Number.isInteger(n.row));const cols=hasGrid?Math.max(...nodes.map(n=>n.column!))+1:Math.min(5,nodes.length);const rows=hasGrid?Math.max(...nodes.map(n=>n.row!))+1:Math.ceil(nodes.length/cols);
 const W=1040,margin=40,gap=44,boxW=Math.min(245,(W-2*margin-(cols-1)*gap)/cols),boxH=88,pitchY=135;const gridWidth=cols*boxW+(cols-1)*gap;const offset=(W-gridWidth)/2;const height=rows*pitchY+28;
 const placed=nodes.map((n,i)=>({...n,x:offset+(hasGrid?n.column!:i%cols)*(boxW+gap),y:20+(hasGrid?n.row!:Math.floor(i/cols))*pitchY,w:boxW,h:boxH,kind:semanticKind(n.label,n.tone)}));const by=new Map(placed.map(n=>[n.id,n]));
 const routes=edges.map((e,i)=>{const a=by.get(e.from)!,b=by.get(e.to)!;const ax=a.x+a.w/2,bx=b.x+b.w/2,ay=a.y+a.h/2,byy=b.y+b.h/2;let points:number[][];if(a.y===b.y&&b.x>a.x&&b.x-a.x<a.w+gap+1)points=[[a.x+a.w,ay],[b.x,byy]];else if(a.x===b.x&&b.y>a.y&&b.y-a.y<=pitchY+1)points=[[ax,a.y+a.h],[bx,b.y]];else if(a.y===b.y){const lane=a.y+a.h+12+(i%3)*7;points=[[ax,a.y+a.h],[ax,lane],[bx,lane],[bx,b.y+b.h]];}else if(a.x===b.x){const lane=Math.min(W-8,a.x+a.w+12+(i%3)*8);points=[[a.x+a.w,ay],[lane,ay],[lane,byy],[b.x+b.w,byy]];}else if(b.x>a.x&&b.y===a.y+pitchY){const lane=a.y+a.h+15;points=[[ax,a.y+a.h],[ax,lane],[bx,lane],[bx,b.y]];}else if(b.x>a.x){const lane=a.x+a.w+gap/2;points=[[a.x+a.w,ay],[lane,ay],[lane,byy],[b.x,byy]];}else {const lane=Math.min(W-8,Math.max(a.x+a.w,b.x+b.w)+10+(i%3)*8);points=[[a.x+a.w,ay],[lane,ay],[lane,byy],[b.x+b.w,byy]];}const d=points.map((p,j)=>`${j?'L':'M'} ${p[0]} ${p[1]}`).join(' ');return {...e,i,d,kind:semanticKind(e.label),points};});return {width:W,height,nodes:placed,edges:routes};
}
export function wrapNodeLabel(label:string,max=13){const out:string[]=[];let current='',len=0;for(const ch of label){const size=/[\u0000-\u007f]/.test(ch)?.56:1;if(len+size>max&&current){out.push(current);current='';len=0;}current+=ch;len+=size;}if(current)out.push(current);return out;}
