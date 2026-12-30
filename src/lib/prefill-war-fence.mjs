export const warCases=[
 {id:'transfer',label:'仅传输轮询',coarse:true},
 {id:'intake',label:'连续接入',coarse:true,intake:true},
 {id:'pump',label:'HiCache L3 pump',coarse:true,pump:true},
 {id:'unified',label:'Unified memory',coarse:true,unified:true},
 {id:'loadback',label:'L2 load-back / 非粗屏障',hierarchy:true,index:0},
 {id:'rebound',label:'Parked共享重绑 + checksum',coarse:true,active:true,grow:true,row:null,checksum:true},
 {id:'private',label:'Parked私有槽（未重绑）',coarse:true,active:true,grow:true,row:false,checksum:true}
];
export function warFence(id){
 const c=warCases.find(x=>x.id===id);if(!c)throw new Error('unknown case');
 const hicache=!!c.hierarchy&&(c.index??-1)>=0;
 const pending=!hicache&&!!c.coarse&&!c.unified;
 const mid=pending&&!!(c.intake||c.pump);
 const rebound=!!c.active&&!!c.grow&&c.row!==false;
 const launch=hicache?(c.coarse?'立即粗WAR':'立即WAR + wait_for_launched_forward'):pending?'暂存粗WAR':'立即WAR';
 const stages=[['N+1 forward',launch],['N 结果未 ready',mid?'结算粗WAR（intake/pump）':pending?'保留pending，继续传输轮询':'launch依赖已结算'],['Parked / KV send',rebound?(c.checksum?'记录event → checksum wait → sender wait':'记录event → sender wait'):'无新增parked重绑fence'],['N结果 / transfer队列',pending&&!mid?'处理结果、队列 → 结算粗WAR':'处理结果、队列；无未结算粗WAR']];
 return {launch,pending,mid,rebound,stages,old:pending?'旧：首次未ready轮询即等待整个N+1 forward':'原路径仍可能在共享load-back或parked重绑缺少精确依赖'};
}
