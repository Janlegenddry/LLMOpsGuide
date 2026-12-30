// Independent illustrative distributions, not fitted MIA/Terminal-Bench data.
const modes={
 short:[[0,0],[1,.12],[3,.5],[5,.75],[10,.93],[20,.98]],
 long:[[0,0],[1,.02],[3,.08],[5,.16],[10,.35],[20,.69],[40,.95]],
 prior:[[0,0],[1,.05],[3,.25],[5,.44],[10,.64],[20,.85],[40,.97]]
};
function empirical(t,points){if(t<=0)return 0;for(let i=1;i<points.length;i++)if(t<=points[i][0]){const [a,fa]=points[i-1],[b,fb]=points[i];return fa+(fb-fa)*(t-a)/(b-a)}return points.at(-1)[1]}
export function cdf(t,{hint='short',weight=.6,valid=true}={}){
 if(!Number.isFinite(t)||t<0)throw Error('invalid time');const w=valid?Math.max(0,Math.min(1,weight)):0,prior=empirical(t,modes.prior),sem=empirical(t,modes[hint]||modes.prior);
 // Empirical teaching plateau with small tail; not author fitted residual distribution.
 const mix=(1-w)*prior+w*sem;
 const maxTime=40;
 // Continuously complete the teaching CDF beyond last observation.
 const tailAdjusted=t<=maxTime?mix:1-(1-mix)*Math.exp(-(t-maxTime)/30);
 return .99*tailAdjusted+.01*(1-Math.exp(-t/30));
}
export function conditional(a,r,opts){const f=cdf(a,opts),g=cdf(a+r,opts),survival=1-f;return survival<1e-6?null:Math.max(0,Math.min(1,(g-f)/survival))}
export function caseView({elapsed=5,horizon=2,weight=.6,hint='short',valid=true,restore=3,pressure='normal'}={}){
 const opts={hint,weight,valid},p=conditional(elapsed,horizon,opts),survival=1-cdf(elapsed,opts),grid=Array.from({length:61},(_,r)=>({r,total:cdf(r,opts),remaining:conditional(elapsed,r,opts)}));let median=null;
 if(p!==null){for(let r=0;r<=300;r+=.25)if(conditional(elapsed,r,opts)>=.5){median=r;break}}
 const reconsider=median===null?null:Math.max(0,median-restore);
 return {p,survival,unconditioned:cdf(elapsed+horizon,opts),grid,median,reconsider,action:p===null?'native':pressure==='high'?'review-competition':reconsider===null?'native':reconsider===0?'review-now':'review-later'}
}
