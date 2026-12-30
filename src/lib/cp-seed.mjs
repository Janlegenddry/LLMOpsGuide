// Independent rank-local address-space teaching model, not the DSA kernel.
export function translate(table,indices){return indices.map(i=>{if(i===-1)return -1;if(!Number.isInteger(i)||i<0||i>=table.length)throw Error('RAGGED offset out of bounds');return table[i]})}
export function cpSeed({cp=8,tail=3,aLength=5,bLength=6,paged=false}={}){
 if(!Number.isInteger(cp)||cp<1||!Number.isInteger(tail)||tail<0||aLength<2||bLength<4)throw Error('invalid teaching fixture');
 const A=Array.from({length:aLength},(_,i)=>100+i),B=Array.from({length:bLength},(_,i)=>200+i),shards=[];
 for(let r=0;r<cp;r++){const hasA=tail>r,table=hasA?[...A,...B]:B,rows=[];if(hasA)rows.push({request:'A',offsets:paged?[A[1],-1]:[1,-1],expected:[A[1],-1]});rows.push({request:'B',offsets:paged?[B[3],-1]:[(hasA?aLength:0)+3,-1],expected:[B[3],-1]});shards.push({rank:r,hasA,table,rows})}
 const gathered=shards.flatMap(s=>s.rows.map(x=>({...x,rank:s.rank}))),correct=gathered.map(row=>paged?row.offsets:translate(shards[row.rank].table,row.offsets));
 const legacy=shards.map(s=>{let wrong=0,oob=0;const values=gathered.map((row,i)=>{try{const v=paged?row.offsets:translate(s.table,row.offsets);if(v.some((x,j)=>x!==correct[i][j]))wrong++;return v}catch{oob++;return null}});return{rank:s.rank,wrong,oob,values}});
 return{shards,gathered,correct,legacy,legacyWrong:legacy.reduce((n,r)=>n+r.wrong,0),legacyOob:legacy.reduce((n,r)=>n+r.oob,0)};
}
