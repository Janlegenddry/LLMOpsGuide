import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {beijingDay,recordChanges,mergeDaily,significantDigest,getHomeUpdates} from '../src/lib/home-updates.mjs';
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
 const r={id:'a',title:'Report',summary:'Original',related:[],report:{version:1,sections:[]}};
 const crosslinked={...r,related:[{title:'Counterexample',path:'/radar/b/'}]};
 const row=x=>({key:'radar:a',digest:significantDigest(x,'radar')});
 assert.deepEqual(recordChanges([row(r)],[row(crosslinked)]),[]);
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
