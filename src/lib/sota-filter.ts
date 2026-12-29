import type {SotaRecord} from './sota-records.ts';
import {normalizeSearch} from './library-filter.ts';
export type SotaKind='all'|SotaRecord['kind'];
export type SotaFilter={query:string;kind:SotaKind};
export const emptySotaFilter:SotaFilter={query:'',kind:'all'};
export const sotaKinds:SotaKind[]=['all','open-weights','api','release'];
// Explicit, evidence-constrained alias for two hosting-qualified publisher
// labels; no fuzzy matching, no stripping arbitrary vendor/model suffixes.
const kimiAliases=new Map([
 ['kimi-k3-2-flash-first-party-api',{publisher:'Moonshot AI · 原厂 API',source:'https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart'}],
 ['kimi-k3-2-flash-api',{publisher:'Moonshot AI · OpenRouter 托管',source:'https://openrouter.ai/moonshotai/kimi-k3.2-flash'}],
]);
const exact=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
export function sotaGroupKey(record:SotaRecord){
 const alias=kimiAliases.get(record.id);
 const canonical=alias&&exact(record.model)==='kimi k3.2 flash'&&exact(record.publisher)===exact(alias.publisher)&&record.sources.some(s=>s.url===alias.source)?'Moonshot AI':record.publisher;
 return JSON.stringify([exact(canonical),exact(record.model)]);
}
export function groupSotaRecords(records:SotaRecord[]){
 const groups=new Map<string,SotaRecord[]>();
 for(const r of records){const key=sotaGroupKey(r);if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(r);}
 for(const g of groups.values())g.sort((a,b)=>a.eventDate.localeCompare(b.eventDate)||a.id.localeCompare(b.id));
 return groups;
}
export function matchesSotaName(record:{model:string;publisher:string},query:string){
 const hay=normalizeSearch(record.model+' '+record.publisher);
 return query.trim().split(/\s+/).map(normalizeSearch).every(w=>hay.includes(w));
}
export function matchesSota(record:{model:string;publisher:string;kind:string},filter:SotaFilter){
 return (filter.kind==='all'||record.kind===filter.kind)&&matchesSotaName(record,filter.query);
}
export function readSotaFilter(params:URLSearchParams):SotaFilter{
 const kind=params.get('kind') as SotaKind;
 return {query:params.get('query')||'',kind:sotaKinds.includes(kind)?kind:'all'};
}
export function writeSotaFilter(url:URL,filter:SotaFilter,clearRecordHash=false):URL{
 const next=new URL(url);
 filter.query.trim()?next.searchParams.set('query',filter.query.trim()):next.searchParams.delete('query');
 filter.kind!=='all'?next.searchParams.set('kind',filter.kind):next.searchParams.delete('kind');
 if(clearRecordHash)next.hash='';
 return next;
}
