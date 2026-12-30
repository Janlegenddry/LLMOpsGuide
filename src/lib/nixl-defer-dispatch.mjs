export const nixlCases=['early','start','finish','error','cancel','simultaneous-error'];
export function nixlDispatchFrame(scene,step){
 if(!nixlCases.includes(scene)||!Number.isInteger(step)||step<0||step>3)throw new TypeError('invalid dispatch scenario');
 const early=scene==='early',error=['error','simultaneous-error'].includes(scene),cancel=scene==='cancel';
 const dispatch=step>0&&(early||scene==='start'&&step>=2||scene==='finish'&&step===3);
 const pState=step===0?'queued':step===1?'pending':step===2?(error?'error':cancel?'cancelled':scene==='finish'?'pending':'admitted'):(error?'error':cancel?'cancelled':'finished');
 const verdict=dispatch?(step===3?'output-demo':'d-dispatched'):step>=2&&(error||cancel)?'refused':'waiting';
 return {scene,step,pState,dispatch,verdict,identity:'same transfer_id',authorPerf:false};
}
export const h20Tradeoffs=[
 {id:'shared',name:'共前缀长prompt',idle:[256.7,94.8],e2e:[2771,3119]},
 {id:'distinct',name:'不同长prompt',idle:[193.5,80.7],e2e:[2054,2443]}
];
