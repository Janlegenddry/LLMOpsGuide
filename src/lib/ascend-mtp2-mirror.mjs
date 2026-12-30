export const mtpMirrorCases=[
 {id:'two',label:'拒绝2个 token',full:1384,rejected:2,eligible:true},
 {id:'one',label:'拒绝1个 token',full:1384,rejected:1,eligible:true},
 {id:'none',label:'接受全部（拒绝0）',full:1384,rejected:0,eligible:true},
 {id:'limit',label:'2048 上下文到顶（拒绝0）',full:2048,rejected:0,eligible:true},
 {id:'noneligible',label:'非适用：MTP3/并行/MLA或CP',full:1384,rejected:2,eligible:false}
];
export function mtpMirror(id){
 const c=mtpMirrorCases.find(c=>c.id===id);if(!c)throw new Error('unknown case');
 const offset=c.full-c.rejected,corrected=offset+1,stale=c.full+1,mask=corrected>2048;
 return {eligible:c.eligible,full:c.full,rejected:c.rejected,accepted:offset,writePosition:mask?-1:offset,expected:mask?1:corrected,hostOld:stale>2048?1:stale,hostCandidate:c.eligible?(mask?1:corrected):null,mask,
 tail:Array.from({length:4},(_,i)=>{const pos=c.full-3+i;return{pos,state:pos===offset?(mask?'masked':'new'):pos>=offset&&pos<c.full?'rejected':pos<c.full?'accepted':'unused'}})}
}
