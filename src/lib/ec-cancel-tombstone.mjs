export const cases=['refresh','pending','follower','late','repeat','ttl'];
export const versions=['old','tested','head'];
const state=(s,held,write,message,owner='writer')=>({s,held,write,message,owner});
export function ecFrame(c,version,step){
 if(!cases.includes(c)||!versions.includes(version)||!Number.isInteger(step)||step<0||step>4)throw new RangeError('bad scenario');
 const old=version==='old',current=version==='head';
 let rows=[];
 const W=state('WRITING',true,'未重试','远端writer持有槽');
 const E=state('EXPIRED',false,'待重试','过期可重试，旧allocation已释放');
 const C=state('CANCELLED',false,'不可写','墓碑保留期内拒绝同ID写');
 if(c==='refresh')rows=[W,E,old?state('EXPIRED',false,'待重试','terminal cancel返回false'):C,old?state('WRITING',true,'允许写','reserve创建新任期'):C,old?state('WRITING',true,'允许写','已取消请求可能复活'):C];
 else if(c==='pending')rows=[W,state('EXPIRE_PENDING',true,'等待','TTL到期，writer仍活跃'),state(old?'EXPIRE_PENDING':'CANCEL_PENDING',true,'等待',old?'cancel返回true但终态未升级':'终态升级，allocation仍持有'),old?E:C,old?state('WRITING',true,'允许写','完成后EXPIRED，重新预留'):C];
 else if(c==='follower')rows=[state('WRITING',false,'等待','follower借用writer槽','follower'),state('EXPIRED',false,'待重试',old?'解绑但旧writer_id残留':'解绑且清空writer_id','follower'),old?state('EXPIRED',false,'异常','旧状态EXPIRED→CANCELLED抛错','follower'):state('CANCELLED',false,'不可写','终态墓碑，独立writer未释放','follower'),old?state('EXPIRED',false,'异常','保留失败，未模拟后续调用','follower'):state('CANCELLED',false,'不可写','同ID reserve返回不可写','follower'),old?state('EXPIRED',false,'异常','独立writer的真实提交另验','follower'):state('CANCELLED',false,'不可写','独立writer仍可完成','follower')];
 else if(c==='late')rows=[W,state('CANCEL_PENDING',true,'等待','terminal cancel先defer'),old?state('CANCEL_PENDING',true,'等待','迟到abandon-refresh返回false'):C,old?state('CANCEL_PENDING',true,'等待','本案例保留失败，尚未收到complete'):C,old?state('CANCEL_PENDING',true,'等待','不能判断最终资源退场'):C];
 else if(c==='repeat')rows=[W,E,state('EXPIRED',false,'待重试',current?'重复abandon-refresh返回true':'重复abandon-refresh返回false'),state('WRITING',true,'允许写','重新reserve，新的reservation_id'),state('WRITING',true,'等待','旧reservation_id的取消被拒，当前任期仍活跃')];
 else rows=[W,C,C,state('无墓碑',false,'待重试','超过TTL/容量，旧墓碑被移除'),state('WRITING',true,'允许写','同transfer_id能够再预留；需外部协议约束')];
 return rows[step];
}
