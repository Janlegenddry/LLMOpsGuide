// Independent illustrative exposure controller, not Meta source or production code.
export const stages=[1,5,20,50];
export const sentinelCases={
 clean:{label:'证据完整，分阶段通过',approved:true,overlap:false,budget:100,stop:-1,fault:-1,gap:-1,stale:-1},
 conflict:{label:'同一个部署已有实验',approved:true,overlap:true,budget:100,stop:-1,fault:-1,gap:-1,stale:-1},
 budget:{label:'全局剩余曝光仅 10%',approved:true,overlap:false,budget:10,stop:-1,fault:-1,gap:-1,stale:-1},
 regression:{label:'5% 阶段出现服务退化',approved:true,overlap:false,budget:100,stop:-1,fault:1,gap:-1,stale:-1},
 missing:{label:'20% 阶段缺失完整终态证据',approved:true,overlap:false,budget:100,stop:-1,fault:-1,gap:2,stale:-1},
 stale:{label:'独立证据来自旧候选 revision',approved:true,overlap:false,budget:100,stop:-1,fault:-1,gap:-1,stale:1},
 stop:{label:'人工全局停止',approved:true,overlap:false,budget:100,stop:2,fault:-1,gap:-1,stale:-1},
 unapproved:{label:'缺少人工授权',approved:false,overlap:false,budget:100,stop:-1,fault:-1,gap:-1,stale:-1}
};
export function sentinelDemo(mode='clean',position=4){
 const c=sentinelCases[mode];if(!c||!Number.isInteger(position)||position<0||position>4)throw Error('invalid fixture');
 const rows=stages.map((pct,i)=>({pct,i,status:'not-run',exposure:0,reason:'尚未进入阶段'}));let active=0,result='ready',locked=false,reason='等待提交。';
 if(!c.approved){result='blocked';reason='缺少人工批准';}
 else if(c.overlap){result='blocked';reason='部署存在重叠实验，互斥锁未取得';}
 else{
  locked=true;
  for(let i=0;i<position;i++){
   const row=rows[i];
   if(c.stop===i){row.status='rollback';row.reason='全局停止，撤回当前候选';active=0;locked=false;result='rollback';reason=row.reason;break;}
   if(row.pct>c.budget){row.status='held';row.reason='超出全局剩余曝光预算，保持上一级';result='held';reason=row.reason;break;}
   active=row.pct;row.exposure=active;
   if(c.fault===i){row.status='rollback';row.reason='独立服务指标未过固定门，撤回候选';active=0;locked=false;result='rollback';reason=row.reason;break;}
   if(c.gap===i||c.stale===i){row.status='rollback';row.reason=c.gap===i?'终态证据不完整，按本例保守策略撤回候选':'证据 revision 与候选不一致，撤回候选';active=0;locked=false;result='rollback';reason=row.reason;break;}
   row.status='pass';row.reason='固定检查通过；允许提交下一阶段';result='stage-pass';reason=row.reason;
  }
  if(position===4&&result==='stage-pass'&&rows.every(r=>r.status==='pass')){result='qualified';reason='本例各阶段检查通过；全量仍需最终人工批准';}
 }
 return{mode,position,rows,active,locked,result,reason};
}
