import fixture from './kv-promotion-bound-fixture.json' with {type:'json'};
export const examples=fixture.scenarios;
export const summary=fixture.summary;
export const labels={'ample':'容量宽松：直接证明全批可放','tight-shared':'重叠前缀：上界过松，回退精确','too-tight':'容量紧：精确计数后仍拒绝','pinned':'已受保护：不重复算可逐出居民','failed-req':'请求此前promotion失败','invalid-key':'一个key已invalidated','inflight-key':'已有一个key在途'};
export function arithmetic(c){
 const plans=c.plans.filter(p=>p.kind!=='cancelled'&&p.keys.some(k=>p.sources.includes(k)&&!p.pins.includes(k)));
 const lengths=[c.residents.length,...plans.map(p=>p.sources.length)];
 const union=[...new Set([...c.residents,...plans.flatMap(p=>p.sources)])].sort((a,b)=>a-b);
 const evictable=union.filter(k=>c.evictable.includes(k));
 const available=c.avail-c.unallocated.length,bound=lengths.reduce((a,v)=>a+v,0),need=c.keys.length+bound,useBound=need<=available;
 return {available,bound,exact:evictable.length,union,evictable,need,useBound,lengths,excluded:c.plans.length-plans.length}
}
