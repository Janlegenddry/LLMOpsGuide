export const lengths=[769,800,868,895,900];
export function windowFrame(length=800,step=3){
 if(!lengths.includes(length)||!Number.isInteger(step)||step<0||step>4)throw new RangeError('unknown teaching state');
 const window=128,page=256,shared=768,start=length-window+1,tail=length-window,candidate=length===900?900:512,cap=Math.floor(candidate/page)*page;
 // Teaching fixture only: as published by A, old shared page lacks its late-window writes.
 const overlap=(a,b)=>Math.max(0,Math.min(length,b)-Math.max(start,a));
 const oldBad=step>=2&&step<4?overlap(0,shared):0;
 const newBad=step>=2&&step<4?overlap(0,Math.min(cap,shared)):0;
 const segments=(end)=>{
  const boundary=step<2?0:Math.min(end,shared);
  if(step===0)return [];
  if(step===4)return [{a:0,b:length,kind:'finished'}];
  return [{a:0,b:boundary,kind:'unwritten'},{a:boundary,b:Math.max(boundary,tail),kind:'unobserved'},{a:Math.max(boundary,tail),b:length,kind:'b-written'}].filter(s=>s.b>s.a);
 };
 return {length,step,window,page,shared,start,tail,candidate,cap,oldBad,newBad,read:step===3,finished:step===4,old:segments(length),next:segments(cap)};
}
