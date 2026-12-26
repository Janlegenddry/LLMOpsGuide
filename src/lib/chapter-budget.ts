export type BudgetKind='ling'|'hy';
export const GIB=2**30;
export function budget(kind:BudgetKind, context:number, requests:number, tp=8, int4=true, available=96){
 if(!Number.isSafeInteger(context)||context<1||context>1048576||!Number.isSafeInteger(requests)||requests<1||requests>16||![4,8].includes(tp)||!Number.isFinite(available)||available<=0)throw new RangeError('Invalid estimate input');
 const tokens=context*requests;
 if(kind==='ling'){
   const main=tokens*9*1152/GIB;
   const index=tokens*9*33/GIB;
   return {tokens,main,index,weight:0,reserve:0,planning:main+index,remaining:null};
 }
 const weight=(int4?200.599:410.279)/tp;
 const main=tokens*42*1152/GIB,index=tokens*42*132/GIB,reserve=12;
 const planning=(weight+main+index+reserve)/.9;
 return {tokens,main,index,weight,reserve,planning,remaining:available-planning};
}
