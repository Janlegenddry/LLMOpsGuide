import {scenarios} from './stability-evidence-map.mjs';
import {fieldPaths} from './field-guide.ts';
import {fieldCategoryFor,findFieldPaths,fieldCategories,type FieldCategory} from './field-route-discovery.ts';
const normal=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
export const scenarioCategories=fieldCategories;
export const scenarioCompactLimit=6;
export function findStabilityScenarios(query:string,category:FieldCategory='all'){
 const raw=query.normalize('NFKC').trim().split(/\s+/u).filter(w=>normal(w));
 const tokens=raw.map(w=>({word:normal(w),routes:new Set(findFieldPaths(fieldPaths,w).map(p=>p.id))}));
 return scenarios.filter(s=>{
  if(category!=='all'&&fieldCategoryFor(s.route)!==category)return false;
  const fields=[s.id,s.label,s.signal,s.example,s.route,s.report,...s.requirements.flat()].map(normal);
  return tokens.every(({word,routes})=>routes.has(s.route)||fields.some(value=>value.includes(word)));
 });
}
export function compactStabilityScenarios(matches:typeof scenarios,{selected='ready',expanded=false,defaultBrowse=false}:{selected?:string;expanded?:boolean;defaultBrowse?:boolean}={}){
 if(expanded||matches.length<=scenarioCompactLimit)return matches;
 // Default browse includes orientation cases, two newest substantive additions, and RSI.
 const recommended=new Set(matches.slice(0,3).concat(matches.slice(-3)).map(x=>x.id));
 let shown=defaultBrowse?matches.filter(s=>recommended.has(s.id)):matches.slice(0,scenarioCompactLimit);
 if(matches.some(s=>s.id===selected)&&!shown.some(s=>s.id===selected))shown=[...shown.slice(0,scenarioCompactLimit-1),matches.find(s=>s.id===selected)!];
 const visible=new Set(shown.map(s=>s.id));
 return matches.filter(s=>visible.has(s.id));
}
