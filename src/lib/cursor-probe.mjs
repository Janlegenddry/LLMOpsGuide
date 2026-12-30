// Teaching model transcribed from pinned cursor_check.rs and subscriber.rs.
// It models logical outcomes only, not tokio or ZMQ runtime.
export const newCursor=()=>({ahead:null,moved:null});
export function cursorStep(state,last,publisher,reply){
 if(state.moved)return {state:newCursor(),finding:'stalled',head:state.moved,wait:5};
 if(!reply)return {state:{...state},finding:'no-reply',wait:5};
 const head=reply,earlier=state.ahead,cursor=head.cursor,s=newCursor();
 if((last!==null&&last>cursor)||(publisher!==null&&publisher!==head.publisher))return {state:s,finding:'restarted',head,wait:5};
 if(last===null)return {state:s,finding:'unknown',wait:5};
 if(last===cursor)return {state:s,finding:'current',head,wait:5};
 if(earlier===null)return {state:{ahead:cursor,moved:null},finding:'first-ahead',wait:5};
 if(earlier===cursor)return {state:s,finding:'tail-lost',head,wait:5};
 return {state:{ahead:null,moved:head},finding:'grace',wait:1};
}
export function tailRecovery(finding,{last,cursor,replayCount,snapshotAvailable}){
 if(finding==='tail-lost'){
  if(replayCount===cursor-last||!snapshotAvailable)return {last:cursor,action:'replay',complete:replayCount===cursor-last,stalePossible:replayCount!==cursor-last};
  return {last,action:'snapshot',complete:false,stalePossible:true};
 }
 if(finding==='stalled')return {last,action:snapshotAvailable?'reconnect+snapshot':'reconnect',complete:false,stalePossible:true};
 if(finding==='restarted')return {last:-1,action:snapshotAvailable?'reset+snapshot':'reset',complete:false,stalePossible:true};
 return {last,action:'none',complete:false,stalePossible:true};
}
