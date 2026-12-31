import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSotaRecords } from '../src/lib/sota-records.ts';

const records = JSON.parse(readFileSync(new URL('../src/content/sota.json', import.meta.url), 'utf8'));
test('SOTA records validate and sort by event date', () => {
  assert.equal(validateSotaRecords(records).length, records.length);
  const older = { ...records[0], id: 'older', model: 'Older model', eventDate: '2026-01-01', verifiedAt: '2026-01-04' };
  const newer = { ...older, id: 'newer', model: 'Newer model', eventDate: '2026-01-02' };
  assert.deepEqual(validateSotaRecords([older, newer]).map(({ id }) => id), ['newer', 'older']);
});
test('an API event and weight release may coexist but duplicate events cannot', () => {
  const baseline = { ...records[0], kind: 'open-weights' };
  assert.equal(validateSotaRecords([baseline, { ...baseline, id: 'other-api', kind: 'api' }]).length, 2);
  assert.throws(() => validateSotaRecords([baseline, { ...baseline, id: 'duplicate' }]), /duplicate event/);
});
test('rejects invalid status, impossible dates and non-public source syntax', () => {
  assert.throws(() => validateSotaRecords([{ ...records[0], kind: 'rumor' }]), /Invalid or duplicate event/);
  assert.throws(() => validateSotaRecords([{ ...records[0], eventDate: '2026-11-31' }]), /date/);
  for (const url of ['http://example.org/', 'https://127.0.0.1/', 'https://intranet.local./', 'https://example.org/?token=one']) {
    assert.throws(() => validateSotaRecords([{ ...records[0], sources: [{ label: 'Example', url }] }]), /source/);
  }
});

test('Elysium is one explicitly derivative-only weights event, not full base or mirror duplicate',()=>{
 const r=records.filter(x=>x.id==='gwm-elysium-v1-lora-open-weights');
 assert.equal(r.length,1);const [x]=r;assert.equal(x.eventDate,'2026-12-28');assert.equal(x.kind,'open-weights');assert.match(x.model,/LoRA/);
 assert.match(x.access,/16,603,276,360B/);assert.match(x.access,/不是独立基座/);assert.match(x.access,/MiniMax H3 Community License Agreement/);
 assert.match(x.deployment,/144GB/);assert.match(x.deployment,/未核验/);
});

test('Ergo historical event and Muse existing artifact revision do not fabricate new base events',()=>{const e=records.find(x=>x.id==='amazon-ergo-open-weights'),m=records.find(x=>x.id==='muse-glimmer-1-5-30b-open-weights');assert.equal(e.eventDate,'2026-12-01');assert.match(e.access,/USD20M/);assert.match(e.deployment,/不支持PP\/CP/);assert.equal(m.eventDate,'2026-12-18');assert.equal(m.verifiedAt,'2026-12-31');assert.match(m.access,/8个.pte\/.ptd LFS SHA-256全部变化/);assert.match(m.access,/不是新基座/);assert.match(m.deployment,/原生upstream集成仍在推进/);});

test('LLaDA Live model card correction is not a new weight-opening event',()=>{const rows=JSON.parse(readFileSync(new URL('../src/content/sota.json',import.meta.url),'utf8'));const x=rows.filter(r=>r.id==='llada3-0-live-open-weights');assert.equal(x.length,1);assert.equal(x[0].eventDate,'2026-12-29');assert.equal(x[0].kind,'open-weights');assert.match(x[0].summary,/Qwen3\.5-9B 为 49\.0%/);assert.match(x[0].summary,/Ling3\.3-Flash/);assert.match(x[0].access,/仅 README\.md 发生变化/);assert(x[0].sources.some(s=>s.url.includes('b084919936022d849b9405ed1f2bdbe54efb313f')))});
