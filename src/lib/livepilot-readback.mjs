// Synthetic evidence contract. Real verifier must bind window identity, screen
// and current observation; normalized toy boxes are not measured desktop data.
const target={left:[0,0,50,100],right:[50,0,50,100]};
const fixed={queued:true,receipts:true,plannerDone:true,commandId:'demo-7'};
export const livePilotCases=[
 {id:'verified',label:'匹配读回',...fixed,readback:{commandId:'demo-7',fresh:true,left:[0,0,50,100],right:[50,0,50,100]}},
 {id:'mismatch',label:'窗口重叠',...fixed,readback:{commandId:'demo-7',fresh:true,left:[0,0,65,100],right:[35,0,65,100]}},
 {id:'unknown',label:'没有读回',...fixed,readback:null}
];
const equal=(a,b)=>Array.isArray(a)&&a.length===4&&a.every((x,i)=>x===b[i]);
export function verifyLayout(c){
 if(!c.queued||!c.receipts||!c.plannerDone||!c.readback||c.readback.commandId!==c.commandId||!c.readback.fresh)return '效果未知';
 const {left,right}=c.readback;
 if(![left,right].every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)))return '效果未知';
 return equal(left,target.left)&&equal(right,target.right)?'效果已证实':'效果不匹配';
}
