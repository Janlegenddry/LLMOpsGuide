// Original synthetic teaching fixture. Fixed offered cohort and 10s observation window.
export const windowSeconds=10;
export const defaultSlo={ttft:500,tpot:40,e2e:3500,target:75};
export const goodputModes=['shed','improve','missing'];
export const goodputLabels={shed:'丢弃慢请求',improve:'真实改善（合成）',missing:'证据缺失'};
const baseline=Array.from({length:12},(_,i)=>{
 const id=i+1,arrive=i*420,tokens=i===8?1:16+4*i;
 if(i===11)return {id,arrive,tokens,status:'error',ttft:null,last:null,e2e:250};
 const ttft=i===9?700:130+i*20,tpot=i===10?70:20+i*1.5;
 const last=ttft+(tokens-1)*tpot;
 return {id,arrive,tokens,status:'complete',ttft,last,e2e:last+45};
});
export function goodputCohort(mode='base'){
 if(mode==='base')return baseline.map(x=>({...x}));
 if(!goodputModes.includes(mode))throw new Error('unknown mode');
 return baseline.map(x=>{
  if(x.status==='error')return {...x};
  if(mode==='shed'&&x.id>=9)return {...x,status:'error',ttft:null,last:null,e2e:250};
  if(mode==='missing'){
   if(x.id===9)return {...x,status:'unknown',e2e:null};
   if(x.id===10)return {...x,ttft:null,last:null,e2e:null};
   return {...x};
  }
  const ttft=mode==='improve'?Math.min(320,x.ttft*.8):x.ttft*.8;
  const tpot=x.tokens===1?0:Math.min(30,(x.last-x.ttft)/(x.tokens-1)*.8);
  const last=ttft+(x.tokens-1)*tpot;
  return {...x,ttft,last,e2e:last+45};
 });
}
export function judgeRequest(row,slo){
 const tpot=row.tokens===1?null:row.ttft==null||row.last==null?null:(row.last-row.ttft)/(row.tokens-1);
 if(row.status==='error')return {...row,tpot,outcome:'error',reason:'错误 / 未完成'};
 if(row.status!=='complete'||row.ttft==null||row.e2e==null||(row.tokens>1&&tpot==null))return {...row,tpot,outcome:'unknown',reason:'终态或计时缺证'};
 const bad=[];
 if(row.ttft>slo.ttft)bad.push('TTFT');
 if(row.tokens>1&&tpot>slo.tpot)bad.push('TPOT');
 if(row.e2e>slo.e2e)bad.push('E2E');
 return {...row,tpot,outcome:bad.length?'late':'good',reason:bad.length?bad.join(' + '):row.tokens===1?'通过 · 单 token':'通过'};
}
export function goodputLedger(mode='base',slo=defaultSlo,visible=12){
 if(!Number.isInteger(visible)||visible<0||visible>12)throw new Error('invalid visible count');
 if(!['ttft','tpot','e2e','target'].every(k=>Number.isFinite(slo[k])&&slo[k]>=0)||slo.target>100)throw new Error('invalid SLO');
 const rows=goodputCohort(mode).map(x=>judgeRequest(x,slo));
 const revealed=rows.slice(0,visible);
 const n=outcome=>revealed.filter(x=>x.outcome===outcome).length;
 const good=n('good'),late=n('late'),error=n('error'),unknown=n('unknown'),pending=rows.length-visible,known=good+late;
 const lower=100*good/rows.length,upper=100*(good+unknown+pending)/rows.length;
 // No promotion from an incomplete ledger, even where an optimistic bound crosses target.
 const decision=pending?'replay':unknown?'insufficient':lower>=slo.target?'pass':'fail';
 return {rows,revealed,good,late,error,unknown,pending,known,offered:rows.length,lower,upper,goodput:good/windowSeconds,survivorFraction:known?100*good/known:null,decision};
}
