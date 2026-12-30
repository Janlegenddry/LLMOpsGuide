// Teaching FULL-only load plan; actual multi-group code fixture separate.
export function plan({hit=56,capacity=16,block=64,free=16,paths=56,threads=8,bounded=true}={}){
 if(![hit,capacity,block,free,paths,threads].every(Number.isInteger)||hit<0||capacity<1||block<1||free<0||free>capacity||paths<0||threads<1)throw new RangeError('invalid plan');
 const keys=Math.ceil(hit*1024/block),cap=Math.floor(capacity*1024/block),available=Math.floor(free*1024/block),lookup=bounded?Math.min(keys,cap):keys,commit=Math.min(keys,cap,available);
 const parts=Math.max(1,Math.min(threads,Math.floor(paths/6))),shards=Array.from({length:parts},(_,i)=>[Math.floor(i*paths/parts),Math.floor((i+1)*paths/parts)]);
 return {keys,cap,available,lookup,commit,noSpace:lookup>available,reuseTokens:Math.min(hit*1024,commit*block),unnecessaryLookup:keys-lookup,parts,shards};
}
