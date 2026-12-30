// Teaching model. No telemetry or prices are collected. All inputs are local and explicit.
export const baseCommon={duration:120,offered:100,completionGate:98,sloGate:95,identity:true,sku:true,trace:true,accounting:true};
export const configs=[{cards:4,rate:4,complete:99,qualified:96,output:100000,margin:3},{cards:8,rate:2,complete:100,qualified:95,output:90000,margin:1}];
export function validCommon(c){
 return [c.duration,c.offered,c.completionGate,c.sloGate].every(Number.isFinite)&&c.duration>0&&Number.isInteger(c.offered)&&c.offered>0&&c.completionGate>=0&&c.completionGate<=100&&c.sloGate>=0&&c.sloGate<=100&&['identity','sku','trace','accounting'].every(k=>typeof c[k]==='boolean')
}
export function evaluate(c,a){
 if(!validCommon(c)||!a||!['cards','rate','complete','qualified','output','margin'].every(k=>Number.isFinite(a[k]))||!Number.isInteger(a.cards)||a.cards<=0||a.rate<0||!Number.isInteger(a.complete)||!Number.isInteger(a.qualified)||!Number.isInteger(a.output)||a.complete<0||a.complete>c.offered||a.qualified<0||a.qualified>a.complete||a.output<0||(a.qualified===0&&a.output>0))return {state:'invalid',reasons:['数值缺失或终态分母不合法']};
 const completePct=a.complete/c.offered*100,qualifiedPct=a.qualified/c.offered*100,goodput=a.output/c.duration,cardHours=a.cards*c.duration/3600,allocatedCost=cardHours*a.rate,costPerMillion=a.output>0?allocatedCost*1e6/a.output:null;
 const reasons=[];
 if(a.margin<0)reasons.push('至少一个 Rank 显存余量为负');
 if(a.complete*100<c.completionGate*c.offered)reasons.push('完整成功率不达标');
 if(a.qualified*100<c.sloGate*c.offered)reasons.push('请求级 SLO 通过率不达标');
 if(!a.output)reasons.push('无合格输出');
 const missing=[...(!c.identity?['模型身份与质量门证据未齐']:[]),...(!c.sku?['设备 SKU / die / 实测容量身份未齐']:[]),...(!c.trace?['共同负载和 SLO 证据未齐']:[]),...(!c.accounting?['完整请求及卡时账未齐']:[])];
 const state=missing.length?'missing':reasons.length?'reject':'pass';
 reasons.unshift(...missing);
 return {state,reasons,completePct,qualifiedPct,goodput,cardHours,allocatedCost,costPerMillion};
}
export function compare(c,arr){
 if(!Array.isArray(arr)||arr.length!==2)return{state:'invalid',rows:[]};
 const rows=arr.map(a=>evaluate(c,a));if(rows.some(x=>x.state==='invalid'))return{state:'invalid',rows};
 if(rows.some(x=>x.state==='missing'))return{state:'missing',rows};
 const passes=rows.map((x,i)=>x.state==='pass'?i:-1).filter(i=>i>=0);
 if(passes.length===0)return{state:'neither',rows};
 if(passes.length===1)return{state:'only-'+passes[0],rows};
 const [a,b]=rows.map(x=>x.costPerMillion);return{state:Math.abs(a-b)<1e-9?'tie':a<b?'lower-0':'lower-1',rows};
}
