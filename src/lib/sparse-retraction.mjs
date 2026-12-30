export const src=[1,4,6],dst=[7,3,0];
export const stages=['before','save','release','restore'];
export function sparseFrame(mixed,paged,layout,step){
 if(typeof mixed!=='boolean'||typeof paged!=='boolean'||!['nhd','non-nhd','unsupported-main'].includes(layout)||!stages.includes(step))throw new TypeError('invalid sparse retraction scene');
 const rows=['main','dense',...(mixed?['index_kv']:[]),'index_k'];
 const blocked=layout!=='nhd'&&step!=='before',k=stages.indexOf(step);
 const slots=rows.map((id,i)=>({id,values:Array.from({length:8},(_,j)=>{
  const a=src.indexOf(j),b=dst.indexOf(j);
  if(blocked||k<=1)return a<0?null:String.fromCharCode(65+a);
  if(k===2)return null;
  return b<0?null:String.fromCharCode(65+b)
 })}));
 return {rows,slots,blocked,paged,backup:!blocked&&(k===1||k===2)?['A','B','C']:[],released:!blocked&&k>=2,restored:!blocked&&k===3,state:blocked?'blocked':step};
}
