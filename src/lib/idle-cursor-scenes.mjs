import {newCursor,cursorStep,tailRecovery} from './cursor-probe.mjs';
export const idleScenarios=['tail','moving','restart','no-reply','grace-live','current'];
export function idleScene(scenario,step,replay,snapshot){
 if(!idleScenarios.includes(scenario)||!Number.isInteger(step)||step<0||step>3||![0,2,5].includes(replay)||typeof snapshot!=='boolean')throw new TypeError('invalid cursor scene');
 const head=(cursor,publisher='A')=>({cursor,publisher,hasSnapshot:snapshot});
 let last=10,state=newCursor(),finding='idle',cursor=10,publisher='A',wait=5,action='none',stale='未知';
 const first=scenario==='restart'?head(2,'B'):scenario==='current'?head(10):head(15);
 const second=scenario==='moving'||scenario==='grace-live'?head(17):scenario==='no-reply'?null:first;
 if(step>=1){const f=cursorStep(state,last,'A',first);state=f.state;finding=f.finding;cursor=first.cursor;publisher=first.publisher;wait=f.wait}
 if(step>=2&&['first-ahead'].includes(finding)){const f=cursorStep(state,last,'A',second);state=f.state;finding=f.finding;cursor=second?.cursor??cursor;publisher=second?.publisher??publisher;wait=f.wait}
 if(step===3){
  if(finding==='grace'){
   if(scenario==='grace-live'){state=newCursor();last=17;finding='live-reset';cursor=17;stale='仍需验证集合'}
   else {finding=cursorStep(state,last,'A',null).finding;wait=5}
  }else if(finding==='no-reply'){const f=cursorStep(state,last,'A',head(15));finding=f.finding;cursor=15;wait=f.wait}
  if(['tail-lost','stalled','restarted'].includes(finding)){
   const f=tailRecovery(finding,{last,cursor,replayCount:replay,snapshotAvailable:snapshot});last=f.last;action=f.action;stale=f.complete?'本模型 gap 已补齐':'不保证集合一致';
  }else if(finding==='current')stale='游标相同，仍需集合证据';
 }
 return {scenario,step,cursor,last,publisher,finding,wait,action,stale};
}
