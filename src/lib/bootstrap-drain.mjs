import fixture from './bootstrap-drain-fixture.json' with {type:'json'};
export const cases=[
 {id:'base',label:'旧路径 / runner清理后直接关loop',value:fixture.baseRuns[0],note:'线程停止、loop关闭，但定时任务仍pending。清除强引用后观察到pending task警告。'},
 {id:'head',label:'候选 / cancel + gather',value:fixture.headRuns[0],note:'将tracked任务cancel并在同一loop等待完成，任务cancelled；最终loop闭合、线程退出。'},
 {id:'slow',label:'候选 / 人为延迟取消2.2秒',value:fixture.slowCancellation,note:'close()的join timeout=2秒，可能先返回而线程仍活着；随后任务完成、loop关闭。本例是本地注入的慢取消，不是线上发生概率。'}
];
export const totals={base:fixture.baseRuns.length,head:fixture.headRuns.length,baseWarnings:fixture.baseRuns.filter(x=>x.warnings.length).length,headWarnings:fixture.headRuns.filter(x=>x.warnings.length).length};
export function status(c,stage){if(stage==='before')return {taskDone:!c.value.before.taskPending,taskCancelled:false,threadAlive:c.value.before.threadAlive,loopClosed:c.value.before.loopClosed};return c.value[stage]}
