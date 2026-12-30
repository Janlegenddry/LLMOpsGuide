export const cases=['trainer-error','worker-error','success'];
export function rendezvousFrame(mode,scenario,released){
 if(!['upstream','candidate'].includes(mode)||!cases.includes(scenario)||typeof released!=='boolean')throw new TypeError('invalid scenario');
 const trainerError=scenario==='trainer-error',caught=trainerError&&(released||mode==='candidate'),workerDone=released;
 return {caught,workerDone,workerError:released&&scenario==='worker-error',callerReturned:released||caught,cleanupReachable:caught||(released&&scenario==='worker-error'),serviceVerified:false,status:released?(scenario==='success'?'both-returned':'error-reachable'):caught?'error-only':'waiting'};
}
