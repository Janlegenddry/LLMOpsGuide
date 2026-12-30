// Original, finite-state teaching model. No actual device operations or timings.
export const retirementCases=[
 {id:'cuda-running',label:'CUDA：本地 kernel 尚在执行',engine:'CUDA',pending:2,terminal:'done'},
 {id:'cuda-idle',label:'CUDA：本地已经排空',engine:'CUDA',pending:0,terminal:'done'},
 {id:'nixl-done',label:'NIXL：READ 已确认完成',engine:'NIXL',pending:0,terminal:'done'},
 {id:'nixl-later',label:'NIXL：预算内完成',engine:'NIXL',pending:2,terminal:'done'},
 {id:'nixl-stuck',label:'NIXL：预算耗尽 / 仍未终止',engine:'NIXL',pending:2,terminal:'unknown'},
 {id:'nixl-error',label:'NIXL：失败终态语义未确认',engine:'NIXL',pending:1,terminal:'unknown'}
];
export function retirementFrame(id,step){
 const c=retirementCases.find(x=>x.id===id);if(!c||!Number.isInteger(step)||step<0||step>3)throw Error('invalid demonstration state');
 const initial=c.pending,known=c.terminal==='done',pending=step>=2&&known?0:initial;
 const direct=step===3?(initial?'blocked':'eligible'):'retained';
 const controlled=step<3?'retained':known?'eligible':'quarantine';
 return {c,step,pending,direct,controlled,admission:step===0?'open':'stopped',proof:step<2?'待核验':known?'终态已核验':'终态未知'};
}
