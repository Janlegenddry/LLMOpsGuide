import fixture from './remote-weight-fixture.json' with {type:'json'};
export const cases=fixture.cases;
export const labels={'ok':'旧版成功','head-ok':'候选成功','old-first':'旧版第一个参数失败','head-first':'候选第一个参数失败','old-middle':'旧版中间参数失败','head-middle':'候选中间参数失败','old-last':'旧版末参数失败','head-last':'候选末参数失败','mixed-old-seed':'旧seed + 新receiver','mixed-new-seed':'新seed + 旧receiver','notify-fail':'候选abort通知自身失败'};
