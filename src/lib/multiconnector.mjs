import fixture from './multiconnector-fixture.json' with {type:'json'};
export const {cases,randomCount,workers}=fixture;
export const labels={'parked':'parked receive：外部load','running-no-sync':'正常forward：无同步外部命中','sync-prefix':'同步命中：仅已采用prefix','split-own':'split load：排除自己的offload部分','same-step-fresh':'同step新store vs已flush spill','mamba-local':'Mamba state不按attention local切','sync-no-new':'同步：无新增prefix'};
export const workerLabels=['旧：compute stream fence','local wait prototype：没有跨TP barrier','候选：两rank wait + barrier','候选：rank0无本地copy仍入barrier','候选：无冲突，不附加barrier','候选：mock wait失败（假设已drain）'];
