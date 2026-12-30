// Public content changes, not crawl timestamps. The Git ledger makes older
// source dates visible on the day the material actually enters this library.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {scenes} from './harnessworld-scenes.mjs';
import {siteToolRegistryPath,parseSiteTools,validateSiteTools,siteToolDigest} from './site-tool-registry.mjs';
export const updateCategories = [
 ['sota','SOTA 模型','/sota/'],['radar','AI Infra 解读','/radar/'],
 ['aihot','AIHOT 热点','/aihot/'],['creators','AI 博主精选','/creators/'],
 ['harness','Harness 工程','/harness/'],['animations','推理动画与实验','/labs/'],
 ['books','白皮书与专题','/knowledge/'],['jobs','社招岗位','/jobs/'],
 ['events','活动与回放','/events/'],['sites','Infra 网站','/infra-sites/']
];
const specs={
 'sota.json': ['sota',r=>r.model+' · '+({'release':'发布','api':'API 上线','open-weights':'权重开放'}[r.kind]||r.kind),r=>'/sota/#'+r.id,r=>r.eventDate],
 'radar.json':['radar',r=>r.title,r=>'/radar/'+r.id+'/',r=>r.publishedAt],
 'aihot.json':['aihot',r=>r.title,r=>'/aihot/#'+r.id,r=>aihotSourceDate(r)],
 'creators.json':['creators',r=>r.title,r=>'/creators/#'+r.id,r=>r.date],
 'harness.json':['harness',r=>r.title,r=>'/harness/#'+r.id,r=>r.date],
 'jobs.json':['jobs',r=>r.company+' · '+r.title,r=>'/jobs/#'+r.id,r=>r.postedAt],
 'events.json':['events',r=>r.title,r=>'/events/#'+r.id,r=>r.startDate],
 'infra-sites.json':['sites',r=>r.title,r=>'/infra-sites/#'+r.id,()=>null],
 'knowledge.json':['books',r=>r.title,r=>r.readUrl||'/knowledge/',r=>r.publishedAt],
 'site-tools.json':['animations',r=>r.title,r=>r.href,()=>null],
 'animation-references.json':['animations',r=>r.title,r=>sceneById.get(r.id)?'/labs/harnessworld/'+sceneById.get(r.id).slug+'/':'/labs/#external-animations',r=>r.publishedAt],
};
const sceneById=new Map(scenes.map(s=>[s.id,s])), sceneBySlug=new Map(scenes.map(s=>[s.slug,s]));
const bookSpec=['books',r=>r.title,r=>'/knowledge/'+r.id+'/',r=>r.publishedAt];
const ignored=new Set(['verifiedAt','reviewedAt','updatedAt','checkedAt','accessedAt','preparedAt','statusNote','refreshNote']);
function meaningful(value,category){
 if(Array.isArray(value))return value.map(v=>meaningful(v,category));
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>!ignored.has(k)&&!(category==='creators'&&k==='kind')).map(k=>[k,meaningful(value[k],category)]));
 return value;
}
// Related reading and topic classification are navigation; edits alone do not announce a technical
// report revision. A new ID or a changed summary, evidence or report still appears.
export const significantDigest=(r,category)=>{
 const content=category==='radar'?Object.fromEntries(Object.entries(r).filter(([key])=>key!=='related'&&key!=='topics')):category==='aihot'?Object.fromEntries(Object.entries(r).filter(([key])=>key!=='related'&&key!=='sameEvent')):r;
 return JSON.stringify(meaningful(content,category));
};
export function beijingDay(iso){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));}
// Earliest verified original X post day, not the local firstSeen day.
export function aihotSourceDate(record){
 const dates=(Array.isArray(record.posts)?record.posts:[]).filter(p=>typeof p.publishedAt==='string'&&Number.isFinite(Date.parse(p.publishedAt))).map(p=>beijingDay(p.publishedAt)).sort();
 return dates[0]||null;
}
const rowKey=(category,id)=>category+':'+id;
function specFor(path){
 if(path.startsWith('src/content/whitepapers/')&&path.endsWith('.json'))return bookSpec;
 if(path.startsWith('src/content/'))return specs[path.slice('src/content/'.length)];
}
function extract(path,raw){
 const spec=specFor(path);if(!spec||!raw)return [];
 const d=JSON.parse(raw), records=path===siteToolRegistryPath?parseSiteTools(raw):path.startsWith('src/content/whitepapers/')?[d]:Array.isArray(d)?d:d.records||[];
 const [category,title,href,sourceDate]=spec;
 return records.filter(r=>r.id&&r.publicationApproved!==false&&r.containsPrivateData!==true&&r.visibility!=='private').map(r=>({
  key:rowKey(category,r.id),id:r.id,category,title:title(r),href:href(r),sourceDate:sourceDate(r)||null,digest:path===siteToolRegistryPath?siteToolDigest(r):significantDigest(r,category)
 }));
}
export function recordChanges(before,after){
 const old=new Map(before.map(r=>[r.key,r]));
 return after.flatMap(r=>!old.has(r.key)?[{...r,change:'new'}]:old.get(r.key).digest!==r.digest?[{...r,change:'updated'}]:[]);
}
export function mergeDaily(rows,change,at){
 const day=beijingDay(at), key=day+':'+change.key, old=rows.get(key);
 rows.set(key,{...change,day,at,change:old?.change==='new'?'new':change.change});
}
const paths=['src/content','public/media/harnessworld'];
const labRegistryPath='src/content/interactive-labs.json';
const labPage=id=>'src/pages/labs/'+id+'/index.astro';
const labModel=id=>'src/lib/'+id+'-lab.ts';
const labController=id=>'src/scripts/'+id+'-lab.ts';
function registeredLabs(raw){
 if(!raw)return [];
 const d=JSON.parse(raw);
 if(d.schemaVersion!==1||!Array.isArray(d.records))throw Error('Invalid interactive labs ledger');
 const ids=new Set();
 for(const r of d.records){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)||ids.has(r.id)||typeof r.title!=='string'||!r.title.trim()||!(r.modelBoundary===null||typeof r.modelBoundary==='string'&&r.modelBoundary.trim())||!Number.isInteger(r.semanticRevision)||r.semanticRevision<1)throw Error('Invalid interactive lab registration');
  ids.add(r.id);
 }
 return d.records;
}
// Repository gate: a new standalone lab with its conventionally named model
// cannot ship silently without a ledger entry; the reverse is also checked.
export function verifyInteractiveLabRegistry(cwd=process.cwd()){
 const records=registeredLabs(read(labRegistryPath,cwd));
 const dirs=readdirSync(resolve(cwd,'src/pages/labs'),{withFileTypes:true});
 const actual=dirs.filter(d=>d.isDirectory()&&d.name!=='harnessworld'&&read(labPage(d.name),cwd)&&read(labModel(d.name),cwd)).map(d=>d.name).sort();
 const registered=records.map(r=>r.id).sort();
 if(JSON.stringify(actual)!==JSON.stringify(registered))throw Error('Interactive labs registry mismatch: page/model='+actual.join(',')+' registered='+registered.join(','));
 for(const r of records)modelIdentity(read(labModel(r.id),cwd),r.modelBoundary);
 return records.length;
}
function modelIdentity(raw,boundary){
 if(!boundary)return raw.trim();
 const cut=raw.indexOf(boundary);
 if(cut<0)throw Error('Missing interactive lab semantic boundary: '+boundary);
 return raw.slice(0,cut).trim();
}
// Current registry defines scope, but historical page/model existence determines
// first publication. A registry added today must never reannounce an old lab.
function labRecords(labs,get){
 const history=new Map(registeredLabs(get(labRegistryPath)).map(r=>[r.id,r]));
 return labs.flatMap(r=>{
  const page=get(labPage(r.id)),model=get(labModel(r.id));
  if(!page||!model)return [];
  const past=history.get(r.id);
  const digest=JSON.stringify([past?.semanticRevision??1,modelIdentity(model,past?past.modelBoundary:r.modelBoundary)]);
  return [{key:rowKey('animations','lab-'+r.id),id:'lab-'+r.id,category:'animations',title:r.title,href:'/labs/'+r.id+'/',sourceDate:null,digest}];
 });
}
const gitRaw=(args,cwd)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:96*1024*1024,stdio:['ignore','pipe','pipe']});
const git=(args,cwd)=>gitRaw(args,cwd).trim();
const exists=(path,revision,cwd)=>{
 try{return git(['show',revision+':'+path],cwd);}catch{return null;}
};
const read=(path,cwd)=>{try{return readFileSync(resolve(cwd,path),'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const listFiles=(cwd)=>[...Object.keys(specs).map(f=>'src/content/'+f),...readdirSync(resolve(cwd,'src/content/whitepapers')).filter(f=>f.endsWith('.json')).map(f=>'src/content/whitepapers/'+f)];
function mediaChange(path){
 const match=path.match(/^public\/media\/harnessworld\/(.+?)-(reconstructed\.mp4|poster\.webp)$/);
 if(!match)return null;
 const scene=sceneBySlug.get(match[1]);return scene?rowKey('animations',scene.id):null;
}
function recentHistory(cwd,startDay){
 // %P supplies the actual first parent, including the missing parent at a
 // shallow boundary. Avoid spawning rev-parse once for every commit.
 return git(['log','--first-parent','--since-as-filter='+startDay+'T00:00:00+08:00','--format=%H|%P|%cI'],cwd).split('\n').filter(Boolean).reverse();
}
function pendingChanges(cwd,trackedPaths){
 return [...new Set([...gitRaw(['diff','HEAD','--name-only','--no-renames','-z','--',...trackedPaths],cwd).split('\0'),...gitRaw(['ls-files','--others','--exclude-standard','-z','--',...trackedPaths],cwd).split('\0')].filter(Boolean))];
}
function changedObjects(cwd,parent,sha,trackedPaths){
 // Raw diff supplies both content-addressed blob IDs and exact path names.
 // No rename pairing: old/new paths are explicit, including deleted files.
 const fields=gitRaw(['diff','--raw','--no-abbrev','--no-renames','-z',parent,sha,'--',...trackedPaths],cwd).split('\0');
 const result=new Map();
 for(let i=0;i+1<fields.length;i+=2){
  const meta=fields[i];if(!meta)break;
  const match=meta.match(/^:[0-7]{6} [0-7]{6} ([0-9a-f]+) ([0-9a-f]+) [A-Z]$/);
  if(!match||!fields[i+1])throw Error('Unexpected Git change format in public history');
  result.set(fields[i+1],{before:match[1],after:match[2]});
 }
 return result;
}
function prepare(cwd,now){
 const startDay=beijingDay(new Date(now.getTime()-6*86400000));
 validateSiteTools(parseSiteTools(read(siteToolRegistryPath,cwd)),p=>read(p,cwd));
 const labs=registeredLabs(read(labRegistryPath,cwd));
 const labPaths=new Set([labRegistryPath,...labs.flatMap(r=>[labPage(r.id),labModel(r.id),labController(r.id)])]);
 const trackedPaths=[...paths,...labs.flatMap(r=>[labPage(r.id),labModel(r.id),labController(r.id)])];
 return {startDay,labs,labPaths,trackedPaths,commits:recentHistory(cwd,startDay),pending:pendingChanges(cwd,trackedPaths)};
}
function snapshotKey(cwd,now,prepared){
 // Scope to the semantic public feed inputs; hash actual pending bytes, not
 // only Git status or mtime. Head + first-parent sequence also invalidates
 // after a history deepen while HEAD stays unchanged. No values are exposed.
 const digest=createHash('sha256');
 // Include currently read public files even if an ignored/untracked file
 // were accidentally in the whitepaper directory: identical status alone is
 // not sufficient to guarantee identical current titles and visibility.
 const relevant=[...new Set([...listFiles(cwd),labRegistryPath,...prepared.labPaths,...prepared.pending.filter(p=>specFor(p)||prepared.labPaths.has(p)||mediaChange(p))])].sort();
 digest.update(JSON.stringify([resolve(cwd),beijingDay(now),git(['rev-parse','HEAD'],cwd),prepared.commits,relevant]));
 for(const path of relevant){
  digest.update(JSON.stringify(path));
  let bytes=null;try{bytes=readFileSync(resolve(cwd,path));}catch(e){if(e.code!=='ENOENT')throw e}
  if(bytes===null)digest.update('missing');
  else{digest.update('present');digest.update(createHash('sha256').update(bytes).digest());}
 }
 return digest.digest('hex');
}
export function getHomeUpdates({cwd=process.cwd(),now=new Date()}={}){
 return computeHomeUpdates(cwd,now,prepare(cwd,now));
}
// Static site API and HTML share one coherent publication snapshot. This is
// never a cross-process/persistent cache and is invalidated by day/history/
// pending byte identity. The fresh getHomeUpdates API remains uncached.
let buildMemo=null;
export function getBuildHomeUpdates({cwd=process.cwd(),now}={}){
 // The build wrapper freezes a unique timestamp in the environment before
 // Astro starts. Explicit clocks (tests/dev) retain their pre-existing
 // day/content memo semantics; fresh getHomeUpdates never reads this value.
 const fixed=now===undefined?process.env.LLMOPS_BUILD_SNAPSHOT_AT:null;
 if(fixed!==undefined&&fixed!==null){
  now=new Date(fixed);
  if(!Number.isFinite(now.getTime())||now.toISOString()!==fixed)throw Error('Invalid public-feed build timestamp');
 }else now=now??new Date();
 const prepared=prepare(cwd,now),key=snapshotKey(cwd,now,prepared);
 if(fixed&&buildMemo?.fixed===fixed&&buildMemo.key!==key)throw Error('Public feed changed between static page renders; retry with a stable snapshot');
 if(buildMemo?.key===key&&buildMemo.fixed===(fixed??null))return structuredClone(buildMemo.feed);
 const feed=computeHomeUpdates(cwd,now,prepared);
 // A concurrent import changing inputs must not silently cache a mixed
 // snapshot. Fail closed so the next build can use the new inputs.
 const after=prepare(cwd,now);
 if(snapshotKey(cwd,now,after)!==key)throw Error('Public feed source changed during build; retry with a stable snapshot');
 buildMemo={key,feed,fixed:fixed??null};
 return structuredClone(feed);
}
function computeHomeUpdates(cwd,now,prepared){

 const generatedAt=now.toISOString(), today=beijingDay(generatedAt);
 const {startDay,labs,labPaths,trackedPaths,commits,pending}=prepared;
 const current=new Map(),currentFiles=new Map();
 for(const path of listFiles(cwd)){const items=extract(path,read(path,cwd));currentFiles.set(path,items);for(const r of items)current.set(r.key,r);}
 for(const r of labRecords(labs,p=>read(p,cwd)))current.set(r.key,r);
 // Do not pretend that an incomplete shallow history establishes coverage.
 const rows=new Map();let coverageComplete=true;
 // One prior extracted object per changed path: bounded by source files,
 // not full history size. Adjacent changes share the same before/after blob.
 const previousByPath=new Map();
 function fromBlob(path,oid){
  if(/^0+$/.test(oid))return [];
  const prior=previousByPath.get(path);if(prior?.oid===oid)return prior.rows;
  const parsed=extract(path,git(['cat-file','blob',oid],cwd));
  previousByPath.set(path,{oid,rows:parsed});return parsed;
 }
 // Only small lab page/model/registry texts use historical path lookup;
 // cache previous revision calls within this computation.
 const labText=new Map();
 function cachedText(path,revision){
  const key=revision+'\0'+path;if(!labText.has(key))labText.set(key,exists(path,revision,cwd));return labText.get(key);
 }
 const apply=(changed,before,after,at,contentRows=(p,side)=>extract(p,(side==='before'?before:after)(p)))=>{
  // A page, its model, controller and registration may all change in one
  // commit; compare the lab once. Controller/visual-only edits intentionally
  // have no effect unless semanticRevision is advanced in the registry.
  if(labs.length&&changed.some(p=>labPaths.has(p))){
   for(const r of recordChanges(labRecords(labs,before),labRecords(labs,after)))if(current.has(r.key))mergeDaily(rows,r,at);
  }
  for(const path of new Set(changed)){
   if(specFor(path)){
    for(const r of recordChanges(contentRows(path,'before'),contentRows(path,'after')))if(current.has(r.key))mergeDaily(rows,r,at);
   }else{
    const key=mediaChange(path);if(key&&current.has(key))mergeDaily(rows,{...current.get(key),change:'updated'},at);
   }
  }
 };
 for(const line of commits){
  const [sha,parents,at]=line.split('|'),parent=parents.split(' ')[0];
  if(!parent){coverageComplete=false;continue;}
  const changes=changedObjects(cwd,parent,sha,trackedPaths);
  apply([...changes.keys()],p=>cachedText(p,parent),p=>cachedText(p,sha),at,(p,side)=>fromBlob(p,changes.get(p)[side]));
 }
 // Dispatch workflows build imported records BEFORE committing them. Include
 // the pending validated changes, instead of losing that day's update.
 apply(pending,p=>exists(p,'HEAD',cwd),p=>read(p,cwd),generatedAt,(p,side)=>side==='after'?(currentFiles.get(p)||[]):extract(p,exists(p,'HEAD',cwd)));
 const records=[...rows.values()].filter(r=>r.day>=startDay&&r.day<=today&&current.has(r.key)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.key.localeCompare(b.key)).map(r=>{
  const {digest,...visible}=r;const cur=current.get(r.key);return {...visible,title:cur.title,href:cur.href};
 });
 return {schemaVersion:1,generatedAt,today,startDay,coverageComplete,records};
}
