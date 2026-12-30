// Values are author-reported one-run measurements from SGLang open PR #63090.
export const h20Measurements={1:{none:[106.49,150.41,7.79],mtp:[240.89,165.66,2.69]},8:{none:[752.10,296.78,8.15],mtp:[795.49,172.72,7.63]},32:{none:[1418.57,1712.78,8.88],mtp:[1881.85,542.60,12.49]}};
export function h20Gate(cap,{throughput,ttft,tpot}){
 const r=h20Measurements[cap];if(!r)throw Error('only measured caps 1/8/32');
 if(![throughput,ttft,tpot].every(x=>Number.isFinite(x)&&x>=0))throw Error('invalid teaching threshold');
 const rows=Object.entries(r).map(([strategy,values])=>{const [out,first,per]=values,checks=[out>=throughput,first<=ttft,per<=tpot];return{strategy,values,checks,pass:checks.every(Boolean)}});
 const change=r.mtp.map((x,i)=>(x/r.none[i]-1)*100);
 return {cap,rows,change,qualifies:rows.filter(x=>x.pass).map(x=>x.strategy)};
}
