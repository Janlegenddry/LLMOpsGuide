export const buckets=[7,8,30,32,60,64,128],steps=[0,1,3,5,7];
export const routePolicy=raw=>raw<8?[1,3,5,7]:raw<32?[0,1,3]:raw<64?[0,1]:[0];
export function graphReach(mode='auto',align=1,runner='additional',raw=63,step=1){
 if(!['auto','explicit'].includes(mode)||![1,4].includes(align)||!['additional','initial'].includes(runner)||!Number.isInteger(raw)||raw<1||raw>128||!steps.includes(step))throw new RangeError('bad teaching state');
 const pad=r=>buckets.find(b=>b>=r)??r,policy=r=>routePolicy(mode==='explicit'?pad(r):r);
 const reachable=Object.fromEntries(steps.map(s=>[s,buckets.filter((b,i)=>{const prev=buckets[i-1]??0;return Array.from({length:b-prev},(_,n)=>prev+n+1).some(r=>policy(r).includes(s))})]));
 const selected=reachable[step],cut=runner==='additional'&&align===1;
 return{mode,align,runner,raw,step,padded:pad(raw),routed:mode==='explicit'?pad(raw):raw,candidates:policy(raw),reachable,selected,capture:cut?selected:buckets,cut,rawReachable:policy(raw).includes(step)};
}
