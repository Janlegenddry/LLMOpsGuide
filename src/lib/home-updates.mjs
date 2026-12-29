// Public content changes, not crawl timestamps. The Git ledger makes older
// source dates visible on the day the material actually enters this library.
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {scenes} from './harnessworld-scenes.mjs';
export const updateCategories = [
 ['sota','SOTA 模型','/sota/'],['radar','AI Infra 解读','/radar/'],
 ['aihot','AIHOT 热点','/aihot/'],['creators','AI 博主精选','/creators/'],
 ['harness','Harness 工程','/harness/'],['animations','推理动画','/labs/#external-animations'],
 ['books','白皮书与专题','/knowledge/'],['jobs','社招岗位','/jobs/'],
 ['events','活动与回放','/events/'],['sites','Infra 网站','/infra-sites/']
];
const specs={
 'sota.json': ['sota',r=>r.model+' · '+({'release':'发布','api':'API 上线','open-weights':'权重开放'}[r.kind]||r.kind),r=>'/sota/#'+r.id,r=>r.eventDate],
 'radar.json':['radar',r=>r.title,r=>'/radar/'+r.id+'/',r=>r.publishedAt],
 'aihot.json':['aihot',r=>r.title,r=>'/aihot/#'+r.id,r=>r.firstSeen],
 'creators.json':['creators',r=>r.title,r=>'/creators/#'+r.id,r=>r.date],
 'harness.json':['harness',r=>r.title,r=>'/harness/#'+r.id,r=>r.date],
 'jobs.json':['jobs',r=>r.company+' · '+r.title,r=>'/jobs/#'+r.id,r=>r.postedAt],
 'events.json':['events',r=>r.title,r=>'/events/#'+r.id,r=>r.startDate],
 'infra-sites.json':['sites',r=>r.title,r=>'/infra-sites/#'+r.id,()=>null],
 'knowledge.json':['books',r=>r.title,r=>r.readUrl||'/knowledge/',r=>r.publishedAt],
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
// Related reading is a navigation field; edits alone do not announce a technical
// report revision. A new ID or a changed summary, evidence or report still appears.
export const significantDigest=(r,category)=>{
 const content=category==='radar'?Object.fromEntries(Object.entries(r).filter(([key])=>key!=='related')):r;
 return JSON.stringify(meaningful(content,category));
};
export function beijingDay(iso){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));}
const rowKey=(category,id)=>category+':'+id;
function specFor(path){
 if(path.startsWith('src/content/whitepapers/')&&path.endsWith('.json'))return bookSpec;
 if(path.startsWith('src/content/'))return specs[path.slice('src/content/'.length)];
}
function extract(path,raw){
 const spec=specFor(path);if(!spec||!raw)return [];
 const d=JSON.parse(raw), records=path.startsWith('src/content/whitepapers/')?[d]:Array.isArray(d)?d:d.records||[];
 const [category,title,href,sourceDate]=spec;
 return records.filter(r=>r.id&&r.publicationApproved!==false&&r.containsPrivateData!==true&&r.visibility!=='private').map(r=>({
  key:rowKey(category,r.id),id:r.id,category,title:title(r),href:href(r),sourceDate:sourceDate(r)||null,digest:significantDigest(r,category)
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
const git=(args,cwd)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:96*1024*1024,stdio:['ignore','pipe','pipe']}).trim();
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
export function getHomeUpdates({cwd=process.cwd(),now=new Date()}={}){
 const generatedAt=now.toISOString(), today=beijingDay(generatedAt);
 const startDate=new Date(now.getTime()-6*86400000), startDay=beijingDay(startDate);
 const current=new Map();for(const path of listFiles(cwd))for(const r of extract(path,read(path,cwd)))current.set(r.key,r);
 // Do not pretend that an incomplete shallow history establishes coverage.
 const commits=git(['log','--first-parent','--since-as-filter='+startDay+'T00:00:00+08:00','--format=%H|%cI'],cwd).split('\n').filter(Boolean).reverse();
 const rows=new Map();let coverageComplete=true;
 const apply=(changed,before,after,at)=>{
  for(const path of new Set(changed)){
   if(specFor(path)){
    for(const r of recordChanges(extract(path,before(path)),extract(path,after(path))))if(current.has(r.key))mergeDaily(rows,r,at);
   }else{
    const key=mediaChange(path);if(key&&current.has(key))mergeDaily(rows,{...current.get(key),change:'updated'},at);
   }
  }
 };
 for(const line of commits){
  const [sha,at]=line.split('|');let parent;
  try{parent=git(['rev-parse',sha+'^'],cwd);}catch{coverageComplete=false;continue;}
  const changed=git(['diff','--name-only',parent,sha,'--',...paths],cwd).split('\n').filter(Boolean);
  apply(changed,p=>exists(p,parent,cwd),p=>exists(p,sha,cwd),at);
 }
 // Dispatch workflows build imported records BEFORE committing them. Include
 // the pending validated changes, instead of losing that day's update.
 const pending=[...git(['diff','HEAD','--name-only','--',...paths],cwd).split('\n'),...git(['ls-files','--others','--exclude-standard','--',...paths],cwd).split('\n')].filter(Boolean);
 apply(pending,p=>exists(p,'HEAD',cwd),p=>read(p,cwd),generatedAt);
 const records=[...rows.values()].filter(r=>r.day>=startDay&&r.day<=today&&current.has(r.key)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.key.localeCompare(b.key)).map(r=>{
  const {digest,...visible}=r;const cur=current.get(r.key);return {...visible,title:cur.title,href:cur.href};
 });
 return {schemaVersion:1,generatedAt,today,startDay,coverageComplete,records};
}
