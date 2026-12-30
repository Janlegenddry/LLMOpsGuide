const prefix=Array.from({length:9},(_,i)=>i+1),tailA=[71,72,73],tailB=[91,92,93];
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function view({path='local',policy='old',prefixCaching=true,step=4}={}){
 const external=path==='external',pure=path==='pure',isNew=policy==='new',wrongExternal=external&&policy==='wrong',zero= !external&&!pure&&isNew;
 const stale=[prefix.map(()=>44).concat(tailA),prefix.map(()=>55).concat(tailB)],p=external?[prefix.concat([31,32,33]),prefix.concat([31,32,33])]:stale.map((a,i)=>prefix.concat(zero?[0,0,0]:a.slice(9)));
 const d=p.map(a=>wrongExternal?a.map(()=>0):[...a]);const checks=d.map(a=>equal(a,p[0]));
 return{external,pure,zero,policy,path,prefixCaching,record:external?0:isNew?3+(prefixCaching?1:0):0,stale,p,d,checks,sourceEqual:equal(p[0],p[1]),transportEqual:d.every((a,i)=>equal(a,p[i])),step,wrongExternal};
}
