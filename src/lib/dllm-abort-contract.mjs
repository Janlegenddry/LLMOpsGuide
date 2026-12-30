export const abortCases=['timeout','exact','prefix','all','none','direct'];
export const kvCases=['partial','masks','late','committed','retract','pause','timeout'];
export function dllmAbort(mode,scenario,stream){
 if(!['base','candidate'].includes(mode)||!abortCases.includes(scenario)||typeof stream!=='boolean')throw new TypeError('invalid example');
 const released=['timeout','exact','direct'].includes(scenario)?['x']:scenario==='prefix'?['x','x2']:scenario==='all'?['x','x2','y']:[];
 const reason=scenario==='timeout'&&mode==='candidate'?'503':released.length?'generic':'none';
 return {released,reason,handler:reason==='503'?(stream?'error-output':'http503'):reason==='generic'?'generic-abort':'none',wireStatus:reason==='503'&&!stream?503:null,releaseVerified:false};
}
export function dllmKV(scenario){
 if(!kvCases.includes(scenario))throw new TypeError('invalid example');
 return {committed:scenario==='retract'?null:scenario==='committed',retained:false,rebuild:scenario==='retract'||scenario==='pause',lateIgnored:scenario==='late',finish:scenario!=='retract'&&scenario!=='pause',survivor:scenario==='late'||scenario==='retract'||scenario==='pause'};
}
