// Tiny, invented causal LM teaching fixture. The vector rows stand in for
// outputs of trained layers; the matrix stands in for learned lm_head weights.
export const vocab=['请','讲','解','好','推理','。'] as const;
export const hidden=[[1,0,-1,2],[0,2,1,-1],[2,-1,1,0]] as const;
export const weight=[[1,0,0,1],[0,1,1,0],[1,-1,0,1],[-1,0,1,0],[0,0,1,1],[1,1,1,0]] as const;
export const logits=hidden.map(h=>weight.map(w=>h.reduce((s,v,i)=>s+v*w[i],0)));
export const phases=['选隐藏行','ID 0 点积','ID 1 点积','ID 2 点积','ID 3 点积','ID 4 点积','ID 5 点积','温度 / Softmax','Top-k','Top-p','采样 ID / 解码'] as const;
export type Inputs={row:number;temperature:number;k:number;p:number;u:number};
export const defaults:Inputs={row:2,temperature:1,k:4,p:.8,u:.65};
export function simulateSampling({row,temperature,k,p,u}:Inputs){
 if(!Number.isInteger(row)||row<0||row>=hidden.length||!Number.isFinite(temperature)||temperature<0||temperature>4||!Number.isInteger(k)||k<1||k>vocab.length||!Number.isFinite(p)||p<=0||p>1||!Number.isFinite(u)||u<0||u>=1)throw Error('invalid teaching sampling input');
 const scores=logits[row],order=scores.map((_,id)=>id).sort((a,b)=>scores[b]-scores[a]||a-b),greedy=temperature===0,max=scores[order[0]];
 // Subtract maximum before scaling; avoids overflow for small positive temperature.
 const exp=scores.map((v,id)=>greedy?Number(id===order[0]):Math.exp((v-max)/temperature)),z=exp.reduce((a,b)=>a+b,0),prob=exp.map(v=>v/z);
 const topK=greedy?order.slice(0,1):order.slice(0,k),zK=topK.reduce((s,id)=>s+prob[id],0),kProb=prob.map((v,id)=>topK.includes(id)?v/zK:0);
 let cum=0;const topP:number[]=[];for(const id of topK){topP.push(id);cum+=kProb[id];if(cum>=p-1e-12)break;}
 const zP=topP.reduce((s,id)=>s+kProb[id],0),final=prob.map((_,id)=>topP.includes(id)?kProb[id]/zP:0);
 const cumulative=order.map((id,i)=>order.slice(0,i+1).reduce((s,j)=>s+final[j],0));
 const chosen=greedy?order[0]:order.find((id,i)=>final[id]>0&&u<cumulative[i])??topP.filter(id=>final[id]>0).at(-1)!;
 return {scores,order,greedy,exp,z,prob,topK,kProb,topP,final,cumulative,chosen,token:vocab[chosen],products:weight.map(w=>w.map((v,i)=>v*hidden[row][i]))};
}
// Presentation only below.
const fmt=(v:number)=>v.toFixed(4);
const pct=(v:number)=> (v*100).toFixed(2)+'%';
const cell=(v:number|string,kind='')=>`<span class="ls-cell ${kind}">${v}</span>`;
export function renderSampling(x:Inputs,frame:number){
 if(!Number.isInteger(frame)||frame<0||frame>=phases.length)throw Error('invalid phase');
 const s=simulateSampling(x),dot=frame>=1&&frame<=6?frame-1:-1,shown=frame>=7?6:frame,selected=frame===10?s.chosen:-1;
 const row=(values:readonly number[],active:boolean)=>values.map(v=>cell(v,active?'selected':'')).join('');
 const scoreBody=logits.map((l,i)=>`<div class="ls-matrix-row ${i===x.row?'current':''}"><b>t${i} · ${vocab[i]}</b>${l.map((v,j)=>cell(i===x.row&&j>=shown?'·':v,j===dot&&i===x.row?'highlight':'')).join('')}</div>`).join('');
 const weightRows=weight.map((w,id)=>`<div class="ls-matrix-row ${id===dot?'current':''}"><b>ID ${id} · ${vocab[id]}</b>${row(w,id===dot)}</div>`).join('');
 const tableRows=s.order.map((id,i)=>{
  const keepK=s.topK.includes(id),keepP=s.topP.includes(id),status=frame===10&&id===s.chosen?'chosen':frame>=9&&!keepP?'filtered':frame>=8&&!keepK?'filtered':'';
  const kp=frame>=8?(s.greedy?'不适用':keepK?pct(s.kProb[id]):'剔除'):'—';
  const pp=frame>=9?(s.greedy?'不适用':keepP?pct(s.final[id]):'剔除'):'—';
  const cp=frame>=9?(keepP?fmt(s.cumulative[i]):'—'):'—';
  return `<div data-token-row="${id}" class="ls-sample-row ${status}"><b>ID ${id} · ${vocab[id]}</b><span>${frame>=7?s.scores[id]:'—'}</span><span>${frame>=7?pct(s.prob[id]):'—'}${frame>=7&&!s.greedy?' <small>exp '+fmt(s.exp[id])+'</small>':''}</span><span>${kp}</span><span>${pp}</span><span>${cp}</span></div>`;
 }).join('');
 const segments=s.order.filter(id=>s.final[id]>0).map(id=>`<span data-segment="${id}" class="ls-segment ${id===selected?'chosen':''}" style="width:${s.final[id]*100}%" title="ID ${id}: ${pct(s.final[id])}">${id}</span>`).join('');
 const expl=frame===0?'隐藏状态已由模型层计算；默认选最后一个输入位置预测下一 token。':dot>=0?`逐元素乘加：${s.products[dot].map(v=>v<0?'('+v+')':String(v)).join(' + ')} = ${s.scores[dot]}，这是 ID ${dot} 的未归一化 logit。`:frame===7?(s.greedy?'T=0 直接 argmax；这里用 one-hot 表示决策，不做除零 softmax。':`先减最大 logit ${Math.max(...s.scores)}，再除 T=${x.temperature}；Σ exp=${fmt(s.z)}，归一化得概率。`):frame===8?(s.greedy?'贪婪：不使用 k。':`保留排名前 ${x.k} 个，重新归一化，候选 ID=${s.topK.join(' / ')}。`):frame===9?(s.greedy?'贪婪：不使用 p。':`在 Top-k 后概率上累计至 ≥${x.p}，包含跨过阈值的 token；累计 ${s.topP.map((_,i)=>fmt(s.topP.slice(0,i+1).reduce((v,id)=>v+s.kProb[id],0))).join(' → ')}，候选 ID=${s.topP.join(' / ')}，再次归一化。`):s.greedy?`argmax 选 ID ${s.chosen} → ${s.token}；u 不参与。`:`固定 u=${x.u.toFixed(3)} 落在 ID ${s.chosen} 的区间 [${fmt(s.cumulative[s.order.indexOf(s.chosen)]-s.final[s.chosen])}, ${fmt(s.cumulative[s.order.indexOf(s.chosen)])})（显示值已舍入）→ 字符片段「${s.token}」。`;
 return `<div class="ls-mechanism"><section class="ls-block ${frame===0?'active':''}"><header><b>Hidden states · [T,H] = [3,4]</b><small>每行一个输入位置，不是词表</small></header><div class="ls-matrix h4">${hidden.map((h,i)=>`<div class="ls-matrix-row ${i===x.row?'current':''}"><b>t${i} · ${vocab[i]}</b>${row(h,i===x.row)}</div>`).join('')}</div><div class="ls-selected"><span>选中 t${x.row}</span>${row(hidden[x.row],true)}</div></section>
 <section class="ls-block ${dot>=0?'active':''}"><header><b>LM head W · [V,H] = [6,4]</b><small>固定教学矩阵；每行对应一个 token ID</small></header><div class="ls-matrix h4">${weightRows}</div>${dot>=0?`<div class="ls-dot"><small>h × W[${dot}] 逐元素相乘</small><div>${s.products[dot].map(v=>cell(v,'highlight')).join('')}<b>= ${s.scores[dot]}</b></div></div>`:'<div class="ls-dot"><small>h @ Wᵀ；无 bias 的教学投影</small><div>4 次乘法 + 3 次加法 / 每个 ID</div></div>'}</section>
 <section class="ls-block ${frame===6?'active':''}"><header><b>Logits · [T,V] = [3,6]</b><small>全量投影示意；仅取选中行采样</small></header><div class="ls-matrix h6">${scoreBody}</div><div class="ls-selected"><span>选中行</span>${s.scores.map((v,i)=>cell(i<shown?v:'·',i===dot?'highlight':'selected')).join('')}</div></section></div>
 <p class="ls-explain" data-explanation>${expl}</p>
 <section class="ls-block ${frame>=7?'active':''}"><header><b>采样器 · [V] = [6]</b><small>按分数降序；同分 ID 小者优先（教学约定）</small></header>
 <div class="ls-sample" aria-label="候选分数与概率"><div class="ls-sample-row ls-column-head"><b>Token ID</b><span>Logit</span><span>${s.greedy?'决策':'Softmax'}</span><span>Top-k</span><span>Top-p 后</span><span>累计</span></div>${tableRows}</div>
 <div class="ls-cdf"><b>最终累计分布 · ${frame>=9?'Σp = '+fmt(s.final.reduce((a,b)=>a+b,0)):'待计算'}</b>${frame>=9?`<div class="ls-cdf-track">${segments}${!s.greedy?'<i class="ls-u" style="left:'+(x.u*100)+'%"></i>':''}</div><div class="ls-cdf-axis"><span>0</span><span>${s.greedy?'greedy · 无随机数':'u = '+x.u.toFixed(3)}</span><span>1</span></div>`:'<p>筛选后才得到归一化分布。</p>'}</div>
 <div class="ls-result" data-chosen="${selected}"><span>输出 token ID <b>${selected<0?'待采样':selected}</b></span><span>Detokenize <b>${selected<0?'待解码':s.token}</b></span><span>${selected<0?'序列未追加':x.row===2?'输入「请讲解」→「请讲解'+s.token+'」':'这是选中行教学反事实；不改真实序列'}</span></div></section>`;
}
