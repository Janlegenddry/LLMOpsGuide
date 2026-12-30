export const scaleCases=[{id:'odd',label:'奇数3 groups，_ckpt已记录',groups:3,ckpt:true},{id:'even',label:'偶数4 groups，_ckpt已记录',groups:4,ckpt:true},{id:'no-record',label:'奇数3 groups，无_ckpt记录',groups:3,ckpt:false}];
export function scaleReload(id,patched=true){const c=scaleCases.find(x=>x.id===id);if(!c)throw new Error('unknown case');const odd=c.groups%2===1,stable=!odd||(patched&&c.ckpt),padded=c.groups+(odd?1:0);
 return {groups:c.groups,padded,ckpt:c.ckpt,stable,plan:'P1',first:stable?'P1':'P2',second:stable?'P1':'P3',firstValid:0,secondMismatch:stable?0:12,bytes:4*c.groups,padding:4*(padded-c.groups),cold:'P1',note:stable?'post-load复用已合适的storage，第二轮仍写活跃地址。':'post-load重新分配；计划仍指向P1，第二轮写入已脱离活跃参数的storage。'};
}
