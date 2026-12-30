// Original teaching model with small safe abstract offsets; not hardware pointer code.
export const dmaLayouts=[
 {id:'contiguous',label:'双端连续 · 4 个块',src:[0,16,32,48],dst:[0,16,32,48],sizes:[16,16,16,16]},
 {id:'src-only',label:'源连续，目标有空洞',src:[0,16,32,48],dst:[0,48,64,80],sizes:[16,16,16,16]},
 {id:'dst-only',label:'目标连续，源有空洞',src:[0,48,64,80],dst:[0,16,32,48],sizes:[16,16,16,16]},
 {id:'padding',label:'物理 stride 32B，有效 16B',src:[0,32,64,96],dst:[0,32,64,96],sizes:[16,16,16,16]},
 {id:'mixed',label:'混合连续 run / 反向地址',src:[0,16,32,80,112,96],dst:[0,16,32,64,96,112],sizes:[16,16,16,16,16,16]},
 {id:'partial',label:'CPU chunk partial skip',src:[16,32,48,64,80],dst:[208,224,240,64,80],sizes:[16,16,16,16,16]}
];
export function dmaMerge(id,enabled=true){
 const c=dmaLayouts.find(x=>x.id===id);if(!c)throw Error('unknown layout');
 const original=c.sizes.map((size,i)=>({src:c.src[i],dst:c.dst[i],size,ids:[i+1]})),runs=[];
 for(const d of original){const last=runs.at(-1);if(enabled&&last&&last.src+last.size===d.src&&last.dst+last.size===d.dst){last.size+=d.size;last.ids.push(...d.ids)}else runs.push({...d,ids:[...d.ids]})}
 return{c,original,runs,total:original.reduce((a,x)=>a+x.size,0),coalesced:runs.reduce((a,x)=>a+x.size,0)};
}
