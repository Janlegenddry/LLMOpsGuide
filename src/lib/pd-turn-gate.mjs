// Observed local ASGI fixture or clearly labeled counterfactual stronger gate.
export const bodies=['empty','truncated','sse_done','empty_choices','invalid_choices','null_choice','empty_choice','error','error_miss','text','tool','shape_only'];
export function turnGate({version='candidate',state='cold',body='empty',strict=false}={}){
 if(!['baseline','candidate'].includes(version)||!['cold','warm'].includes(state)||!bodies.includes(body))throw new RangeError('invalid scenario');
 const warm=state==='warm',start=warm?1:0,malformed=bodies.indexOf(body)<9;
 const oldPass=['empty','truncated','sse_done','empty_choices','empty_choice','error'].includes(body);
 const truthBody=!malformed&&body!=='shape_only';
 const hypothetical=strict;
 const measured=malformed||version==='candidate';
 const pass=strict?truthBody:malformed?(version==='baseline'&&oldPass):true;
 const ports=warm?(version==='baseline'&&body==='error_miss'&&!strict?['D','P','D']:['D']):['P','D'];
 return {status:pass?200:502,turns:start+Number(pass),nextRoute:start+Number(pass)>0?'D-local 候选':'P/D 冷态',ports,pass,hypothetical,measured:measured&&!hypothetical,shapeOnly:body==='shape_only',leak:pass&&!truthBody};
}
