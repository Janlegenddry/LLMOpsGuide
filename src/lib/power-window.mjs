// Original synthetic educational model, not paper data and not a device control.
const dt=.5;
export function wave({offset=5,window=30,cap=280,irregular=false,start=0}={}){
 if(![0,2,5,8].includes(offset)||![15,24,30,34].includes(window)||![240,280,300,340].includes(cap)||![0,1,3].includes(start))throw Error('invalid setting');
 const n=120;
 const samples=Array.from({length:n},(_,i)=>{
  const a=i%10<5?250:50;
  const b=(i+offset)%10<5?250:50;
  // Synthetic arrival burst on replica B and deferred work near end.
  const burst=irregular&&i>=18&&i<23?60:0;
  return {i,t:i*dt,a,b:b+burst,combined:a+b+burst};
 });
 const vals=samples.map(x=>x.combined).sort((a,b)=>a-b);
 const windows=[];for(let k=start;k+window<=n;k+=window){const a=samples.slice(k,k+window);const joules=a.reduce((s,x)=>s+x.combined*dt,0),mean=joules/(window*dt);windows.push({start:k*dt,end:(k+window)*dt,mean,joules,excess:Math.max(0,joules-cap*window*dt)})}
 return {samples,windows,p95:vals[Math.ceil(.95*vals.length)-1],j:windows.reduce((s,w)=>s+w.excess,0),breaches:windows.filter(w=>w.excess>0).length,observedDuration:windows.length*window*dt};
}
export const authorRebound={immediate:{15:242.0,30:283.2},staged:{15:241.9,30:276.1}};
export function recovery(policy,horizon,budget){if(!authorRebound[policy]||![15,30].includes(horizon)||!Number.isFinite(budget)||budget<0)throw Error('invalid input');const rebound=authorRebound[policy][horizon];return{rebound,passes:rebound<=budget,budget,horizon}}
