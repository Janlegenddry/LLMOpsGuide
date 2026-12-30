export const drainCases=[{id:'normal',label:'正常完成 · 无超时'},{id:'late',label:'超时 · active A + queued A，同peer B'},{id:'stalled',label:'超时 · executor卡住，回调未终态'},{id:'epoch',label:'超时 · 迟到取消到达时lane已换代'}];
export function drainFrame(id,phase){
 if(!drainCases.some(c=>c.id===id))throw new Error('unknown case');
 const step=Math.max(0,Math.min(3,Math.floor(phase))),normal=id==='normal',stalled=id==='stalled',epoch=id==='epoch';
 if(normal){const completed=step>=2;return{step,cancel:false,oldReturned:completed,newReturned:completed,oldSafe:completed,newSafe:completed,oldRisk:false,newRisk:false,aDone:completed?2:step===1?1:0,bDone:step>=2,epoch:'e7 / e7',lane:'正常完成，不执行取消',old:'正常完成后归还',candidate:'正常完成后归还'};}
 const oldReturned=step>=1,terminal=step>=2&&!stalled;
 const aDone=step===0?0:terminal?2:1;
 return{step,cancel:step>=1&&!terminal,oldReturned,newReturned:terminal,oldSafe:terminal,newSafe:terminal,oldRisk:oldReturned&&!terminal||(!epoch&&!stalled&&step>=2),newRisk:false,aDone,bDone:terminal,epoch:epoch&&step>=2?'e7 → e8':'e7 / e7',lane:epoch&&step>=2?'旧 epoch=7 的取消被拒绝，B/e8保留':stalled&&step>=1?'executor未返回终态；不能复用buffer':step===1?'移除目标queued A，发active cancel':step>=2?'A终态；B独立完成':'A active，A queued，B同peer',
 old:oldReturned?'TRANSFER_FAIL已返回；旧buffer可能尚有receive':'等待Store结果',
 candidate:terminal?'A所有slice终态，才归还buffer':step>=1?'封入口/取消；尚未排空则等待':'等待Store结果'};
}
