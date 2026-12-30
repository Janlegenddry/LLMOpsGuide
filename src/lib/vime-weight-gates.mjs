// Original CPU teaching fixture, not a replica of vime's distributed runtime.
export const vimeCases=[
 {id:'good',label:'完整首次同步与同代际',rank:true,worker:true,bytes:true,coverage:true,version:true,trace:true,pp:1},
 {id:'zero-omitted',label:'全零张量未写入，digest 仍相同',rank:true,worker:true,bytes:true,coverage:false,version:true,trace:true,pp:1},
 {id:'nonzero-omitted',label:'非零张量缺写',rank:true,worker:true,bytes:false,coverage:false,version:true,trace:true,pp:1},
 {id:'missing-rank',label:'缺一个 rank',rank:false,worker:false,bytes:true,coverage:false,version:true,trace:true,pp:1},
 {id:'new-worker',label:'同版本号，worker 已更换',rank:true,worker:false,bytes:true,coverage:true,version:true,trace:true,pp:1},
 {id:'stale-version',label:'某个接收者仍在旧版本',rank:true,worker:true,bytes:true,coverage:true,version:false,trace:true,pp:1},
 {id:'pp2',label:'推理 PP=2 配置',rank:true,worker:true,bytes:true,coverage:true,version:true,trace:true,pp:2},
 {id:'short-trace',label:'输出短缺或 logprob 无效',rank:true,worker:true,bytes:true,coverage:true,version:true,trace:false,pp:1}
];
export function weightGateCase(id){
 const c=vimeCases.find(x=>x.id===id);if(!c)throw Error('unknown case');
 const checksum=c.rank&&c.worker&&c.bytes,initial=checksum&&c.coverage;
 const delta=c.pp===1&&c.worker&&c.version;
 const release=initial&&delta&&c.trace;
 return {...c,checksum,initial,delta,release,decision:!c.rank?'缺 rank，阻断':!c.worker?'实例变化，重建基线':!c.bytes?'digest 不匹配':!c.coverage?'值相等但覆盖不足':c.pp!==1?'sparse 路径配置不支持':!c.version?'重建完整 seed':!c.trace?'固定序列验收不通过':'具备教学准入资格'};
}
