import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSotaRecords } from '../src/lib/sota-records.ts';

const records = JSON.parse(readFileSync(new URL('../src/content/sota.json', import.meta.url), 'utf8'));
test('SOTA records validate and sort by event date', () => {
  assert.equal(validateSotaRecords([...records].reverse())[0].id, 'qwen4-35b-a3b-open-weights');
});
test('an API event and weight release may coexist but duplicate events cannot', () => {
  const baseline = records[0];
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
