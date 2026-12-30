export const pcpCases=['prefill','decode','dummy','noindex','replicated','nonlast','nospec','custom','aux','connector','scoring','fixed','eagle3'];
export const pcpSteps=[8192,16384,30000,65536];
export function pcpLifetime({scenario='prefill',tokens=30000,width=6144,bytes=2,ranks=16}={}){
 if(!pcpCases.includes(scenario)||!pcpSteps.includes(tokens)||![4096,6144,8192].includes(width)||![1,2,4].includes(bytes)||![2,4,8,16].includes(ranks))throw new TypeError('invalid teaching example');
 const tensorBytes=tokens*width*bytes,eligible=scenario==='prefill',base=[false,true,true],candidate=[false,true,!eligible];
 return {tensorBytes,totalBytes:tensorBytes*ranks,eligible,base,candidate,proposalBytesBase:tensorBytes,proposalBytesCandidate:eligible?0:tensorBytes,restoreCalls:1,peak:null};
}
