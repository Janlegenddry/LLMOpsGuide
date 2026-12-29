// Reviewed per-record terminology; never expand a query by treating RDMA and
// hostNetwork as synonyms. The Chinese phrase names the actual report subject.
const radarCatalogTerms:Record<string,string[]> = {
  'multinode-inference-rdma-hostnetwork-transport':['宿主机网络'],
};
export const radarCatalogKeywords = (id:string) => [...(radarCatalogTerms[id]||[])];
export type LibraryFilter = { query: string; domain: string; type: string; topic: string; state: string };
export const emptyLibraryFilter: LibraryFilter = { query: '', domain: 'all', type: 'all', topic: 'all', state: 'all' };
export const normalizeSearch = (value: string) => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
export function rankSearch<T extends {title:string;search:string}>(items: T[], query: string): T[] {
  const normalized = normalizeSearch(query.trim());
  if (!normalized) return items.slice();
  const words = query.trim().split(/\s+/).map(normalizeSearch);
  const score = (title: string) => {
    const key = normalizeSearch(title);
    return key === normalized ? 4 : key.startsWith(normalized) ? 3 : key.includes(normalized) ? 2 : words.every(w=>key.includes(w)) ? 1 : 0;
  };
  return items.filter(item => words.every(word => normalizeSearch(item.search).includes(word)))
    .sort((a,b) => score(b.title)-score(a.title));
}
export function matchesLibrary(record: { search: string; domain: string; type: string; topics: string[]; state: string }, filter: LibraryFilter): boolean {
  return (filter.domain === 'all' || filter.domain === record.domain) &&
    (filter.type === 'all' || filter.type === record.type) &&
    (filter.topic === 'all' || record.topics.includes(filter.topic)) &&
    (filter.state === 'all' || record.state === filter.state) &&
    filter.query.trim().split(/\s+/).every(word => normalizeSearch(record.search).includes(normalizeSearch(word)));
}
export function readLibraryFilter(params: URLSearchParams, options: Record<string, string[]>): LibraryFilter {
  const filter = { ...emptyLibraryFilter, query: params.get('query') || '' };
  for (const key of ['domain', 'type', 'topic', 'state'] as const) {
    const value = params.get(key) || 'all'; filter[key] = options[key]?.includes(value) ? value : 'all';
  }
  return filter;
}
export function writeLibraryFilter(url: URL, filter: LibraryFilter): URL {
  const next = new URL(url);
  for (const [key, raw] of Object.entries(filter)) {
    const value = key === 'query' ? raw.trim() : raw;
    value && value !== 'all' ? next.searchParams.set(key, value) : next.searchParams.delete(key);
  }
  return next;
}
