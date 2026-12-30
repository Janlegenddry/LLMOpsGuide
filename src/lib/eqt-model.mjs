// Independent arithmetic teaching sample. No claim to reproduce the six fitted coefficients.
export function densePairs(n,p){if(!Number.isSafeInteger(n)||!Number.isSafeInteger(p)||n<0||p<0)throw Error('bad tokens');return BigInt(n)*BigInt(p)+BigInt(n)*BigInt(n+1)/2n}
export function rankWindow(times){if(!times.length||times.some(x=>!Number.isFinite(x)||x<0))throw Error('bad rank time');const step=Math.max(...times),waiting=times.map(t=>step-t);return{step,waiting,total:waiting.reduce((a,b)=>a+b,0),rankMs:step*times.length}}
export function blockAdmission({remaining,intercept,slope,target,block=64,tokenCap=16384,already=false,kvAvailable=true}){
 if(!Number.isInteger(remaining)||remaining<0||!Number.isInteger(block)||block<1||slope<=0)throw Error('bad parameters');
 const max=Math.min(remaining,tokenCap),predict=n=>intercept+slope*n;if(!max)return {tokens:0,predicted:0,reason:'empty'};
 let take=0,reason='wait';
 if(predict(max)<=target){take=max;reason='whole';}
 else{let lo=0,hi=Math.floor(max/block);while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(predict(mid*block)<=target)lo=mid;else hi=mid-1}take=lo*block;if(take)reason='grid';else if(!already){take=Math.min(block,max);reason='progress-floor'}}
 if(take&&!kvAvailable)return {tokens:0,predicted:0,reason:'kv-rollback'};
 return{tokens:take,predicted:take?predict(take):0,reason};
}
export const readinessCases={concentrated:[600,600,600,600,0,0,0,0],spread:[300,300,300,300,300,300,300,300],first:[290,290,0,0,0,0,0,0],partial:[300,300,290,290,0,0,0,0],fuller:[300,300,300,300,300,300,260,260],empty:Array(8).fill(0)};
export function prefillGate(ready,{cap=300,epsilon=.05,decode=true,waited=0,limit=5}={}){
 const usable=ready.map(x=>Math.min(x,cap)),sum=ready.reduce((a,b)=>a+b,0),fit=usable.reduce((a,b)=>a+b,0),threshold=(1-epsilon)*ready.length*cap;
 let decision='decode',reason='partial prefill wave';
 if(sum===0){decision=decode?'decode':'idle';reason='no prefill';}
 else if(!decode){decision='prefill';reason='no decode';}
 else if(fit>=threshold){decision='prefill';reason='enough usable work';}
 else if(waited>=limit){decision='prefill';reason='wait limit expired';}
 return{usable,sum,fit,threshold,decision,reason};
}
export const toyRankModes={token:[900,...Array(7).fill(120)],time:[199.41,...Array(7).fill(199.85)]};
