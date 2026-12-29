import {matchGlossary,type GlossaryEntry} from '../lib/glossary-search.ts';
import { emptyLibraryFilter, matchesLibrary, readLibraryFilter, writeLibraryFilter } from '../lib/library-filter.ts';
export function mountLibraryIndex(root: HTMLElement) {
  const query = root.querySelector<HTMLInputElement>('#library-query');
  const selects = Object.fromEntries(['domain','type','topic','state'].map(key => [key, root.querySelector<HTMLSelectElement>(`#library-${key}`)]));
  const records = [...root.querySelectorAll<HTMLElement>('[data-library-record]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-library-group]')];
  const count = root.querySelector<HTMLElement>('#library-count'), empty = root.querySelector<HTMLElement>('#library-empty'), reset = root.querySelector<HTMLButtonElement>('#library-reset');
  const termPreview=root.querySelector<HTMLElement>('[data-term-preview]'),termLinks=termPreview?.querySelector('[data-term-links]');
  let termData:GlossaryEntry[]|null=null,termPending:Promise<void>|null=null,termFailed=false;
  function showTerms(filter:typeof emptyLibraryFilter){
    if(!termPreview||!termLinks)return;
    const q=filter.query.trim(),all=filter.domain==='all'&&filter.type==='all'&&filter.topic==='all'&&filter.state==='all';
    if(!q||!all){termPreview.hidden=true;return}
    if(termData===null&&!termFailed){if(!termPending){termPending=fetch(termPreview.dataset.termIndex!).then(r=>{if(!r.ok)throw Error('index unavailable');return r.json()}).then(d=>{termData=Array.isArray(d.terms)?d.terms:[]}).catch(()=>{termFailed=true}).finally(()=>{termPending=null;render()})}return}
    const matches=matchGlossary(termData||[],q);termPreview.hidden=!matches.length;
    termLinks.replaceChildren();for(const t of matches.slice(0,5)){const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('span');a.href=t.href;a.textContent=t.term+' ↗';p.textContent=t.definition;li.append(a,p);termLinks.append(li)}
    const browse=termPreview.querySelector<HTMLAnchorElement>('[data-term-browse]')!;browse.search='?q='+encodeURIComponent(q);
  }
  const fixed = {domain: root.dataset.fixedDomain, type: root.dataset.fixedType};
  const options = Object.fromEntries(Object.entries(selects).map(([key, select]) => [key, [...(select?.options || [])].map(o => o.value)]));
  const restore = () => {
    const filter = readLibraryFilter(new URLSearchParams(location.search),options);
    if (query) query.value = filter.query;
    for (const [key, select] of Object.entries(selects)) if (select) select.value = filter[key as keyof typeof filter];
  };
  function render() {
    const filter = { ...emptyLibraryFilter, query: query?.value || '' };
    for (const key of ['domain','type','topic','state'] as const) filter[key] = selects[key]?.value || 'all';
    let visible = 0;
    for (const record of records) {
      record.hidden = !matchesLibrary({search: record.dataset.search || '', domain: record.dataset.domain || '', type: record.dataset.type || '', state: record.dataset.state || '', topics: JSON.parse(record.dataset.topics || '[]')}, {...filter,domain: fixed.domain || filter.domain,type: fixed.type || filter.type});
      if (!record.hidden) visible++;
    }
    for (const group of groups) {
      const total = [...group.querySelectorAll<HTMLElement>('[data-library-record]')].filter(record=>!record.hidden).length;
      group.hidden = total === 0;
      const label=group.querySelector<HTMLElement>('[data-group-count]');if(label)label.textContent=String(total);
    }
    showTerms(filter);
    if (count) count.textContent = `${visible} 项内容`;
    if (empty) empty.hidden = visible > 0 || termPreview?.hidden===false;
    if (reset) reset.hidden = !Object.entries(filter).some(([key,value]) => key === 'query' ? value.trim() : value !== 'all');
    history.replaceState(history.state,'',writeLibraryFilter(new URL(location.href),filter));
  }
  query?.addEventListener('input',render);
  Object.values(selects).forEach(select => select?.addEventListener('change',render));
  root.querySelector('form')?.addEventListener('submit',event => {event.preventDefault();render();});
  function clear(focus:boolean) {if(query)query.value='';Object.values(selects).forEach(select=>{if(select)select.value='all';});render();if(focus)query?.focus();}
  reset?.addEventListener('click',()=>clear(true));
  root.querySelectorAll<HTMLAnchorElement>('[data-library-jump]').forEach(link=>link.addEventListener('click',()=>clear(false)));
  window.addEventListener('popstate',() => {restore();render();});
  window.addEventListener('pageshow',() => {restore();render();});
  restore();render();
}
