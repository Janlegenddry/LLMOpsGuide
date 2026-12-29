import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCreators,orderedCreatorsRecords} from '../src/lib/creators-store.mjs';
const data=JSON.parse(readFileSync(new URL('../src/content/creators.json',import.meta.url),'utf8'));
test('creator records validate and sort',()=>{assert.equal(validateCreators(data),data);const r=orderedCreatorsRecords(data);assert.ok(r.every((x,i)=>!i||r[i-1].date>=x.date))});
for(const [name,mutate] of [
 ['duplicate creator',d=>d.creators.push(d.creators[0])],
 ['duplicate original',d=>d.records.push({...d.records[0],id:'another-post'})],
 ['private token',d=>{const u=new URL(d.records[0].url);u.searchParams.set('xsec_token','private');d.records[0].url=u.href}],
 ['incorrect publication date',d=>{const r=d.records.find(r=>r.publishedAt);assert.ok(r,'fixture requires a timestamped publication');r.date=new Date(Date.parse(r.date+'T00:00:00Z')-86400000).toISOString().slice(0,10)}],
 ['untracked platform',d=>d.records[0].platform='xhs'],
 ['guest cannot be publisher',d=>d.records[0].guests=[d.records[0].creatorId]],
 ['unconfirmed account incorrectly bound',d=>{d.creators[0].channels[0].identity='unverified'}],
 ['verified without ID',d=>{delete d.creators[0].channels[0].accountId}],
 ['unknown coverage',d=>d.creators[0].channels[0].state='complete'],
 ['unapproved host',d=>d.records[0].evidenceUrl='https://example.com/'],
])test('reject '+name,()=>{const d=structuredClone(data);mutate(d);assert.throws(()=>validateCreators(d))});

test('supplemental channels keep original platform coverage and date semantics distinct',()=>{
 const primary=data.creators.flatMap(x=>x.channels).filter(ch=>!ch.supplemental),extra=data.creators.flatMap(x=>x.channels).filter(ch=>ch.supplemental);
 assert.equal(primary.length,15);assert.equal(extra.length,6);assert.equal(extra.filter(x=>x.feed).length,5);
 const y=data.records.find(r=>r.id==='moon-rsi-20261229-youtube'),g=data.records.find(r=>r.id==='zomi-llmsys-kv-storage');
 assert.equal(y.platform,'youtube');assert.equal(y.dateKind,'published');assert.equal(g.platform,'github');assert.equal(g.dateKind,'revision');assert.equal(g.publishedAt,undefined);
 assert.ok(g.revisionAt&&g.date==='2026-12-29');
});
for(const [name,mutate] of [
 ['supplemental channel masquerades as original',d=>{d.creators.find(x=>x.id==='zomi').channels.find(x=>x.platform==='github').supplemental=false}],
 ['feed owner mismatch',d=>{d.creators.find(x=>x.id==='uncle-moon').channels.find(x=>x.platform==='youtube').feed='https://www.youtube.com/feeds/videos.xml?channel_id=UC-xBrVdLgHK3F5ughoEPULQ'}],
 ['wrong revision date',d=>{d.records.find(x=>x.dateKind==='revision').date='2026-12-28'}],
 ['revision treated as publication',d=>{d.records.find(x=>x.dateKind==='revision').publishedAt='2026-12-28T16:13:47Z'}],
 ['same YouTube video duplicate',d=>{let r=d.records.find(x=>x.platform==='youtube');d.records.push({...r,id:'duplicate-youtube'})}],
 ['same GitHub chapter another revision duplicate',d=>{let r=d.records.find(x=>x.dateKind==='revision');d.records.push({...r,id:'duplicate-chapter',url:r.url.replace(/\/blob\/[a-f0-9]{40}\//,'/blob/'+'f'.repeat(40)+'/')})}],
 ['YouTube channel not original video',d=>{d.records.find(x=>x.platform==='youtube').url='https://www.youtube.com/channel/UCojneWQvPkZuAHxB99oubzQ'}],
 ['GitHub article unrelated repository',d=>{d.records.find(x=>x.dateKind==='revision').url='https://github.com/Other/Repo/blob/'+'f'.repeat(40)+'/main.md'}],
])test('reject '+name,()=>{const d=structuredClone(data);mutate(d);assert.throws(()=>validateCreators(d))});
