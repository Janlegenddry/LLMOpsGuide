export function view({version='new',mode='adp',tp=8,pp=2,n=4,base=1,chunk=8192}={}){
 const legacy=version==='old',removed=version==='new'&&mode==='legacy',newOnOld=legacy&&(mode==='adp'||mode==='mixed'),mixed=mode==='mixed',adp=mode==='adp'||mode==='legacy'||mixed?n:1,dp=mode==='native'||mixed?n:1;
 const invalid=removed||newOnOld||mixed||tp%adp!==0; const argv='--tp-size '+tp+' --pp-size '+pp+' '+(mode==='legacy'?'--dp-size '+n+' --enable-dp-attention':mode==='adp'?'--attn-dp-size '+n:mode==='native'?'--dp-size '+n:'--dp-size '+n+' --attn-dp-size '+n);
 const reason=removed?'v1.0.1 拒绝已移除 flag':newOnOld?'冻结 v0.5.18 不按新 CLI 假定兼容':mixed?'新版本禁止 native DP 与 ADP 同时 >1':tp%adp?'TP 无法整除 ADP':'普通固定拓扑算术通过，仍需完整引擎准出';
 return {legacy,invalid,reason,argv,tp,pp,dp,adp,world:invalid?null:tp*pp*dp,atp:invalid?null:tp/adp,resolved:invalid?null:base*(adp>1?.3:1),resolvedChunk:invalid?null:Math.floor(chunk/adp)};
}
