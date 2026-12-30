export const states=['cold','disk','warm'];
export const exampleRows=[{id:'cold',attempted:20,complete:20,compile:8,disk:0,median:740},{id:'disk',attempted:20,complete:20,compile:0,disk:8,median:125},{id:'warm',attempted:20,complete:20,compile:0,disk:0,median:110}];
export function assessWarmup(rows,context){
 if(!Array.isArray(rows)||rows.length!==3||rows.some((r,i)=>r.id!==states[i]))throw new Error('invalid row identity');
 const invalid=rows.some(r=>!Number.isInteger(r.attempted)||r.attempted<1||!Number.isInteger(r.complete)||r.complete<0||r.complete>r.attempted||!Number.isInteger(r.compile)||r.compile<0||!Number.isInteger(r.disk)||r.disk<0||!Number.isFinite(r.median)||r.median<=0);
 if(invalid)return{status:'invalid',hypothesis:'输入不完整或不合法',coldDiff:null,diskDiff:null};
 if(rows.some(r=>r.complete<r.attempted))return{status:'incomplete',hypothesis:'存在不完整请求；成功样本P50不能代表所有尝试',coldDiff:null,diskDiff:null};
 if(!context.sameBuild||!context.sameShape||!context.clientClock||!context.orderControl)return{status:'insufficient',hypothesis:'缺匹配版本、形状、同一客户端时钟或独立反序证据，暂不比较',coldDiff:null,diskDiff:null};
 const [c,d,w]=rows,pattern=c.compile>0&&d.compile===0&&w.compile===0&&d.disk>0&&w.disk===0&&c.disk===0;
 return{status:'review',hypothesis:pattern?'观测符合冷编译/磁盘加载差异假设；需把编译事件和单请求时序关联，不能直接定因。':'本表未形成清晰冷编译/恢复/内存三组对照；核对真实事件、请求路径与初始化。',coldDiff:c.median-w.median,diskDiff:d.median-w.median};
}
