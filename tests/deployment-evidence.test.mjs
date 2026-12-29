import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {deploymentEvidence} from '../src/lib/deployment-evidence.ts';
const read=f=>JSON.parse(readFileSync(new URL('../src/content/'+f,import.meta.url),'utf8'));
test('curated deployment evidence has unique model/hardware cases and exact source links',()=>{
 const events=new Map(read('sota.json').map(r=>[r.id,r])),reports=new Map(read('radar.json').map(r=>[r.id,r]));
 assert.equal(new Set(deploymentEvidence.map(r=>r.event+":"+r.target)).size,deploymentEvidence.length);
 for(const row of deploymentEvidence){
  const event=events.get(row.event);assert(event,row.event);
  const report=row.report&&reports.get(row.report);assert(!row.report||report,row.report??'');
  assert(event.sources.some(s=>s.url===row.source)||report?.sources.some(s=>s.url===row.source),row.source);
  assert(row.target&&row.condition&&row.finding&&row.boundary);
 }
});
test('hardware evidence discriminates success, failure, partial completion and hosted API',()=>{
 assert.deepEqual(new Set(deploymentEvidence.map(r=>r.kind)),new Set(['negative','measured','mixed','api','recipe']));
 const api=deploymentEvidence.find(r=>r.kind==='api');assert.match(api.boundary,/不是独立权重/);
 const measured=deploymentEvidence.find(r=>r.kind==='measured');assert.match(measured.condition,/外置/);assert.match(measured.boundary,/不代表/);
 const recipe=deploymentEvidence.find(r=>r.kind==='recipe');assert.match(recipe.boundary,/未验证/);
 const mixed=deploymentEvidence.find(r=>r.kind==='mixed');assert.match(mixed.finding,/23.73 GiB.*13.36 GiB.*261,618.*8 tokens/);
});
