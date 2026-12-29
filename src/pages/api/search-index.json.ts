import { library, librarySearch, libraryTypes } from '../../library';
import { knowledgeHref } from '../../lib/library-taxonomy';
export function GET() {
  const records = library.map(item => ({
    title:item.title, description:item.description,
    href:knowledgeHref(item.href, import.meta.env.BASE_URL),
    section:libraryTypes[item.type]+' / '+item.topics.join(' / '), search:librarySearch(item),
  }));
  return new Response(JSON.stringify({schemaVersion:1, records}), {headers:{'Content-Type':'application/json; charset=utf-8'}});
}
