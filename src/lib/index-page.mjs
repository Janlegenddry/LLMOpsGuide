// Teaching address domain, not an Ascend kernel or actual model indices.
export function pageView({pageSize=128,prefixA=63,prefixB=127,chunk=3,step=1}={}){
 if(![64,128,256].includes(pageSize)||step<1||step>chunk)throw Error('invalid teaching input');
 const factor=pageSize/64;
 const requests=[{name:'A',prefix:prefixA,pages:[7,2,9,13]},{name:'B',prefix:prefixB,pages:[4,11,1,15]}];
 return requests.map(r=>{const visible=r.prefix+step,blocks=Math.ceil(visible/64),physical=r.pages.slice(0,Math.ceil(visible/pageSize)),logical=physical.flatMap(p=>Array.from({length:factor},(_,j)=>p*factor+j)),tiles=logical.map((id,i)=>({id,p:physical[Math.floor(i/factor)],part:i%factor,valid:Math.max(0,Math.min(64,visible-i*64))}));return {...r,visible,blocks,physical,logical,tiles,oldCount:physical.length,missing:Math.max(0,blocks-physical.length)}})
}
export function sinkGate({scores=[2,1,0],values=[3,6,9],sink=2}={}){
 const mx=Math.max(...scores),sum=scores.reduce((a,x)=>a+Math.exp(x-mx),0),lse=mx+Math.log(sum),out=scores.reduce((a,x,i)=>a+Math.exp(x-mx)*values[i],0)/sum;
 const scale=1/(1+Math.exp(sink-lse));const refMx=Math.max(mx,sink),den=scores.reduce((a,x)=>a+Math.exp(x-refMx),Math.exp(sink-refMx)),ref=scores.reduce((a,x,i)=>a+Math.exp(x-refMx)*values[i],0)/den;
 return{lse,out,scale,corrected:out*scale,ref}
}
