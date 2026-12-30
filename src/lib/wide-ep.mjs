// Independent four-rank placement/flow arithmetic, not an implementation of LPLB.
export const fixtures={persistent:[180,140,40,40],reverse:[40,40,180,140],balanced:[100,100,100,100],burst:[260,60,40,40]};
export function wideEP({loads=fixtures.persistent,cap=60,costs=[4,4,4,4],solver=100,extra=4,headroom=10,reserve=4}={}){
 if(loads.length!==4||costs.length!==4||loads.some(x=>!Number.isInteger(x)||x<0)||!Number.isInteger(cap)||cap<0)throw Error('invalid teaching inputs');
 const mean=loads.reduce((a,b)=>a+b,0)/4;let best=null;
 for(let a=0;a<=Math.min(cap,loads[0]);a++)for(let b=0;b<=Math.min(cap,loads[1]);b++){
   const after=[loads[0]-a,loads[1]-b,loads[2]+a,loads[3]+b],max=Math.max(...after),movement=a+b;
   if(!best||max<best.max||(max===best.max&&movement<best.movement))best={after,max,movement,a,b};
 }
 const prevTime=Math.max(...loads.map((x,i)=>x*costs[i])),newTime=Math.max(...best.after.map((x,i)=>x*costs[i]))+solver;
 const memoryOk=headroom-extra>=reserve;return {...best,mean,beforeGamma:mean?Math.max(...loads)/mean:0,afterGamma:mean?best.max/mean:0,prevTime,newTime,remaining:headroom-extra,memoryOk,decision:!memoryOk?'memory':newTime>=prevTime?'no-gain':'candidate'};
}
