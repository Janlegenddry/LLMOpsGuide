import { whitepapers } from '../../whitepapers';
import { chapterSearchRecords } from '../../lib/chapter-search';
export function GET() {
  return new Response(JSON.stringify({schemaVersion:1, records:chapterSearchRecords(whitepapers,import.meta.env.BASE_URL)}),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
