import { sotaRecords } from '../../sota';

export function GET() {
  return new Response(JSON.stringify({ schemaVersion: 1, records: sotaRecords }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
