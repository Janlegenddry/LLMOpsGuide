const stages=['load','view','deposit','release','restart'];
export const backendOptions=['cutedsl','trtllm','cutlass'];
export function view({backend='cutedsl',refresh=false,warmSupport=false,step=4}={}){
 if(!backendOptions.includes(backend)||!Number.isInteger(step)||step<0||step>4)throw Error('invalid case');
 const isCute=backend==='cutedsl', migrated=step>=2,hasView=step>=1,independentView=isCute&&hasView,oldAlias=independentView&&(!refresh||step<3);
 const param=migrated?'B':'A',kernel=!hasView?'—':oldAlias?'A':param;
 const oldResident=!migrated||oldAlias,newResident=migrated,canWarm=!isCute||warmSupport;
 return {stage:stages[step],param,kernel,oldResident,newResident,duplicate:migrated&&oldAlias,warm:step<4?'pending':canWarm?'supported':'reject',warmSupport:canWarm};
}
