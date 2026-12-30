export const cancellationCases=['before','waiting','evicted','inflight','failed','complete','unknown'];
export const failureCases=['derived','plain410','marked404','other410','connect','connecttimeout','readtimeout','502'];
export function pdCancellation({proxy='base',client='base',scenario='waiting',failure='derived',ambiguous=false}={}){
 if(!['base','candidate'].includes(proxy)||!['base','candidate'].includes(client)||!cancellationCases.includes(scenario)||!failureCases.includes(failure)||typeof ambiguous!=='boolean')throw TypeError('invalid example');
 const confirmed=proxy==='candidate'&&['before','waiting'].includes(scenario),marker=confirmed?'not-dispatched':null,status=confirmed?410:404;
 const waiter=scenario==='waiting'?(confirmed?'410 + marker':'未唤醒'):'无等待 sibling';
 const effective=failure==='derived'?{code:status,marker}:failure==='plain410'?{code:410,marker:null}:failure==='marked404'?{code:404,marker:'not-dispatched'}:failure==='other410'?{code:410,marker:'unknown'}:failure==='502'?{code:502,marker:null}:{code:failure,marker:null};
 const single=['connect','connecttimeout'].includes(effective.code)||client==='candidate'&&effective.code===410&&effective.marker==='not-dispatched',classified=single&&!ambiguous;
 return {status,marker,waiter,effective,single,classified,decision:classified?'existing-early-failed-receive':'conservative-wait',actualRelease:false,healthVerified:false};
}
