// Teaching state computed from the fixed HIP source branch; not an actual kernel.
export const ropePaths=['base','mrope','fallback'];
export const ropeGuards=['normal','head32','odd','glm','sections','cacheCPU','queryCPU','queryFP32'];
export const ropeLabels={normal:'正常形状',head32:'index head dim=32',odd:'rotary dim 为奇数',glm:'GLM interleave',sections:'MRoPE 2 sections',cacheCPU:'CPU cache（guard反例）',queryCPU:'CPU query（guard反例）',queryFP32:'FP32 query（guard反例）'};
export function ropeGrid({mode='base',env=false,dtype='bf16',same=true,path='base',gate='normal',stage=2,rows=8,splits=11}={}){
 if(!['base','candidate'].includes(mode)||!['bf16','fp16'].includes(dtype)||!ropePaths.includes(path)||!ropeGuards.includes(gate)||![0,1,2].includes(stage)||![8,16,32,128].includes(rows)||![1,2,11].includes(splits))throw new Error('invalid teaching input');
 const initial=mode==='candidate'||env?'fp32':dtype,final=mode==='candidate'?'fp32':dtype;
 const cache=stage===0?initial:final,device=stage===0&&!same?'cuda:0':'cuda:1';
 const eligible=cache==='fp32'&&gate==='normal';
 const why=gate!=='normal'?ropeLabels[gate]:cache!=='fp32'?'cache 非 FP32':'全部所选 gate 满足';
 return{initial,final,cache,device,eligible,why,verdict:stage<2?'not-judged':eligible?'fused':'eager',groupsOld:rows*2,groupsNew:rows*2*splits,oldCapacity:Math.min(256,rows*2),newCapacity:Math.min(256,rows*2*splits),canonicalGrid:rows===8&&splits===11};
}
