// Original teaching state model; only healthy voting group, not an implementation of NCCL.
export const stages=['prepare','vote1','rendezvous','register','vote2','barrier','ready'];
export const faults=['none','allocate','register','inside-rendezvous'];
export function state({n=4,fail=0,phase='register',mode='local',step=6}={}){
 if(![2,4,8].includes(n)||fail<0||fail>=n||!faults.includes(phase)||!['local','consensus'].includes(mode)||!Number.isInteger(step)||step<0||step>6)throw Error('invalid case');
 const rankRows=Array.from({length:n},(_,r)=>{
 const bad=r===fail, vote=mode==='consensus', cells=stages.map(()=> 'pending');
 function set(i,v){cells[i]=v}
 set(0,phase==='allocate'&&bad?'fail':'ok');
 if(phase==='allocate'){
  if(vote){set(1,'fallback');}
  else{set(1,'skip');if(!bad)set(2,'wait')}
 }else{
 set(1,vote?'ok':'skip');set(2,phase==='inside-rendezvous'?(bad?'fail':'wait'):'ok');
 if(phase!=='inside-rendezvous'){
 set(3,phase==='register'&&bad?'fail':'ok');
 if(phase==='register'&&vote)set(4,'fallback');
 else{
 set(4,vote?'ok':'skip');
 if(phase==='register'){if(!bad)set(5,'wait')}
 else {set(5,'ok');set(6,'ok')}
 }
 }
 }
 return cells.map((c,i)=>i>step?'pending':c)
 });
 const ready=step===6&&phase==='none',fallback=mode==='consensus'&&((phase==='allocate'&&step>=1)||(phase==='register'&&step>=4));
 const waiting=rankRows.filter(r=>r.includes('wait')).length;
 return {rankRows,ready,fallback,waiting,status:ready?'ready':fallback?'fallback':waiting?'wait':'running',fail,step};
}
