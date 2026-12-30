// Teaching model of fixed profile_num_available_blocks. Units are arbitrary B-like
// quantities, not measured HBM; all ranks share same synthetic block/state sizes.
export function rankBudget(ranks,util,state,block){
 if(!Array.isArray(ranks)||!ranks.length||!(util>0&&util<=1)||!Number.isFinite(state)||state<0||!Number.isFinite(block)||block<=0)throw new TypeError('invalid budget');
 const rows=ranks.map(r=>{if(![r.total,r.peak,r.postAllocated,r.free].every(Number.isFinite)||r.total<=0||r.free<0||r.free>r.total||r.peak<0||r.postAllocated<0)throw new TypeError('invalid rank');const nonTorch=r.total-r.free-r.postAllocated,budget=r.total*util-r.peak-Math.max(nonTorch,0)-2*state,candidate=Math.max(Math.floor(budget/block),0);return {...r,nonTorch,budget,candidate}});
 const sum=rows.reduce((n,r)=>n+r.candidate,0),result=Math.floor(Math.floor(sum/rows.length)/2)*2,min=Math.min(...rows.map(r=>r.candidate));
 return {rows,sum,result,min,risk:result>min,shortfall:rows.map(r=>Math.max(0,result-r.candidate)),stateBytes:state*2}
}
export const presets={
 uneven:[{total:10000,peak:6000,postAllocated:5000,free:4500},{total:10000,peak:5000,postAllocated:5000,free:5000},{total:10000,peak:3000,postAllocated:3000,free:7300}],
 equal:Array.from({length:4},()=>({total:10000,peak:4500,postAllocated:3000,free:4800})),
 zero:[{total:10000,peak:12000,postAllocated:5000,free:5000},{total:10000,peak:3000,postAllocated:2000,free:8000}]
};
export function stateSlots(maxSeqs,ratio){if(!Number.isInteger(maxSeqs)||maxSeqs<0||!Number.isFinite(ratio)||ratio<0)throw new TypeError('invalid slots');return Math.trunc(maxSeqs*ratio)+1}
