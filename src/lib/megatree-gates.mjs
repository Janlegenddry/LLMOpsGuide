// CPU teaching arithmetic, not an NPU reproduction or a combined PR.
export function mega({mode='parent',fixed=true,node=8,candidates=4,budget=8,stride=16}={}){
 if(!['parent','exhaust','stride'].includes(mode)||![node,candidates,budget,stride].every(Number.isInteger)||node<1||candidates<1||budget<1||stride<budget+1)throw new RangeError('bad demo');
 if(mode==='parent'){
  // Deliberately inject an invalid high pending score on a future/self lane.
  const pending=Array.from({length:node+2},(_,i)=>i===node?1:i<node?-i-1:-Infinity);
  const scores=fixed?pending.slice(0,node):pending,best=Math.max(...scores),parent=scores.indexOf(best);
  return {mode,valid:parent<node,parent,node,lanes:pending.map((score,i)=>({index:i,score:Number.isFinite(score)?score:null,active:i<node,selected:i===parent}))};
 }
 if(mode==='exhaust'){
  const real=Math.min(candidates,budget),tokens=Array.from({length:budget},(_,i)=>i<real?i:fixed?-1:i%candidates);
  return {mode,valid:fixed||budget<=candidates,real,tokens,tail:Math.max(0,budget-candidates),sentinels:tokens.filter(x=>x===-1).length};
 }
 const total=stride*2,arr=Array(total).fill(-7);
 for(let req=0;req<2;req++)for(let lane=0;lane<budget;lane++)arr[req*(fixed?stride:budget+1)+lane+1]=req;
 const cells=arr.map((value,i)=>({value,row:Math.floor(i/stride),col:i%stride,wrong:value!==-7&&(value!==Math.floor(i/stride)||i%stride<1||i%stride>budget)}));
 return {mode,valid:cells.every(c=>!c.wrong)&&cells.slice(stride+1,stride+1+budget).every(c=>c.value===1),cells,wrong:cells.filter(c=>c.wrong).length,missing:cells.slice(stride+1,stride+1+budget).filter(c=>c.value!==1).length};
}
