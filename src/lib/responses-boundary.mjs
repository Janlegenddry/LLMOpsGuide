import{cases}from'./responses-boundary-data.mjs';
export function view({version='candidate',flag=false,n=2,reason='length',text=true,step=3}={}){
 const a=cases.find(c=>c.flag===flag&&c.n===n&&c.reason===reason&&c.text===text);
 if(!a||!['base','candidate'].includes(version)||!Number.isInteger(step)||step<0)throw new RangeError('invalid response case');
 const r=a[version],at=Math.min(step,r.chunks), raw=[];
 if(text)raw.push('text');
 for(let i=0;i<n;i++)raw.push('T'+i+' start','T'+i+' args');
 raw.push('EOS');
 const items=r.items.map(([id,status,args])=>({id,status,args,doneAt:r.doneAt[id],visible:at>=2*Number(id.slice(1))+Number(text),closed:at>=r.doneAt[id]}));
 return {at,max:r.chunks,raw,items,visible:items.filter(x=>x.visible).length,done:items.filter(x=>x.closed).length,firstStatus:!items[0].visible?'not_started':items[0].closed?items[0].status:'in_progress',firstDone:r.doneAt.t0,nonstream:a[version+'Nonstream'],events:r.events};
}
