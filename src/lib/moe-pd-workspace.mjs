const H=5120,K=6;
export function workspace({role='prefill',staging=4096,sizes=[850,2424,6554,372],switchRole=false,topology='ep4',cached=false,weightGood=true}={}){
 if(!['prefill','decode','mixed'].includes(role)||!Number.isInteger(staging)||staging<0||sizes.length!==4||sizes.some(x=>!Number.isInteger(x)||x<0))throw new RangeError('invalid layout');
 const eligible=role!=='mixed'&&!switchRole&&topology==='ep4'&&!cached&&weightGood;
 const prefill=role==='prefill',cap=prefill?Math.max(2048,Math.min(staging||8192,8192)):2048,total=prefill?8192:2048;
 const bytes=total*H+total*4+2*cap*K*H+4*(total+64+(prefill?2*total+64:0));
 const fits=Math.max(...sizes)<=cap&&sizes.reduce((a,b)=>a+b,0)<=total;
 let rows=cap,parts=[];
 if(!fits){let lo=1,hi=cap;while(lo<hi){let mid=Math.floor((lo+hi+1)/2);if(sizes.reduce((a,s)=>a+Math.min(mid,s),0)<=total)lo=mid;else hi=mid-1}rows=lo;}
 if(fits)parts=[sizes];else for(let j=0;j<Math.max(...sizes);j+=rows)parts.push(sizes.map(s=>Math.max(0,Math.min(rows,s-j))));
 return {eligible,cap,total,bytes,MiB:bytes/2**20,rows,parts,actualParts:eligible?parts.length:0};
}
