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
