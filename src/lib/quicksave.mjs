// Teaching-only page accounting; no simulated eviction or throughput.
export function quicksave({context=439,question=64,branches=10,parallel=3,contexts=16,budget=128,block=576,identity=true,kv=true,state=true}={}){
 if([context,question,branches,parallel,contexts,budget,block].some(x=>!Number.isSafeInteger(x)||x<1))throw Error('positive integers required');
 const reusable=identity&&kv&&state,tail=context%block,active=Math.min(parallel,branches),saved= reusable?tail*branches*contexts:0;
 const shared=Math.ceil(context/block),privatePages=Math.ceil((tail+question)/block),peak=contexts*(shared+active*privatePages);
 return{reusable,tail,active,saved,shared,privatePages,peak,fits:peak<=budget,waves:Math.ceil(branches/active),reason:!identity?'identity':!kv?'kv':!state?'state':'ready'};
}
