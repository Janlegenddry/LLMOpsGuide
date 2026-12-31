export function estimateDraftCycle({draftN,committed,baseMs,draftMs,verifyMs}){
 if(![2,4,8,15].includes(draftN)||!Number.isInteger(committed)||committed<1||committed>draftN+1||![baseMs,draftMs,verifyMs].every(v=>Number.isFinite(v)&&v>0))throw new Error('invalid teaching input');
 const cycleMs=draftMs+verifyMs,baseline=1000/baseMs,spec=1000*committed/cycleMs;return {cycleMs,baseline,spec,ratio:spec/baseline,breakEven:cycleMs/baseMs};
}
export function artifactBudget(f,quant,mode){
 if(!['text','vision','duplex'].includes(mode))throw new Error('invalid mode');
 const a=f.artifacts.find(x=>x.name===quant);if(!a)throw new Error('invalid format');
 return {allowed:mode!=='duplex',bytes:mode==='duplex'?null:f.target+(mode==='vision'?f.vision:0)+a.bytes,draft:a.bytes};
}
