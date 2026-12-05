export const sotaKindNames = {
  release: '正式发布',
  api: 'API 上线',
  'open-weights': '开放权重',
} as const;

export type SotaRecord = {
  id: string;
  model: string;
  publisher: string;
  kind: keyof typeof sotaKindNames;
  eventDate: string;
  verifiedAt: string;
  summary: string;
  access: string;
  deployment: string;
  sources: { label: string; url: string }[];
};

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateSotaRecords(records: SotaRecord[]): SotaRecord[] {
  if (!Array.isArray(records)) throw new Error('SOTA records must be an array');
  const seen = new Set<string>();
  const events = new Set<string>();
  for (const record of records) {
    if (!record || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.id) || seen.has(record.id)) {
      throw new Error('Invalid or duplicate SOTA record ID');
    }
    seen.add(record.id);
    for (const key of ['model', 'publisher', 'summary', 'access', 'deployment'] as const) {
      if (typeof record[key] !== 'string' || !record[key].trim()) throw new Error(`Invalid SOTA ${key}: ${record.id}`);
    }
    const event = `${record.publisher.trim().toLowerCase()}:${record.model.trim().toLowerCase()}:${record.kind}`;
    if (!Object.hasOwn(sotaKindNames, record.kind) || events.has(event)) throw new Error(`Invalid or duplicate event: ${record.id}`);
    events.add(event);
    if (!validDate(record.eventDate) || !validDate(record.verifiedAt) || record.eventDate > record.verifiedAt) {
      throw new Error(`Invalid SOTA event or verification date: ${record.id}`);
    }
    if (!Array.isArray(record.sources) || !record.sources.length) throw new Error(`Missing SOTA sources: ${record.id}`);
    const links = new Set<string>();
    for (const { label, url } of record.sources) {
      const link = new URL(url);
      if (typeof label !== 'string' || !label.trim() || link.protocol !== 'https:' || link.username || link.password ||
        link.port || link.search || link.hostname.startsWith('[') || /^[\d.]+$/.test(link.hostname) ||
        !link.hostname.includes('.') || /\.(?:local|internal|localhost|test|invalid)$/.test(link.hostname.replace(/\.$/, '')) || links.has(link.href)) {
        throw new Error(`Invalid or duplicate public source: ${record.id}`);
      }
      links.add(link.href);
    }
  }
  return [...records].sort((a, b) => b.eventDate.localeCompare(a.eventDate) || a.id.localeCompare(b.id));
}
