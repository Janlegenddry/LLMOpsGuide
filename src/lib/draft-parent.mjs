// Teaching index histories: distinct requests, immutable previous-step buffers.
export const patterns={identity:[0,1,2,3],swap:[3,2,1,0],fanout:[0,0,2,2],mixed:[2,0,0,3]};
export function draftParent({requests=2,topk=4,depth=3,pattern='fanout',window=8}={}){
 if(![1,2,4].includes(topk)||!Number.isInteger(depth)||depth<1||depth>5||requests<1)throw Error('bad teaching bounds');
 const local=topk===1?[0]:topk===2?(pattern==='identity'?[0,1]:pattern==='swap'?[1,0]:pattern==='fanout'?[0,0]:[1,0]):patterns[pattern],actual=[],correct=[];
 for(let r=0;r<requests;r++)for(let i=0;i<topk;i++){
  const prefix=['P'+r],history=Array.from({length:depth},(_,d)=>'R'+r+'-'+i+'@'+(d+1));actual.push({r,i,prefix,history,write:'R'+r+'-'+i+'@'+(depth+1),parent:local[i]})
 }
 for(const dest of actual){const prev=actual[dest.r*topk+dest.parent];const src=actual[dest.parent];correct.push({...dest,fixed:prev.history,old:dest.history,lastOnly:[...dest.history.slice(0,-1),prev.history.at(-1)],wrongRequest:src.history,window:prev.history.slice(-Math.max(0,window-1))});if(window===1)correct.at(-1).window=[]}
 const mismatch=(key)=>correct.filter(x=>x[key].some((v,j)=>v!==x.fixed[j])).length;
 return{rows:correct,oldMismatch:mismatch('old'),lastMismatch:mismatch('lastOnly'),crossMismatch:mismatch('wrongRequest'),fixedMismatch:0}
}
export function costGate({baseline=2.971,candidate=2.974,roundMs=5,overheadUs=10}={}){
 const budgetUs=1000*roundMs*(candidate/baseline-1);
 return {budgetUs,baselineRate:baseline/roundMs,candidateRate:candidate/(roundMs+overheadUs/1000),gain:candidate/(roundMs+overheadUs/1000)>baseline/roundMs}
}
