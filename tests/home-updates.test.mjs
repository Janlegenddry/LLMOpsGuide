import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,utimesSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {beijingDay,recordChanges,mergeDaily,significantDigest,getHomeUpdates,getBuildHomeUpdates,verifyInteractiveLabRegistry} from '../src/lib/home-updates.mjs';
test('Beijing date boundary and same-day new plus update are not counted twice',()=>{
 assert.equal(beijingDay('2026-12-27T16:00:00Z'),'2026-12-28');
 assert.equal(beijingDay('2026-12-27T15:59:59Z'),'2026-12-27');
 const rows=new Map();
 mergeDaily(rows,{key:'sota:a',change:'new'},'2026-12-27T17:30:00Z');
 mergeDaily(rows,{key:'sota:a',change:'updated'},'2026-12-28T02:30:00Z');
 assert.equal(rows.size,1);assert.equal([...rows.values()][0].change,'new');
});
test('routine checks do not masquerade as additions; substantive changes remain updates',()=>{
 const r={id:'a',summary:'test',verifiedAt:'2026-12-27',status:'open',sources:[{url:'https://example.org',accessedAt:'2026-12-27'}]};
 const same={...r,verifiedAt:'2026-12-28',sources:[{...r.sources[0],accessedAt:'2026-12-28'}]};
 const row=x=>({key:'jobs:a',digest:significantDigest(x,'jobs')});
 assert.deepEqual(recordChanges([row(r)],[row(same)]),[]);
 assert.equal(recordChanges([row(r)],[row({...same,status:'closed'})])[0].change,'updated');
 assert.equal(recordChanges([],[row(r)])[0].change,'new');
});
test('curated Radar navigation does not bury real technical updates in the daily feed',()=>{
 const r={id:'a',title:'Report',summary:'Original',topics:['vLLM'],related:[],report:{version:1,sections:[]}};
 const crosslinked={...r,related:[{title:'Counterexample',path:'/radar/b/'}]};
 const row=x=>({key:'radar:a',digest:significantDigest(x,'radar')});
 assert.deepEqual(recordChanges([row(r)],[row(crosslinked)]),[]);
 assert.deepEqual(recordChanges([row(r)],[row({...crosslinked,topics:['vLLM','推理 RSI']})]),[]);
 assert.equal(recordChanges([],[row(crosslinked)])[0].change,'new');
 assert.equal(recordChanges([row(r)],[row({...crosslinked,summary:'New finding'})])[0].change,'updated');
 assert.equal(recordChanges([row(r)],[row({...crosslinked,report:{version:1,sections:[{id:'new',title:'Evidence'}]}})])[0].change,'updated');
});
test('history and pre-commit dispatch both populate the daily feed, using actual submission day rather than old source date',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'home-feed-'));
 const git=(args,at)=>execFileSync('git',args,{cwd,stdio:'pipe',env:{...process.env,...(at?{GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at}:{})}});
 const put=(file,value)=>writeFileSync(join(cwd,'src/content',file),JSON.stringify(value));
 const commit=(at)=>{git(['add','.']);git(['commit','-m','fixture'],at)};
 try{
  mkdirSync(join(cwd,'src/content/whitepapers'),{recursive:true});git(['init']);git(['config','user.email','fixture@example.org']);git(['config','user.name','fixture']);
  put('sota.json',[]);put('jobs.json',[{id:'job',title:'Existing role',company:'Company',verifiedAt:'2026-12-21',status:'open'}]);commit('2026-12-20T12:00:00+08:00');
  put('sota.json',[{id:'older-weights',model:'Older model',kind:'open-weights',eventDate:'2026-12-23',verifiedAt:'2026-12-28',summary:'Verified'}]);
  put('jobs.json',[{id:'job',title:'Existing role',company:'Company',verifiedAt:'2026-12-28',status:'open'}]);commit('2026-12-28T01:38:00+08:00');
  put('radar.json',[{id:'pending-report',title:'Imported before commit',publishedAt:'2026-12-26',visibility:'public',containsPrivateData:false}]);
  const f=getHomeUpdates({cwd,now:new Date('2026-12-28T03:10:00Z')});
  assert.deepEqual(f.records.map(r=>r.id),['pending-report','older-weights']);
  assert.ok(f.records.every(r=>r.day==='2026-12-28'));
  const m=f.records.find(r=>r.id==='older-weights');assert.equal(m.sourceDate,'2026-12-23');assert.equal(m.title,'Older model · 权重开放');assert.equal(m.href,'/sota/#older-weights');assert.equal(m.change,'new');
  assert.equal(f.coverageComplete,true);
 }finally{rmSync(cwd,{recursive:true,force:true})}
});
test('registered labs recover original Beijing publication, coalesce model/page/controller edits, ignore cosmetic changes and include pending complete labs',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'home-labs-'));
 const git=(args,at)=>execFileSync('git',args,{cwd,stdio:'pipe',env:{...process.env,...(at?{GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at}:{})}});
 const put=(path,value)=>{const full=join(cwd,path);mkdirSync(full.slice(0,full.lastIndexOf('/')),{recursive:true});writeFileSync(full,value)};
 const commit=(at)=>{git(['add','.']);git(['commit','-m','fixture'],at)};
 const page=(id,html='<h1>Test</h1>')=>put('src/pages/labs/'+id+'/index.astro',html);
 const model=(id,logic='export const result=1;',visual='const renderer=1;')=>put('src/lib/'+id+'-lab.ts',logic+'\n'+visual);
 const ctl=(id,content='controller')=>put('src/scripts/'+id+'-lab.ts',content);
 const reg=(rev=1)=>put('src/content/interactive-labs.json',JSON.stringify({schemaVersion:1,records:['agent-routing','kv-identity','stream-gate','old-lesson'].map(id=>({id,title:id,modelBoundary:'const renderer=',semanticRevision:id==='kv-identity'?rev:1}))}));
 try{
  mkdirSync(join(cwd,'src/content/whitepapers'),{recursive:true});git(['init']);git(['config','user.email','fixture@example.org']);git(['config','user.name','fixture']);
  put('src/content/sota.json','[]');page('old-lesson');model('old-lesson');page('unregistered');model('unregistered');commit('2026-12-20T12:00:00+08:00');
  page('agent-routing');model('agent-routing');ctl('agent-routing');commit('2026-12-29T23:53:04+08:00');
  page('kv-identity');model('kv-identity');ctl('kv-identity');commit('2026-12-30T00:11:29+08:00');
  // Adoption of the ledger + unrelated visual/navigation/controller changes.
  reg();page('agent-routing','<h1>Cosmetic rename</h1>');model('agent-routing','export const result=1;','const renderer=2;');ctl('agent-routing','view animation');commit('2026-12-30T00:15:00+08:00');
  let f=getHomeUpdates({cwd,now:new Date('2026-12-30T00:16:00+08:00')});
  let labs=f.records.filter(r=>r.id.startsWith('lab-'));
  assert.deepEqual(labs.map(r=>[r.id,r.day,r.change]),[['lab-kv-identity','2026-12-30','new'],['lab-agent-routing','2026-12-29','new']]);
  // New and substantive update to same lab on same day stays new, even when
  // model and source/controller evidence both change.
  model('kv-identity','export const result=2;');ctl('kv-identity','new mechanism controller');reg(2);page('kv-identity','<h1>New proof</h1>');commit('2026-12-30T00:20:00+08:00');
  page('stream-gate');f=getHomeUpdates({cwd,now:new Date('2026-12-30T00:21:00+08:00')});assert.equal(f.records.some(r=>r.id==='lab-stream-gate'),false);
  model('stream-gate');ctl('stream-gate');
  f=getHomeUpdates({cwd,now:new Date('2026-12-30T00:21:00+08:00')});labs=f.records.filter(r=>r.id.startsWith('lab-'));
  assert.deepEqual(labs.map(r=>[r.id,r.day,r.change]),[['lab-stream-gate','2026-12-30','new'],['lab-kv-identity','2026-12-30','new'],['lab-agent-routing','2026-12-29','new']]);
  assert.equal(labs[0].href,'/labs/stream-gate/');assert.equal(labs[0].sourceDate,null);
  commit('2026-12-30T00:22:00+08:00');
  // Next day, only a change to model semantics is reportable.
  model('agent-routing','export const result=3;');ctl('agent-routing','another actual mechanism');commit('2026-12-31T00:01:00+08:00');
  f=getHomeUpdates({cwd,now:new Date('2026-12-31T00:02:00+08:00')});assert.deepEqual(f.records.filter(r=>r.day==='2026-12-31').map(r=>[r.id,r.change]),[['lab-agent-routing','updated']]);
  // Semantic page/controller teaching update is explicitly recorded, with no code-model change.
  reg(3);page('kv-identity','<h1>Revised counterexample</h1>');
  f=getHomeUpdates({cwd,now:new Date('2026-12-31T00:03:00+08:00')});assert.deepEqual(f.records.filter(r=>r.day==='2026-12-31').map(r=>[r.id,r.change]),[['lab-kv-identity','updated'],['lab-agent-routing','updated']]);
 }finally{rmSync(cwd,{recursive:true,force:true})}
});

test('every standalone repository lab with its teaching model has exactly one valid registry entry',()=>{assert.ok(verifyInteractiveLabRegistry()>0);});

test('build snapshot is coherent, invalidated by pending bytes, commit and Beijing day, and refresh remains uncached',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'home-memo-'));
 const git=(args,at)=>execFileSync('git',args,{cwd,stdio:'pipe',env:{...process.env,...(at?{GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at}:{})}});
 const path=join(cwd,'src/content/radar.json');
 const put=summary=>writeFileSync(path,JSON.stringify([{id:'r',title:'Report',summary,publishedAt:'2026-12-28',visibility:'public',containsPrivateData:false}]));
 try{
  mkdirSync(join(cwd,'src/content/whitepapers'),{recursive:true});git(['init']);git(['config','user.email','fixture@example.org']);git(['config','user.name','fixture']);put('old');git(['add','.']);git(['commit','-m','root'],'2026-12-20T12:00:00+08:00');
  put('new');git(['add','.']);git(['commit','-m','update'],'2026-12-29T23:00:00+08:00');
  const now=new Date('2026-12-30T00:01:00+08:00'),later=new Date('2026-12-30T00:02:00+08:00');
  const first=getBuildHomeUpdates({cwd,now});assert.deepEqual(first,getHomeUpdates({cwd,now}));
  assert.deepEqual(getBuildHomeUpdates({cwd,now:later}),first);assert.equal(getHomeUpdates({cwd,now:later}).generatedAt,later.toISOString());
  // Same length and deliberately identical mtime: cache keys depend on bytes.
  const stamp=new Date('2026-12-30T00:00:00+08:00');put('one');utimesSync(path,stamp,stamp);
  const second=getBuildHomeUpdates({cwd,now:later});assert.equal(second.records[0].day,'2026-12-30');assert.deepEqual(second,getHomeUpdates({cwd,now:later}));
  put('two');utimesSync(path,stamp,stamp);const thirdNow=new Date('2026-12-30T00:03:00+08:00'),third=getBuildHomeUpdates({cwd,now:thirdNow});assert.equal(third.generatedAt,thirdNow.toISOString());assert.deepEqual(third,getHomeUpdates({cwd,now:thirdNow}));
  git(['add','.']);git(['commit','-m','update'],'2026-12-30T00:04:00+08:00');const committedNow=new Date('2026-12-30T00:05:00+08:00');assert.deepEqual(getBuildHomeUpdates({cwd,now:committedNow}),getHomeUpdates({cwd,now:committedNow}));
  const tomorrow=new Date('2026-12-31T00:01:00+08:00');assert.equal(getBuildHomeUpdates({cwd,now:tomorrow}).today,'2026-12-31');
 }finally{rmSync(cwd,{recursive:true,force:true})}
});
test('shallow coverage and same-HEAD history deepening invalidate the build snapshot',()=>{
 const root=mkdtempSync(join(tmpdir(),'home-shallow-')),source=join(root,'source'),clone=join(root,'clone');
 const git=(cwd,args,at)=>execFileSync('git',args,{cwd,stdio:'pipe',env:{...process.env,...(at?{GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at}:{})}});
 try{
  mkdirSync(join(source,'src/content/whitepapers'),{recursive:true});git(source,['init']);git(source,['config','user.email','fixture@example.org']);git(source,['config','user.name','fixture']);
  const file=join(source,'src/content/radar.json');writeFileSync(file,'[]');git(source,['add','.']);git(source,['commit','-m','old'],'2026-12-20T12:00:00+08:00');
  writeFileSync(file,JSON.stringify([{id:'new',title:'New',publishedAt:'2026-12-27',visibility:'public'}]));git(source,['add','.']);git(source,['commit','-m','new'],'2026-12-29T23:00:00+08:00');
  git(root,['clone','--depth=1','file://'+source,clone]);mkdirSync(join(clone,'src/content/whitepapers'),{recursive:true});
  const now=new Date('2026-12-30T00:01:00+08:00'),first=getBuildHomeUpdates({cwd:clone,now});assert.equal(first.coverageComplete,false);assert.equal(first.records.length,0);
  git(clone,['fetch','--unshallow']);const second=getBuildHomeUpdates({cwd:clone,now});assert.equal(second.coverageComplete,true);assert.equal(second.records.length,1);assert.deepEqual(second,getHomeUpdates({cwd:clone,now}));
 }finally{rmSync(root,{recursive:true,force:true})}
});

test('build environment freezes API and HTML across Beijing midnight but fresh queries keep live day',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'home-midnight-'));
 const original=process.env.LLMOPS_BUILD_SNAPSHOT_AT;
 const git=(args,at)=>execFileSync('git',args,{cwd,stdio:'pipe',env:{...process.env,...(at?{GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at}:{})}});
 const file=join(cwd,'src/content/radar.json');
 try{
  mkdirSync(join(cwd,'src/content/whitepapers'),{recursive:true});git(['init']);git(['config','user.email','fixture@example.org']);git(['config','user.name','fixture']);
  writeFileSync(file,'[]');git(['add','.']);git(['commit','-m','root'],'2026-12-20T12:00:00+08:00');
  writeFileSync(file,JSON.stringify([{id:'older',title:'Older',visibility:'public'}]));git(['add','.']);git(['commit','-m','older'],'2026-12-24T10:00:00+08:00');
  writeFileSync(file,JSON.stringify([{id:'older',title:'Older',visibility:'public'},{id:'pending',title:'Pending',visibility:'public'}]));
  const before='2026-12-30T15:59:55.000Z',after='2026-12-30T16:00:05.000Z';
  process.env.LLMOPS_BUILD_SNAPSHOT_AT=before;t.mock.timers.enable({apis:['Date'],now:new Date(before)});
  const api=getBuildHomeUpdates({cwd});assert.equal(api.generatedAt,before);assert.equal(api.today,'2026-12-30');assert.equal(api.records.find(x=>x.id==='pending').day,'2026-12-30');assert(api.records.some(x=>x.id==='older'));
  t.mock.timers.setTime(new Date(after).getTime());const html=getBuildHomeUpdates({cwd});assert.deepEqual(html,api);
  const fresh=getHomeUpdates({cwd});assert.equal(fresh.generatedAt,after);assert.equal(fresh.today,'2026-12-31');assert.equal(fresh.records.find(x=>x.id==='pending').day,'2026-12-31');assert(!fresh.records.some(x=>x.id==='older'));
  // Same frozen build may not re-read changed data silently between pages.
  writeFileSync(file,JSON.stringify([{id:'new',title:'Changed during build',visibility:'public'}]));
  assert.throws(()=>getBuildHomeUpdates({cwd}),/changed between static page renders/);
  process.env.LLMOPS_BUILD_SNAPSHOT_AT=after;const next=getBuildHomeUpdates({cwd});assert.equal(next.generatedAt,after);assert.equal(next.today,'2026-12-31');assert(next.records.some(x=>x.id==='new'));
  process.env.LLMOPS_BUILD_SNAPSHOT_AT='not-a-clock';assert.throws(()=>getBuildHomeUpdates({cwd}),/Invalid public-feed build timestamp/);
 }finally{t.mock.timers.reset();if(original===undefined)delete process.env.LLMOPS_BUILD_SNAPSHOT_AT;else process.env.LLMOPS_BUILD_SNAPSHOT_AT=original;rmSync(cwd,{recursive:true,force:true})}
});
