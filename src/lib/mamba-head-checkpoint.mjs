export const checkpointNodes=['A','B','C','Tail'];
export function pruneCheckpoint(cap=2,hint='A',locked=false,fork=false){
 if(![1,2,3,4].includes(cap)||!['none',...checkpointNodes].includes(hint))throw new Error('invalid setting');
 function run(protect){let excess=checkpointNodes.length-cap;const evicted=[];let spared=null;for(const n of checkpointNodes){if(excess<=0||n==='Tail')break;if(n==='A'&&(locked||fork))continue;if(protect&&n===hint){spared=n;excess--;continue}evicted.push(n);excess--;}return{evicted,retained:checkpointNodes.filter(n=>!evicted.includes(n)),spared,excess};}
 const orig=run(false),candidate=run(true);
 return {cap,hint,locked,fork,orig,candidate,hasExtra:candidate.retained.length>orig.retained.length};
}
