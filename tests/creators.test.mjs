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
