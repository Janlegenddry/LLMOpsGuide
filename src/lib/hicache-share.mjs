// Original logical model: planned reads, not bytes or real engine state.
export function view({n=8,namespaces=1,eligible=true,fault='none',waiter='none',step=4}={}){
 if(![1,4,8].includes(n)||![1,2].includes(namespaces)||!['none','cancel','short'].includes(fault)||!['none','cancel','deadline'].includes(waiter)||!Number.isInteger(step)||step<0||step>4)throw Error('invalid teaching case');
 const requests=Array.from({length:n},(_,i)=>({i,ns:i%namespaces,group:eligible?i%namespaces:i,role:'query',live:true}));
 const groups=[...new Set(requests.map(r=>r.group))];let planned=0,retry=0,published=0;
 const firstWaiter=eligible?requests.find(r=>r.group===0&&r.i!==0):undefined;
 for(const group of groups){
 const members=requests.filter(r=>r.group===group);const owner=members[0];if(step>=1){planned++;owner.role='owner';for(const r of members.slice(1))r.role='waiter'}
 if(step>=2){
  if(firstWaiter&&firstWaiter.group===group&&waiter!=='none'){firstWaiter.live=false;firstWaiter.role=waiter==='cancel'?'cancelled':'deadline'}
  if(group===0&&fault!=='none'){owner.live=false;owner.role=fault==='cancel'?'cancelled':'short';if(step>=3){const next=members.find(r=>r.live);if(next){next.role='promoted';retry++;if(step>=4){published++;next.role='published';for(const r of members.filter(r=>r.live&&r!==next))r.role='admission'}}}}
  else if(step>=3){published++;owner.role='published';for(const r of members.filter(r=>r.live&&r!==owner))r.role='admission'}
 }
 }
 return{requests,planned,retry,published,plannedTokens:(planned+retry)*1024,baselineInitial:n*1024,eligible,step};
}
