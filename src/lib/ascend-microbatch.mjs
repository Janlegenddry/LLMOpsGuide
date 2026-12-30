export function view({stride=8192,world=8,pattern='skew',eligible='a2',veto='none',fence=true,step=4}={}){
 const rows=Array.from({length:world},(_,i)=>pattern==='sparse'?(i<world/2?stride:0):pattern==='skew'?(i===world-1?1:stride):stride);
 const total=rows.reduce((a,b)=>a+b,0),known=pattern!=='unknown',gate=eligible==='a2'&&known&&stride>2048&&total*2>world*stride,agreed=gate&&veto==='none';
 const k=agreed?Math.max(2,Math.min(4,Math.ceil(stride/4096))):0,q=agreed?Math.ceil(stride/k):0;
 const queue=[];if(agreed){queue.push(['AG',0],['AG',1]);for(let i=0;i<k;i++){queue.push(['RS',i]);if(i+2<k)queue.push(['AG',i+2])}}
 return {stride,world,rows,total,known,gate,agreed,k,q,queue,pad:agreed?world*k*q-total:0,votes:gate?world:0,reason:!known?'unknown-layout':eligible!=='a2'?'excluded':stride<=2048?'short':!gate?'sparse':veto!=='none'?'veto':'agreed',fence,step};
}
