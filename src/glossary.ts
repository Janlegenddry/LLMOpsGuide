import raw from './content/glossary.json';
import {knowledgeHref} from './lib/library-taxonomy';
import type {GlossaryEntry} from './lib/glossary-search';
export type GlossaryRecord=Omit<GlossaryEntry,'href'>&{caution:string;links:{title:string;href:string;kind:'internal'|'external'}[]};
export function validateGlossary(records:GlossaryRecord[]){
 const seen=new Set<string>();for(const r of records){
  if(!/^[a-z]+(?:-[a-z]+)*$/.test(r.id)||seen.has(r.id)||!r.term.trim()||!r.definition.trim()||!r.caution.trim()||!r.category.trim()||!r.aliases.length||r.aliases.some(a=>!a.trim()))throw Error('Invalid glossary record');
  seen.add(r.id);if(!r.links.some(l=>l.kind==='internal')||!r.links.some(l=>l.kind==='external'))throw Error('Glossary needs both learning and source links');
  for(const l of r.links){if(!l.title.trim()||!(l.kind==='internal'?l.href.startsWith('/')&&!l.href.startsWith('//')&&!l.href.includes('\\'):l.kind==='external'&&l.href.startsWith('https://')&&!new URL(l.href).username&&!new URL(l.href).password))throw Error('Invalid glossary link');}
 }
 return records;
}
export const glossary=validateGlossary(raw as GlossaryRecord[]);
export const glossaryCategories=[...new Set(glossary.map(r=>r.category))];
export function glossaryLookup(base:string):GlossaryEntry[]{
 return glossary.map(({id,term,aliases,category,definition})=>({id,term,aliases,category,definition,href:knowledgeHref('/glossary/#'+id,base)}));
}
