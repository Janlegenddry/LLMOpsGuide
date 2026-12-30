const BF16=[4169738000,4131492240,4132100016,4181250912,2691722856];
const projector=918165440;
export function view({format='bf16',missing='none',license='pending'}={}){
 const files=format==='bf16'?BF16.map((bytes,i)=>({name:'BF16 shard '+(i+1),bytes,required:true})):
 [{name:format==='q4'?'Q4_K_M language':'Q8_0 language',bytes:format==='q4'?6595936736:9791963392,required:true},{name:'mmproj F16 vision',bytes:projector,required:true}];
 const absent=missing==='last'?files.length-1:missing==='first'?0:-1;
 const parts=files.map((f,i)=>({...f,present:i!==absent}));
 const size=parts.reduce((s,f)=>s+(f.present?f.bytes:0),0),expected=parts.reduce((s,f)=>s+f.bytes,0),complete=parts.every(f=>f.present);
 return {parts,size,expected,complete,license,ready:complete&&license==='verified',format,missing};
}
