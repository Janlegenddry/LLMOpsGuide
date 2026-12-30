export const stages=[
 {id:'normal',name:'正常双副本',a:[0,1,2,3],b:[0,1,2,3],aOpen:true,bOpen:true,replacement:false,caption:'两个4-worker副本都可接新请求。路由按负载，不保证每次分配均匀。'},
 {id:'fault',name:'非leader进程故障',a:[0,1,2],b:[0,1,2,3],aOpen:false,bOpen:true,replacement:false,caption:'A关闭门，旧请求可能失败；B独立副本承担新流量。不是单Worker直接绕过即可。'},
 {id:'three',name:'三Worker原位恢复',a:[0,1,2],b:[0,1,2,3],aOpen:true,bOpen:true,replacement:false,caption:'A健康成员身份不变，重新承载原专家；B仍服务。必须验证成员身份与实际请求。'},
 {id:'joining',name:'替换成员加入',a:[0,1,2],b:[0,1,2,3],aOpen:false,bOpen:true,replacement:true,caption:'A第二次闭门建立新组，新Pod加载权重，B承载流量。加入中的成员未计入admitted。'},
 {id:'four',name:'四Worker恢复',a:[0,1,2,3],b:[0,1,2,3],aOpen:true,bOpen:true,replacement:true,caption:'A恢复4个成员且新第3槽PodUID不同。原位修复证据不等于全程SLO达标。'}
];
export const caseMeta=[
 ['normal_with_error','原位修复 + 1次HTTP503','四项都通过，原脚本只打印失败次数；非零错误可通过。'],
 ['unknown_availability','中途健康副本Available缺失','状态没有显式False，成员与route仍相同；脚本不会额外阻断。'],
 ['availability_false','健康副本明确不可用','脚本记录停止服务，第一项失败。'],
 ['no_healthy_response','修复窗无健康副本成功','第二项失败，不能证明B实际答复。'],
 ['no_three_stage','没有观察到三Worker阶段','第三项失败，不能证明原位与恢复路径。'],
 ['survivor_restarted','原健康Worker重启','repair 直接失败，成员身份发生变化。'],
 ['replacement_uid_unchanged','替换槽PodUID未改变','repair不能确认四Worker恢复，超时失败。'],
 ['both_available_one_replica_traffic','初始24请求全部由B答复','真实check_requests在fake数据通过：A 0、B 24；不能证明A有业务成功。'],
 ['incomplete_choice_nonempty','choices非空、finish_reason空','真实ask在模拟响应上接受；不验证完整终态。']
];
export function headroom(rps,capacity){const load=rps/capacity;return{load,spare:capacity-rps,overload:rps>capacity}}
