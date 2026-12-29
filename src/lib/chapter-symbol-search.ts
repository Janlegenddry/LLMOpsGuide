import {normalizeSearch,rankSearch} from './library-filter.ts';
import type {SearchEntry} from './chapter-search.ts';
import type {ChapterEvidenceRecord,EvidenceGroup} from './chapter-symbol-index.ts';
export type DiscoveryEntry=SearchEntry&{evidence?:string;anchorHref?:string};
const wordsFor=(query:string)=>query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
const querySymbol=(word:string)=>/[_\.]/.test(word)||/[a-z][A-Z]/.test(word);
export function evidenceWanted(query:string,scope:'all'|'chapters',chapterData:SearchEntry[]|null){
 if(!query.trim())return false;
 // Explicit chapter scope always includes source evidence; in all-knowledge
 // mode activate it for code-like searches or if chapter metadata has no hit.
 return scope==='chapters'||query.trim().split(/\s+/).some(querySymbol)||(chapterData!==null&&rankSearch(chapterData,query).length===0);
}
export function matchChapterEvidence(chapters:SearchEntry[],records:ChapterEvidenceRecord[],query:string):DiscoveryEntry[]{
 const words=wordsFor(query);if(!words.length)return [];
 const byHref=new Map(chapters.map(c=>[c.href,c])),matches:{entry:DiscoveryEntry;score:number;ordinal:number}[]=[];
 for(const record of records){
  const item=byHref.get(record.href);if(!item)continue;
  const meta=normalizeSearch(item.search);
  let best:{group:EvidenceGroup;terms:string[];score:number}|null=null;
  for(const group of record.groups){
   const heading=normalizeSearch(group.label),terms=group.terms.map(t=>({raw:t,norm:normalizeSearch(t)}));
   const found=terms.filter(t=>words.some(w=>t.norm.includes(w))).map(t=>t.raw);
   if(!words.every(w=>meta.includes(w)||heading.includes(w)||terms.some(t=>t.norm.includes(w))))continue;
   // A source hit must actually occur in this group, and must explain at
   // least one query term not already covered by chapter metadata when possible.
   if(!found.length&&!words.some(w=>heading.includes(w)))continue;
   const exact=words.filter(w=>terms.some(t=>t.norm===w)).length;
   const newWords=words.filter(w=>!meta.includes(w)&&(heading.includes(w)||terms.some(t=>t.norm.includes(w)))).length;
   const score=exact*5+newWords*3+(normalizeSearch(group.label)===normalizeSearch(query)?3:0)+Math.min(found.length,2);
   if(!best||score>best.score)best={group,terms:found.sort((a,b)=>Number(words.includes(normalizeSearch(b)))-Number(words.includes(normalizeSearch(a)))),score};
  }
  if(best){
   const terms=best.terms.slice(0,3);
   const evidence=(terms.length?'原文符号：'+terms.join(' · ')+'；':'')+'小节：'+best.group.label;
   matches.push({entry:{...item,evidence,anchorHref:item.href+'#'+encodeURIComponent(best.group.anchor)},score:best.score,ordinal:matches.length});
  }
 }
 return matches.sort((a,b)=>b.score-a.score||a.ordinal-b.ordinal).map(r=>r.entry);
}
export function mergeDiscovery(top:SearchEntry[],chapters:SearchEntry[],evidence:DiscoveryEntry[],query:string):DiscoveryEntry[]{
 const matched=rankSearch([...top,...chapters],query);
 const proof=new Map(evidence.map(r=>[r.href,r]));
 // Existing exact/title/lead matches stay ahead of symbol-only matches.
 // Only source-only results navigate directly to the exact subsection.
 const seen=new Set<string>();
 const result:DiscoveryEntry[]=matched.map(r=>{seen.add(r.href);const hit=proof.get(r.href);return hit?{...r,evidence:hit.evidence}:r});
 for(const r of evidence)if(!seen.has(r.href)){seen.add(r.href);result.push({...r,href:r.anchorHref||r.href});}
 return result;
}
