export function invalidatedKV({mode='base',invalidated=true,inflight=true,secondaryHit=true,held=false}={}){
 if(!['base','candidate'].includes(mode)||[invalidated,inflight,secondaryHit,held].some(x=>typeof x!=='boolean'))throw TypeError('invalid example');
 const pending=inflight&&!(mode==='candidate'&&invalidated),probeCommit=!pending&&!held&&!(mode==='candidate'&&invalidated),probeClaim=!pending&&!held;
 const locate=pending||probeCommit&&secondaryHit?'HIT_PENDING':'MISS',claim=pending||probeClaim&&secondaryHit&&!invalidated?'pending':probeClaim&&secondaryHit&&invalidated?'rejected':'missing';
 return {primary:pending?'HIT_PENDING':'MISS',locate,probeCommit,probeClaim,planPending:pending,pin:pending?'keeps-pin':'eligible-unpin',claim,finalCommit:pending?'pending-plan':probeCommit&&secondaryHit&&!invalidated?'promotion-candidate':'reject',actualRead:false};
}
