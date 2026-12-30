export const warmupCases=[
 {id:'pass',label:'2/2 全成功',first:[200,200],retry:[]},
 {id:'partial',label:'1/2：503 + 200',first:[503,200],retry:[]},
 {id:'transient',label:'0/2：502 + 503',first:[502,503],retry:[]},
 {id:'fallback',label:'400/422拒绝，无盐2/2成功',first:[400,422],retry:[200,200]},
 {id:'fallback-partial',label:'400 + 502，无盐1/2成功',first:[400,502],retry:[503,200]},
 {id:'reject-partial',label:'400 + 200：不回退',first:[400,200],retry:[]},
 {id:'zero',label:'未配置预热',first:[],retry:[]}
];
export function warmupLedger(id){
 const c=warmupCases.find(x=>x.id===id);if(!c)throw new Error('unknown case');
 const count=c.first.length,successful=a=>a.filter(x=>x===200).length;
 const fallback=count>0&&successful(c.first)===0&&c.first.some(x=>x===400||x===422);
 const final=fallback?c.retry:c.first,success=successful(final),warning=success<count;
 return {count,fallback,success,warning,first:c.first,retry:fallback?c.retry:[],oldMessage:count?'Warmup run completed.（无成功计数）':'未进入预热分支',newMessage:warning?'WARNING: '+success+' of '+count+' warmup requests succeeded':count?'成功数满足配置（没有额外计数警告）':'未进入预热分支',main:true};
}
