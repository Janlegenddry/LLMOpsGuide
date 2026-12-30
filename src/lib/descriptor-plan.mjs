export function view({pages=16,layout='same',pattern='contiguous',limit=16,array=true,fault='none',step=4}={}){
 const widths=layout==='same'?[2048,2048,2048,2048]:[2048,1024,2048,512],chunks=[];
 const invalid=fault==='invalid';let total=0,bytes=0,scans=0;
 for(let offset=0;offset<pages;offset+=limit){
  const n=Math.min(limit,pages-offset);let runs=[];for(let i=0;i<n;i++){const k=i+offset;if(i===0||pattern==='fragmented'&&k%3===0)runs.push(1);else runs[runs.length-1]++}
  const count=widths.length*runs.length;total+=count;bytes+=n*widths.reduce((a,b)=>a+b,0);scans+=new Set(widths).size;
  chunks.push({offset,n,runs,count,api:array&&count>=64?'array':'list'});
 }
 const err=fault==='submit',submitted=invalid||step<3?0:err?1:chunks.length;
 return {pages,widths,chunks,total,bytes,baselineScans:chunks.length*widths.length,scans,invalid,err,submitted,confirmed:!invalid&&!err&&step===4?bytes:0,alternateRetry:0,step};
}
