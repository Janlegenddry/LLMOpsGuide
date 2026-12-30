export const sizes=[1,2,4];
export function ranks(local,remote,rank){if(!sizes.includes(local)||!sizes.includes(remote)||rank<0||rank>=local||!Number.isInteger(rank))throw new RangeError('invalid plan');return Array.from({length:Math.ceil((rank+1)*remote/local)-Math.floor(rank*remote/local)},(_,i)=>Math.floor(rank*remote/local)+i)}
export function handshakeFrame(p=2,d=2,requested='missing',known=true,rank=1){
 if(!sizes.includes(p)||!sizes.includes(d)||!['missing','1','2','4'].includes(requested))throw new RangeError('invalid plan');
 const req=requested==='missing'?1:Number(requested),queries=ranks(d,req,rank),expected=ranks(d,p,rank),first=queries[0],firstValid=first<p,oldRegistered=queries.filter(x=>x<p),oldMissing=queries.some(x=>x>=p),badMap=queries.join(',')!==expected.join(',');
 let gate,newRegistered=[],newMissing=false;
 if(!firstValid){gate='no-reply';newMissing=true}
 else if(known&&req!==p)gate='reject';
 else{gate=known?'match':'unknown';newRegistered=oldRegistered;newMissing=oldMissing}
 return{p,d,requested,req,known,rank,queries,expected,oldRegistered,oldMissing,badMap,gate,newRegistered,newMissing,firstValid};
}
