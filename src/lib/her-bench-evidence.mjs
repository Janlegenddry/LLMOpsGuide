export function scoreEvidence(missing=true,exclude=true){
 // teaching fixture of seven scored tasks from actual source AST verification
 const litP0=(4+2)/2,litP1=0,lit=(litP0+litP1)/2;
 const reportLit=(((missing?0:4)+2)/2+litP1)/2;
 const write=(4+0)/2;
 return{feedback:(lit+2+2+write)/4,report:(reportLit+2+2+write)/4,lit,reportLit,scored:7,total:exclude?9:7,excluded:exclude?2:0,zeroed:missing?1:0,rawMean:(4+2+0)/3};
}
