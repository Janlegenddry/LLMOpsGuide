import {parseRadarQuery,radarSourceMatches,type SourceIndex} from './radar-filter.ts';
/** A source lookup must be intentional. Bare decimal queries (e.g. 2027,
 * 1024 or 910) remain ordinary library searches, not guessed PR IDs. */
export function explicitSourceQuery(raw:string){
 const value=raw.trim(),q=parseRadarQuery(value);
 if(q.type==='text'||q.type==='short-number'||/^\d+$/.test(value))return null;
 return q;
}
export function matchRadarCatalog<T extends {href:string;description:string;section:string}>(catalog:T[],index:SourceIndex,raw:string){
 const parsed=explicitSourceQuery(raw);
 if(!parsed)return [];
 const byPath=new Map(index.records.map(r=>[r.id,r.sources]));
 return catalog.flatMap(entry=>{
  const match=entry.href.match(/\/radar\/([^/]+)\/$/);
  if(!match)return [];
  const sources=radarSourceMatches(byPath.get(match[1])||[],parsed);
  if(!sources.length)return [];
  return [{...entry,evidence:'来源匹配：'+sources[0].title+(sources.length>1?`（另 ${sources.length-1} 条来源）`:'')+' · '+entry.description}];
 });
}
