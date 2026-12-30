// Teaching only: independent one-clock times, not actual scheduler/transfer performance.
export function dispatchTimeline({pStart=100,pDuration=200,registration=40,lead=40,history=true,hint='normal',blocks=64}={}){
 if([pStart,pDuration,registration,lead,blocks].some(v=>!Number.isFinite(v)||v<0))throw Error('invalid teaching input');
 const pFinish=pStart+pDuration;
 const starts={early:0,prefill_start:hint==='lost'?pFinish:pStart,just_in_time:hint==='lost'?pFinish:(!history? pStart:Math.max(pStart,pFinish-lead))};
 return {pStart,pFinish,rows:Object.entries(starts).map(([policy,dispatch])=>{const reg=dispatch+registration,idle=Math.max(0,pFinish-reg),wait=Math.max(0,reg-pFinish);return{policy,dispatch,reg,idle,wait,blockMs:idle*blocks,join:Math.max(reg,pFinish)}})};
}
export function predictDelay({remaining=96,scheduled=32,batch=64,steps=[3,4,20],registrations=[1,2,100],matching=true}={}){
 if(!steps.length||!registrations.length||!matching||scheduled<=0||batch<scheduled)return 0;
 const median=a=>{const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
 return Math.ceil(remaining/scheduled)*median(steps)-median(registrations);
}
