export const ssdCases=[
 {id:'healthy',label:'MEMORY失败，SSD完整同尺寸',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:true,size:4096},
 {id:'refresh',label:'元数据刷新失败',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:false},
 {id:'incomplete',label:'SSD尚未COMPLETE',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:false,size:4096},
 {id:'size',label:'SSD尺寸不匹配',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:true,size:2048},
 {id:'checksum',label:'SSD校验失败',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:true,size:4096,ssdError:'CHECKSUM_ERROR'},
 {id:'lease',label:'SSD租约过期',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:true,size:4096,ssdError:'LEASE_EXPIRED'},
 {id:'nof',label:'NOF失败，不触发本回退',medium:'NOF',err:'TRANSFER_FAIL',refresh:true,complete:true,size:4096},
 {id:'copy',label:'SSD成功，但重复槽复制失败',medium:'MEMORY',err:'TRANSFER_FAIL',refresh:true,complete:true,size:4096,copyError:'TRANSFER_FAIL'},
 {id:'other',label:'MEMORY其他错误',medium:'MEMORY',err:'LEASE_EXPIRED',refresh:true,complete:true,size:4096}
];
export function ssdFallback(id,enabled=true){const c=ssdCases.find(x=>x.id===id);if(!c)throw new Error('unknown case');const query=enabled&&c.medium==='MEMORY'&&c.err==='TRANSFER_FAIL';const read=query&&c.refresh&&c.complete&&c.size===4096;const primary=read?(c.ssdError??4096):c.err;const copy=typeof primary==='number';const duplicate=copy?(c.copyError??primary):primary;return{query:query?1:0,read:read?1:0,copy:copy?1:0,primary,duplicate,results:[primary,4096,duplicate],message:!query?'不满足回退触发条件':!c.refresh?'刷新失败，保留原错误':!read?'未找到完整同尺寸SSD，保留原错误':typeof primary==='string'?'SSD读出后校验/租约失败，禁止fan-out':typeof duplicate==='string'?'SSD主槽已验证；复制失败不能伪造重复槽成功':'健康SSD已验证后复制到重复槽'};}
