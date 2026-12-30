export const retiredOps=['register','bind','grouped','deployment','view'];
export function retiredContext({mode='base',op='register',stage=2}={}){
 if(!['base','candidate'].includes(mode)||!retiredOps.includes(op)||![0,1,2].includes(stage))throw TypeError('invalid example');
 const detached=stage>=1,retry=stage===2&&mode==='candidate'&&['register','bind'].includes(op),guard=stage===2&&mode==='candidate'&&!retry;
 const result=stage<2?'pending':mode==='base'?({register:'lost-registration',bind:'lost-binding',grouped:'detached-write',deployment:'stale-deployment',view:'stale-view'}[op]):retry?'retry-live-map':op==='grouped'?'reject-unregistered':op==='deployment'?'not-registered':'skip-retired';
 return {detached,stateRetired:detached,refHeld:!retry,newState:retry,writeDetached:stage===2&&mode==='base'&&['register','grouped'].includes(op),map:retry?'S1':detached?'none':'S0',result,guard,retry,actualService:false};
}
