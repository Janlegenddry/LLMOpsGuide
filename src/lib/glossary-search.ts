export type GlossaryEntry={id:string;term:string;aliases:string[];category:string;definition:string;href:string};
export const normalizeTerm=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().replace(/\s+|[_/\-]/g,'').replaceAll('时延','延迟');
type TermNames = {term:string;aliases:string[]};
const exactTerm = <T extends TermNames>(entries:T[], value:string) => entries.filter(e=>[e.term,...e.aliases].some(n=>normalizeTerm(n)===normalizeTerm(value)));
/** Interpret a short explicit comparison only when every component is a
 * unique declared term. Keep existing exact aliases (K/V, P/D 分离)
 * and unknown code/path expressions literal. */
export function glossaryComparison<T extends TermNames>(entries:T[],query:string):{terms:T[];query:string}|null {
 const parts=query.normalize('NFKC').trim().split(/\s*[/、]\s*/);
 if(parts.length<2||parts.length>4||parts.some(p=>!p)||exactTerm(entries,query).length)return null;
 const terms:T[]=[];
 for(const part of parts){const matches=exactTerm(entries,part);if(matches.length!==1)return null;terms.push(matches[0]);}
 return new Set(terms).size===terms.length?{terms,query:parts.join(' ')}:null;
}
/** Match terms and declared aliases, not arbitrary prose. Exact acronym/alias
 * matches suppress substring collisions (TP is not TPOT). Otherwise prefix,
 * then substring matches; no invented synonyms or fuzzy matches. */
export function matchGlossary<T extends {term:string;aliases:string[]}>(entries:T[],query:string):T[]{
 const q=normalizeTerm(query.trim());if(!q)return [];
 const comparison=glossaryComparison(entries,query);if(comparison)return comparison.terms;
 const ranked=entries.flatMap((e,i)=>{
  const names=[e.term,...e.aliases].map(normalizeTerm);const score=names.includes(q)?3:q.length>=2&&names.some(n=>n.startsWith(q))?2:q.length>=2&&names.some(n=>n.includes(q))?1:0;
  return score?[{e,i,score}]:[];
 });
 const exact=ranked.some(x=>x.score===3);return ranked.filter(x=>!exact||x.score===3).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.e);
}

// The lightweight preview is an independent fetch. Reject partial/invalid
// payloads before matching or populating anchors; the catalogue still works.
export function parseGlossaryPreview(payload:unknown,glossaryPath:string):GlossaryEntry[]{
 if(!payload||typeof payload!=='object'||!glossaryPath.startsWith('/')||!glossaryPath.endsWith('/'))throw Error('index format');
 const data=payload as {schemaVersion?:unknown;terms?:unknown};
 if(data.schemaVersion!==1||!Array.isArray(data.terms)||!data.terms.length)throw Error('index format');
 const seen=new Set<string>();
 for(const term of data.terms){
  if(!term||typeof term!=='object'||typeof term.id!=='string'||! /^[a-z]+(?:-[a-z]+)*$/.test(term.id)||seen.has(term.id)||
   !['term','category','definition'].every(k=>typeof term[k]==='string'&&term[k].trim())||
   !Array.isArray(term.aliases)||!term.aliases.length||!term.aliases.every((a:unknown)=>typeof a==='string'&&a.trim())||
   term.href!==glossaryPath+'#'+term.id)throw Error('index format');
  seen.add(term.id);
 }
 return data.terms as GlossaryEntry[];
}
