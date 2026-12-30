import{readFileSync}from'node:fs';import{resolve}from'node:path';
export const siteToolRegistryPath='src/content/site-tools.json';
export function parseSiteTools(raw){
 if(raw===null||raw===undefined)return [];
 const d=JSON.parse(raw);
 if(d.schemaVersion!==1||!Array.isArray(d.records))throw Error('Invalid site tool registry');
 const ids=new Set(),hrefs=new Set(),names=new Set(),list=x=>Array.isArray(x)&&x.length>0&&x.every(v=>typeof v==='string'&&v.trim());
 for(const r of d.records){
  if(!r||!/^site-tool-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)||ids.has(r.id)||!/^\/(roadmap|infrastructure)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(r.href)||hrefs.has(r.href)||!/^src\/lib\/[a-z0-9]+(?:-[a-z0-9]+)*\.mjs$/.test(r.model)||names.has(r.model)||!['学习路线','基础设施'].includes(r.section)||typeof r.title!=='string'||!r.title.trim()||typeof r.summary!=='string'||!r.summary.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(r.updatedAt)||!Number.isInteger(r.semanticRevision)||r.semanticRevision<1||!list(r.topics)||!list(r.keywords))throw Error('Invalid site tool: '+String(r?.id));
  ids.add(r.id);hrefs.add(r.href);names.add(r.model);
 }
 return d.records;
}
export function pagePath(r){return 'src/pages'+r.href.slice(0,-1)+'.astro'}
export function validateSiteTools(records,read){
 for(const r of records){if(!read(pagePath(r))||!read(r.model))throw Error('Incomplete site tool registration: '+r.id)}
 return records.length;
}
export const siteToolDigest=r=>JSON.stringify([r.id,r.semanticRevision]);
export function verifySiteToolRegistry(cwd=process.cwd()){
 const read=p=>{try{return readFileSync(resolve(cwd,p),'utf8')}catch(e){if(e.code==='ENOENT')return null;throw e}};
 return validateSiteTools(parseSiteTools(read(siteToolRegistryPath)),read);
}
