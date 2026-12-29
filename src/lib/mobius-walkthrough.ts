/** Fixed Flash core rules + source-derived scalar CPU examples. No tokenizer or GPU. */
export const POSITION_LIMIT=65536, TOTAL_LIMIT=524288, MOST_LISTED=64;
export type MobiusScene='header'|'attention'|'readout';
export const mobiusScenes:{id:MobiusScene;title:string;phases:string[]}[]=[
 {id:'header',title:'① 同正文，多问时 State header 如何变化？',phases:['输入正文与问题数','按64题阈值决定是否列问题','检查候选 State 最长长度','回退后重新校验最长 / 总长','Request.read 本对象状态账','共享状态与独立问题分支']},
 {id:'attention',title:'② 共享 KV，为什么仍要联合 softmax？',phases:['文字KV只存一份，两个问题各自读取','Q1 分别对正文和自己的 K/V 打分','两组各自 softmax 与 logsumexp','根据两组 LSE 决定合并权重','联合结果与错误平均对照','每个问题独立读出，不是免费读取']},
 {id:'readout',title:'③ Choice confidence 与 Noul 概率有何区别？',phases:['每题最后位置 hidden（不执行模型）','投影与裁掉未用候选','给定温度后概率向量','Choice 按均匀基线归一化','Noul 直接保留 P(yes)','确定性控制面另做准入']},
];
export type HeaderCase={id:string;label:string;count:number;bare:number;listed:number;block:number;};
export const headerCases:HeaderCase[]=[
 {id:'64',label:'64题 · 允许指令列表',count:64,bare:2000,listed:2128,block:32},
 {id:'65',label:'65题 · 不列问题，但仍全部问',count:65,bare:2000,listed:2128,block:32},
 {id:'fallback',label:'64题 · 有列表超最长，退回无列表通过',count:64,bare:65480,listed:65512,block:32},
 {id:'longest',label:'64题 · 无列表仍超最长 → 拒绝',count:64,bare:65510,listed:65540,block:32},
 {id:'aggregate',label:'520题 · 单题通过，总量超限 → 拒绝',count:520,bare:10000,listed:11000,block:1000},
];
export function headerState(c:HeaderCase){
 const initialListed=c.count<=MOST_LISTED,initialFront=initialListed?c.listed:c.bare,initialLongest=initialFront+c.block;
 const fallback=initialListed&&initialLongest>POSITION_LIMIT,finalListed=initialListed&&!fallback,front=finalListed?c.listed:c.bare;
 const longest=front+c.block,total=front+c.count*c.block,admitted=longest<=POSITION_LIMIT&&total<=TOTAL_LIMIT;
 return{initialListed,initialFront,initialLongest,fallback,finalListed,front,longest,total,admitted};
}
export function softmaxWeighted(scores:number[],values:number[]){
 const max=Math.max(...scores),exps=scores.map(x=>Math.exp(x-max)),sum=exps.reduce((a,b)=>a+b,0),probs=exps.map(x=>x/sum);
 return{scores,values,probs,output:probs.reduce((a,p,i)=>a+p*values[i],0),lse:max+Math.log(sum)};
}
export function attentionState(equalLse=false){
 const text=softmaxWeighted([1,2],[3,4]),own=softmaxWeighted(equalLse?[1,2]:[0,3],[9,10]);
 const share=1/(1+Math.exp(own.lse-text.lse)),merged=share*text.output+(1-share)*own.output;
 const joint=softmaxWeighted([...text.scores,...own.scores],[...text.values,...own.values]),mean=(text.output+own.output)/2;
 return{text,own,share,merged,joint,mean,error:Math.abs(mean-joint.output)};
}
export function decisionState(p:number){const top=p>=1-p?'A':'B',max=Math.max(p,1-p);return{p:[p,1-p],top,max,confidence:(max-.5)/.5,noul:1-p};}
const num=(v:number,d=4)=>Number.isFinite(v)?v.toFixed(d):'—';
const fmt=(v:number)=>v.toLocaleString('en-US');
function rowList(n:number){return n>3?'1. 指令Q1　2. 指令Q2　…　'+n+'. 指令Q'+n:'1. 指令Q1'}
function stateCard(label:string,listed:boolean,front:number,count:number){
 return '<div class="mb-state-card"><h4>'+label+'</h4><div class="mb-segment system"><b>system / user / 可选媒体</b><small>固定前置模板</small></div>'+
 (listed?'<div class="mb-segment listing"><b>问题指令列表（'+count+'条）</b><code>'+rowList(count)+'</code><small>listing(listed)，不是完整问题 Options</small></div>':'<div class="mb-segment omitted"><b>无前置问题列表</b><small>不等于丢弃独立问题块</small></div>')+
 '<div class="mb-segment body"><b>State:</b><code>同份示意正文 S</code></div><div class="mb-front-total">front / state.ids = '+fmt(front)+' 个假定 token</div></div>';
}
function headerBoard(c:HeaderCase,phase:number){
 const h=headerState(c),initial=phase>=1,checked=phase>=2,final=phase>=3,read=phase>=4&&h.admitted,branches=phase>=5&&h.admitted;
 const label=final?(h.admitted?'长度合同通过（尚非模型正确）':'拒绝 request_too_large / input_too_long'):checked?(h.fallback?'候选超最长 → 去掉列表重建 State':'候选列表策略不变'):initial?'已选择列/不列问题':'准备问题列表';
 const showFinal=final?stateCard('最终 State · 实际进入 check 的长度',h.finalListed,h.front,c.count):'<div class="mb-state-card waiting"><h4>最终 State</h4><p>等待候选长度检查 / 必要时重建</p></div>';
 const keys='<div class="mb-key"><b>Request.read · reads key</b><code>(tuple(front), id(past), id(pictures), adapter, adapt_from)</code><small>只标示该 Request 对象内读取；非 HTTP 跨请求 cache hit 结论。</small></div>';
 return '<div class="mb-header-board" data-list-initial="'+(initial?h.initialListed:'pending')+'" data-fallback="'+(checked?h.fallback:'pending')+'" data-list-final="'+(final?h.finalListed:'pending')+'" data-admitted="'+(final?h.admitted:'pending')+'" data-front="'+(final?h.front:'')+'" data-longest="'+(final?h.longest:'')+'" data-total="'+(final?h.total:'')+'">'+
 '<div class="mb-input"><div><b>正文 S</b><small>同样的用户文本（64/65两例）</small></div><div class="mb-questions"><b>'+c.count+' 道 core 问题</b><span>Q1</span><span>Q2</span><span>…</span><span>Q'+c.count+'</span></div></div>'+
 '<div class="mb-state-pair">'+(initial?stateCard('候选 State · 按题数选择列表',h.initialListed,h.initialFront,c.count):'<div class="mb-state-card waiting"><h4>候选 State</h4><p>题数 '+c.count+' 与 most_listed=64 决定列表</p></div>')+showFinal+'</div>'+
 '<div class="mb-checks"><div class="mb-formula"><small>候选：state.ids + max(lead + question)</small><code>'+(checked?fmt(h.initialFront)+' + '+fmt(c.block)+' = '+fmt(h.initialLongest):'待核对')+'</code><b>'+(checked?(h.fallback?'超 65,536，触发列表回退':h.initialLongest>POSITION_LIMIT?'已无列表，不能继续回退':'未触发回退'):'—')+'</b></div><div class="mb-formula"><small>最终：最长题 / 全部题预算</small><code>'+(final?fmt(h.front)+' + '+fmt(c.block)+' = '+fmt(h.longest)+' / '+fmt(POSITION_LIMIT):'待核对')+'</code><code>'+(final?fmt(h.front)+' + '+c.count+' × '+fmt(c.block)+' = '+fmt(h.total)+' / '+fmt(TOTAL_LIMIT):'待核对')+'</code></div></div>'+
 '<p class="mb-receipt '+(final?(h.admitted?'ok':'danger'):'')+'">'+label+'</p>'+
 (phase>=4?(read?keys:'<div class="mb-key danger"><b>不执行 Request.read</b><small>长度校验拒绝，不截断、也不声称缓存命中。</small></div>'):'')+
 (branches?'<div class="mb-fan"><div class="mb-shared"><b>共享文字状态</b><small>full K/V + 线性递归末状态（概念）</small></div><div class="mb-branches"><div><b>Q1</b><small>lead + Question + Options</small></div><div><b>Q2</b><small>独立问题块</small></div><div><b>Q'+c.count+'</b><small>其他题仍保留</small></div></div><small>仅画代表性分支，首组可与 front 同 run；不模拟真实内核调度、padding 或吞吐。</small></div>':'')+
 '<p class="mb-foot">这里的长度来自教学输入（假定每题 block 已包含 lead，候选与回退用同给定长度），不是 tokenizer 输出；实际重建需重新计算实际 State 与 lead。固定 Flash config question_list.most=64。候选无列表或列表回退后仍检查 65,536 / 524,288，不能把基础配置 max_position_embeddings=262144 当准入上限。</p></div>';
}
function scoreLane(title:string,r:ReturnType<typeof softmaxWeighted>,phase:number,ids:string[]){
 return '<section class="mb-score-lane"><h4>'+title+'</h4><div class="mb-token-grid">'+r.scores.map((s,i)=>'<div class="mb-token numeric"><b>'+ids[i]+'</b><small>V = '+r.values[i]+'</small><code>'+(phase>=1?'score '+s:'未打分')+'</code><span>'+(phase>=2?'p '+num(r.probs[i]):'—')+'</span></div>').join('')+'</div><div class="mb-result-pair"><div><small>局部归一输出</small><strong>'+(phase>=2?num(r.output):'—')+'</strong></div><div><small>logsumexp</small><strong>'+(phase>=2?num(r.lse):'—')+'</strong></div></div></section>';
}
function attentionBoard(equal:boolean,phase:number){
 const a=attentionState(equal),shown=phase>=4;
 return '<div class="mb-attention-board" data-equal-lse="'+equal+'" data-merged="'+(shown?num(a.merged,9):'')+'" data-joint="'+(shown?num(a.joint.output,9):'')+'" data-mean="'+(shown?num(a.mean,9):'')+'" data-share="'+(phase>=3?num(a.share,9):'')+'">'+
 '<div class="mb-kv-store"><header><b>本 attention 层的文字 K/V（同次共享）</b><small>以下仅2个合成位置的标量示意</small></header><div class="mb-token-grid"><div class="mb-token shared"><b>T1</b><span>K1 / V=3</span></div><div class="mb-token shared"><b>T2</b><span>K2 / V=4</span></div></div></div>'+
 '<div class="mb-read-arrows"><span>↓ Q1 独立读取 T1/T2</span><span>↓ Q2 独立读取 T1/T2</span></div><div class="mb-query-pair"><div><b>问题 Q1 · 本页数值例</b><small>独立读取上方文字 T1/T2</small><div class="mb-token-grid"><div class="mb-token own"><b>U1</b><span>自己的 V=9</span></div><div class="mb-token own"><b>U2</b><span>自己的 V=10</span></div></div><small>不读取 Q2 的 W1/W2。</small></div><div><b>问题 Q2 · 示意另一分支</b><small>同样独立读取文字 T1/T2</small><div class="mb-token-grid"><div class="mb-token other"><b>W1</b><span>自己的 K/V</span></div><div class="mb-token other"><b>W2</b><span>自己的 K/V</span></div></div><small>不读取 Q1 的 U1/U2；其分数不在本数值试算内。</small></div></div>'+
 '<div class="mb-numeric-pair">'+scoreLane('Q1 对共享正文（T1/T2）',a.text,phase,['T1','T2'])+scoreLane('Q1 对本问题（U1/U2）',a.own,phase,['U1','U2'])+'</div>'+
 '<div class="mb-merge"><b>共同 softmax 分母</b><code>'+(phase>=3?'share = sigmoid('+num(a.text.lse)+' − '+num(a.own.lse)+') ≈ '+num(a.share):'等待两路 logsumexp')+'</code>'+(phase>=3?'<div class="mb-share-track"><span style="width:'+a.share*100+'%">正文 '+num(a.share*100,2)+'%</span><span>自身 '+num((1-a.share)*100,2)+'%</span></div>':'<p class="mb-await">分母尚未合并，未计算比例。</p>')+'<small>这里按真实标量公式绘制比例；不是GPU占用或时间轴。</small></div>'+
 '<div class="mb-outcomes"><div class="mb-good"><b>正确：按 LSE 权重合并</b><code>'+(shown?num(a.share)+' × '+num(a.text.output)+' + '+num(1-a.share)+' × '+num(a.own.output)+' ≈ '+num(a.merged):'待计算')+'</code><small>四位置合并 softmax（直接复算）</small><strong>'+(shown?num(a.joint.output):'—')+'</strong></div><div class="'+(equal?'mb-control':'mb-bad')+'"><b>对照：直接平均两个局部输出</b><code>'+(shown?'('+num(a.text.output)+' + '+num(a.own.output)+') / 2 ≈ '+num(a.mean):'待计算')+'</code><small>与联合 softmax 的绝对误差</small><strong>'+(shown?num(a.error):'—')+'</strong></div></div>'+
 (shown?'<div class="mb-joint"><b>联合分母上的四个实际概率</b><div class="mb-joint-tokens">'+a.joint.probs.map((x,i)=>'<div><small>'+['T1','T2','U1','U2'][i]+'</small><b>'+num(x)+'</b></div>').join('')+'</div></div>':'')+
 '<p class="mb-foot">'+(equal?'额外等 LSE 教学正控：两路 LSE 相同，share=0.5，简单平均此时碰巧正确；不能推广到一般情形。':'本数值严格使用报告 CPU fixture：[1,2]/[3,4] 与 [0,3]/[9,10]，不同 LSE 时直接平均错误。')+'显示值四舍五入到4位小数，内部以完整双精度复算。独立问题各自对文字与自身计算，本文数值只示意该 attention 层的文字KV保存一份但仍被每题读取；这些标量不是真实向量、模型分数、测量延迟或硬件吞吐。</p></div>';
}
function readoutBoard(p:number,phase:number){
 const r=decisionState(p),prob=phase>=2,choice=phase>=3,noul=phase>=4;
 return '<div class="mb-readout-board" data-choice="'+(choice?r.top:'')+'" data-confidence="'+(choice?num(r.confidence,6):'')+'" data-noul="'+(noul?num(r.noul,6):'')+'">'+
 '<div class="mb-readout-flow"><div><b>每题末 token 的 hidden</b><small>不展示合成hidden值</small></div><span>→</span><div><b>FP32 readout</b><small>裁掉未用候选</small></div><span>→</span><div><b>按题型/选项数温度</b><small>归一化得到候选 p</small></div></div>'+
 '<div class="mb-decision-pair"><section><h4>Choice · 二选一分类</h4><div class="mb-token-grid"><div class="mb-token numeric"><b>A</b><small>概率</small><strong>'+(prob?num(r.p[0],2):'—')+'</strong></div><div class="mb-token numeric"><b>B</b><small>概率</small><strong>'+(prob?num(r.p[1],2):'—')+'</strong></div></div><div class="mb-formula"><small>max p = '+(prob?num(r.max,2):'—')+'；均匀基线 = 1/2</small><code>'+(choice?'('+num(r.max,2)+' − 0.50) / (1 − 0.50) = '+num(r.confidence,2):'等待概率')+'</code></div><div class="mb-decision-result"><div><small>选中</small><strong>'+(choice?r.top:'—')+'</strong></div><div><small>confidence</small><strong>'+(choice?num(r.confidence,2):'—')+'</strong></div></div></section>'+
 '<section><h4>Noul · Yes / No</h4><div class="mb-token-grid"><div class="mb-token numeric"><b>false</b><small>概率</small><strong>'+(prob?num(r.p[0],2):'—')+'</strong></div><div class="mb-token numeric"><b>true</b><small>概率</small><strong>'+(prob?num(r.p[1],2):'—')+'</strong></div></div><div class="mb-formula"><small>options 顺序 false, true</small><code>'+(noul?'noul = p[1] = '+num(r.noul,2):'等概率')+'</code></div><div class="mb-decision-result"><div><small>P(yes)</small><strong>'+(noul?num(r.noul,2):'—')+'</strong></div><div><small>正确率</small><strong>未知</strong></div></div></section></div>'+
 '<div class="mb-policy"><b>后续确定性控制面</b><div><span>租户权限</span><span>工具/模型准入</span><span>健康与容量</span><span>SLO / fallback</span></div><small>模型只输出语义信号；概率高不等于控制面已批准。</small></div>'+
 '<p class="mb-foot">'+(p===.9?'默认同报告实际提取 answer() 的两种独立输入 p=[.9,.1]：Choice confidence=.8，Noul P(yes)=.1。':'额外给定二元概率向量的教学计算，不是模型实测；双选概率相等时选前一项且 confidence=0。')+'概率在此直接给定，未运行 readout、真实温度、模型或校准测试；不能用 Noul 概率或 Choice confidence 当准确率。</p></div>';
}
export function renderMobius(scene:MobiusScene,caseId:string,phase:number){return scene==='header'?headerBoard(headerCases.find(c=>c.id===caseId)??headerCases[0],phase):scene==='attention'?attentionBoard(caseId==='equal',phase):readoutBoard(caseId==='tie'?.5:caseId==='reverse'?.1:.9,phase);}
