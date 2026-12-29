import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {validateAIHot,observedHeat,rankAIHot,beijingDate} from '../src/lib/aihot-store.mjs';
const raw=JSON.parse(readFileSync(new URL('fixtures/aihot-initial.json',import.meta.url)));
const live=JSON.parse(readFileSync(new URL('../src/content/aihot.json',import.meta.url)));
test('AIHOT: public X records and evidence validate',()=>{assert.equal(validateAIHot(raw),raw);assert.equal(validateAIHot(live),live);assert.equal(beijingDate('2026-12-25T18:00:00Z'),'2026-12-26');});
test('AIHOT: duplicate event and cross-event X post rejected',()=>{const data=structuredClone(raw);data.records[1].posts=structuredClone(data.records[0].posts);assert.throws(()=>validateAIHot(data),/duplicate X post/);data.records[1].id=data.records[0].id;assert.throws(()=>validateAIHot(data),/duplicate event ID/);});
test('AIHOT: unsafe, unverifiable links and fabricated dates rejected',()=>{for(const mutate of [r=>r.posts[0].url='https://example.com/OpenRouter/status/2136474367517507698',r=>r.posts[0].publishedAt='2026-12-24T00:00:00Z',r=>r.posts[0].verifiedVia='snippet',r=>r.evidence[0].url='http://example.com/',r=>r.evidence[0].url='https://aihot.news/daily']){const data=structuredClone(raw);mutate(data.records[0]);assert.throws(()=>validateAIHot(data));}});
test('AIHOT: 24-hour half life and one latest per account',()=>{const now='2026-12-26T00:00:00Z';const r={posts:[{account:'Ado',publishedAt:'2026-12-25T00:00:00Z'},{account:'ado',publishedAt:'2026-12-25T12:00:00Z'},{account:'B',publishedAt:'2026-12-24T00:00:00Z'},{account:'C',publishedAt:'2026-12-23T23:59:59Z'}]};const h=observedHeat(r,now);assert.equal(h.count,2);assert.ok(Math.abs(h.score-(2**-.5+.25))<1e-9);});
test('AIHOT: current ranking excludes older archives; unavailable scan retains all records',()=>{const now=raw.scans.at(-1).checkedAt;const ranked=rankAIHot(raw.records,now);assert.equal(ranked[0].id,'kimi-k32-flash-openrouter-20261225');assert.equal(ranked.filter(x=>observedHeat(x,now).count).length,2);const data=structuredClone(raw);data.scans.push({date:'2026-12-27',checkedAt:'2026-12-27T03:00:00Z',coverage:'unavailable',note:'公开访问受限；保留历史记录。'});assert.equal(validateAIHot(data).records.length,4);});
test('AIHOT cross-links distinguish curated same model event from editorial related reading',()=>{
 const x=structuredClone(live), model=x.records.find(r=>r.sameEvent===true);
 assert(model&&model.category==='model'&&model.related.startsWith('/sota/#'));
 for(const mutate of [r=>r.sameEvent=false,r=>r.category='opinion',r=>r.related='/harness/#some-id',r=>r.related='/sota/']){
  const d=structuredClone(x);mutate(d.records.find(r=>r.id===model.id));assert.throws(()=>validateAIHot(d),/invalid same-event/);
 }
 const poteto=x.records.find(r=>r.id==='poteto-three-elemental-skills-20261229');assert.equal(poteto.related,'/harness/#principles-goals-empirical-research');
 for(const related of ['/harness/','/harness/../#x','https://example.com/#x']){
  const d=structuredClone(x);d.records.find(r=>r.id===poteto.id).related=related;assert.throws(()=>validateAIHot(d),/invalid related/);
 }
});
