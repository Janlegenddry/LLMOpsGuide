export function view({pp=2,depth=1,scenario='single',turn=1,policy='new'}={}){
 const L=pp+depth,mb=turn%L,opened=scenario==='single'?[0]:scenario==='pause'?[0,1,2,6,7,8]:Array.from({length:9},(_,i)=>i);
 const due=turn-(pp-1),receive=due>=0&&opened.includes(due),target=(mb+1-pp+L)%L,oldTarget=(mb+pp)%L;
 const slots=Array.from({length:L},(_,i)=>{const prior=Array.from({length:turn+1},(_,k)=>k).filter(t=>t%L===i).at(-1);return{slot:i,prior:prior??null,opened:prior!==undefined&&opened.includes(prior),target:i===target,current:i===mb}});
 const oldVoid=scenario==='single'&&depth>0&&turn===depth;
 const flush=scenario==='flush'&&turn===6;
 let outcome=policy==='old'&&oldVoid?'none-error':policy==='old'&&flush?'wait-cycle':policy==='old'?'old-unverified':receive?'apply-relay':opened.includes(turn)?'open':'no-poll';
 const channels=receive?['retract','prealloc','transfer outcomes'].map((n,i)=>({name:n,payload:scenario==='single'||scenario==='flush'||(due+i)%2===0?'empty':'payload',poll:due})):[];
 return{pp,depth,L,mb,opened,due,slots,target,oldTarget,receive,channels,oldVoid,flush,outcome,turn,policy,scenario};
}
