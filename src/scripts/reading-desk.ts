import {emptyReadingState,parseReadingState,readingStorageKey,isRead,isSaved,toggleRead,toggleSaved,refreshSaved,matchesRead,validReadingItem,safeSavedView,type SavedView,type ReadingItem,type ReadingState} from '../lib/reading-desk';
export function mountReadingDesk(desk:HTMLElement,rerender:()=>void,initialFilter:'all'|'unread'|'read'='all',onFilterChange:()=>void=()=>{},initialSavedView?:SavedView){
 const base=desk.dataset.siteBase||'/',allRows=[...desk.querySelectorAll<HTMLElement>('[data-update-row]')];
 const toolbar=desk.querySelector<HTMLElement>('[data-reading-toolbar]')!,note=desk.querySelector<HTMLElement>('[data-reading-note]')!;
 const savedSearch=desk.querySelector<HTMLInputElement>('[data-saved-search]')!;
 const savedToggle=desk.querySelector<HTMLButtonElement>('[data-saved-toggle]')!,savedPanel=desk.querySelector<HTMLElement>('[data-saved-panel]')!,savedList=desk.querySelector<HTMLOListElement>('[data-saved-list]')!,savedEmpty=desk.querySelector<HTMLElement>('[data-saved-empty]')!,filters=[...desk.querySelectorAll<HTMLButtonElement>('[data-read-filter]')];
 const template=desk.querySelector<HTMLTemplateElement>('[data-reading-action-template]')!;
 const restored=safeSavedView(initialSavedView);let savedReturnKey=restored.returnKey;
 savedPanel.hidden=!restored.open;savedSearch.value=restored.query;savedToggle.setAttribute('aria-expanded',String(restored.open));
 const items=new Map<HTMLElement,ReadingItem>();const mountedRows=new Set<HTMLElement>();
 for(const row of allRows){
  const link=row.querySelector<HTMLAnchorElement>('.daily-row-main a');
  // One semantic source of truth: the link, date panel and category badge.
  const rawTitle=link?[...link.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent||'').join('').trim():'';
  const title=[rawTitle,row.dataset.apiProvider].filter(Boolean).join(' · ');
  const entry={key:row.dataset.key||'',day:row.closest<HTMLElement>('[data-panel]')?.dataset.panel||'',title,category:row.querySelector('.daily-badge')?.textContent?.trim()||'',href:link?.getAttribute('href')||''};
  if(validReadingItem(entry,base))items.set(row,entry);
 }
 let state:ReadingState=emptyReadingState(),storage:Storage|null=null,filter:'all'|'unread'|'read'=initialFilter;
 let persistent=true;const defaultNote='仅保存在当前浏览器，不上传、不跨设备；打开链接不会自动标为已读。';
 function degrade(){persistent=false;storage=null;note.textContent='本机存储不可用：阅读操作仅在当前页面临时有效，刷新可能丢失。';note.setAttribute('role','status')}
 try{storage=window.localStorage;state=parseReadingState(storage.getItem(readingStorageKey),base);}
 catch{degrade();}
 function persist(){
  if(!storage)return;
  try{storage.setItem(readingStorageKey,JSON.stringify(state));}
  catch{degrade();}
 }
 const refresh=()=>{const next=refreshSaved(state,[...items.values()]);if(JSON.stringify(next.saved)!==JSON.stringify(state.saved)){state=next;persist();}};
 refresh();
 function setButton(button:HTMLButtonElement,item:ReadingItem,kind:'save'|'read'){
  const active=kind==='save'?isSaved(state,item):isRead(state,item);
  const label=kind==='save'?(active?'取消稍后读':'稍后读'):(active?'撤回已读':'标为已读');
  button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',label+'：'+item.title);button.title=label;
  button.querySelector('span')!.textContent=kind==='save'?(active?'已保存':'稍后读'):(active?'已读 ✓':'标已读');
 }
 function makeBtn(item:ReadingItem,kind:'save'|'read'){
  const button=document.createElement('button');button.type='button';button.dataset.savedAction=kind;
  const span=document.createElement('span');button.append(span);setButton(button,item,kind);span.textContent=kind==='save'?'移除':isRead(state,item)?'撤回已读':'标已读';
  button.addEventListener('click',()=>change(item,kind,button));return button;
 }
 function renderSaved(){
  const count=state.saved.length;savedToggle.querySelector('[data-saved-count]')!.textContent=String(count);
  if(savedPanel.hidden)return;
  savedList.replaceChildren();
  const query=savedSearch.value.trim().toLocaleLowerCase();
  const visible=state.saved.filter(item=>!query||(item.title+' '+item.category+' '+item.day).toLocaleLowerCase().includes(query));
  savedEmpty.hidden=visible.length>0;savedEmpty.textContent=count?'没有匹配的稍后读条目。':'还没有稍后读的内容。点任意条目的「稍后读」即可保存到本机。';
  for(const item of [...visible].sort((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt))){
   const row=document.createElement('li');row.dataset.savedKey=item.key;row.className='daily-saved-row';
   const main=document.createElement('div');const meta=document.createElement('small');meta.textContent=item.category+' · '+item.day;
   const link=document.createElement('a');link.href=item.href;link.textContent=item.title+' ↗';
   link.addEventListener('click',event=>{if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;savedReturnKey=item.key;onFilterChange();});
   main.append(meta,link);
   const actions=document.createElement('div');actions.className='daily-saved-actions';actions.append(makeBtn(item,'read'),makeBtn(item,'save'));row.append(main,actions);savedList.append(row);
  }
 }
 // Never leave keyboard focus on a filtered-out control or an offscreen toolbar.
 function focusVisible(target:HTMLElement|undefined|null){
  if(!target)return;
  target.focus({preventScroll:true});
  const rect=target.getBoundingClientRect(),header=document.querySelector<HTMLElement>('.mobile-header');
  const headerBottom=header&&header.getClientRects().length?Math.max(0,header.getBoundingClientRect().bottom):0;
  if(rect.top<headerBottom||rect.bottom>window.innerHeight)target.scrollIntoView({block:'center',behavior:'instant'});
 }
 function change(item:ReadingItem,kind:'save'|'read',button:HTMLButtonElement){
  // Saving an older day uses the latest known version of that same content.
  const actionItem=kind==='save'?(refreshSaved({version:1,read:[],saved:[{...item,savedAt:''}]},[...items.values()]).saved[0]):item;
  state=kind==='save'?toggleSaved(state,actionItem,new Date().toISOString()):toggleRead(state,item);
  const containingRow=button.closest<HTMLElement>('[data-update-row]');
  const panelRows=containingRow?[...containingRow.closest('[data-panel]')!.querySelectorAll<HTMLElement>('[data-update-row]')]:[];
  const oldIndex=containingRow?panelRows.indexOf(containingRow):-1;
  persist();rerender();
  // The selected filter may have removed a row, or the saved panel may have
  // regenerated its DOM. Keep keyboard focus on logical action or filter.
  if(button.dataset.savedAction){
   const replacement=[...savedList.querySelectorAll<HTMLElement>('[data-saved-key]')].find(r=>r.dataset.savedKey===item.key)?.querySelector<HTMLButtonElement>('[data-saved-action="'+kind+'"]');
   focusVisible(replacement||savedToggle);
  }else if(containingRow?.hidden){
   // Continue the reading list in source order; use the previous visible item
   // only when there is no following item, and the active filter only if empty.
   const neighbors=[...panelRows.slice(oldIndex+1),...panelRows.slice(0,oldIndex).reverse()];
   const next=neighbors.filter(r=>!r.hidden).map(r=>r.querySelector<HTMLButtonElement>('[data-read-action="'+kind+'"]')).find(Boolean);
   const active=filters.find(b=>b.dataset.readFilter===filter);
   focusVisible(next||active);
  }
 }
 // Mount at most the current visible rows. Every existing day/record remains
 // a real HTML link, including no-JS and dates outside the current filter.
 desk.addEventListener('click',event=>{
  const button=(event.target as Element|null)?.closest<HTMLButtonElement>('[data-read-action]');
  if(!button||!desk.contains(button))return;
  const row=button.closest<HTMLElement>('[data-update-row]'),item=row&&items.get(row);
  if(item)change(item,button.dataset.readAction as 'save'|'read',button);
 });
 function renderRow(row:HTMLElement,item:ReadingItem){
  if(!matchesRead(state,item,filter))return;
  if(!row.querySelector('[data-reading-actions]')){row.append(template.content.cloneNode(true));mountedRows.add(row);}
  for(const button of row.querySelectorAll<HTMLButtonElement>('[data-read-action]'))setButton(button,item,button.dataset.readAction as 'save'|'read');
 }
 for(const button of filters)button.addEventListener('click',()=>{filter=button.dataset.readFilter as typeof filter;rerender();onFilterChange()});
 savedSearch.addEventListener('input',()=>{savedReturnKey=null;renderSaved();onFilterChange()});
 savedToggle.addEventListener('click',()=>{savedReturnKey=null;savedPanel.hidden=!savedPanel.hidden;savedToggle.setAttribute('aria-expanded',String(!savedPanel.hidden));renderSaved();onFilterChange()});
 window.addEventListener('storage',event=>{
  if(!persistent||event.key!==readingStorageKey)return;
  try{state=parseReadingState(event.newValue,base);refresh();rerender()}catch{degrade();}
 });
 toolbar.hidden=false;note.hidden=false;if(persistent)note.textContent=defaultNote;
 return {
  matches:(row:HTMLElement)=>{const item=items.get(row);return item?matchesRead(state,item,filter):filter!=='read'},
  isAlreadyRead:(row:HTMLElement)=>{const item=items.get(row);return item?isRead(state,item):false},
  isFiltered:()=>filter!=='all',
  getFilter:()=>filter,
  getSavedView:()=>({open:!savedPanel.hidden,query:savedSearch.value.slice(0,160),returnKey:savedReturnKey}),
  restoreSavedFocus:()=>{
   if(!savedReturnKey)return;const key=savedReturnKey;savedReturnKey=null;
   const link=!savedPanel.hidden?[...savedList.querySelectorAll<HTMLElement>('[data-saved-key]')].find(r=>r.dataset.savedKey===key)?.querySelector<HTMLAnchorElement>('a'):null;
   focusVisible(link||(!savedPanel.hidden?savedSearch:savedToggle));onFilterChange();
  },
  setFilter:(next:'all'|'unread'|'read')=>{filter=next;},
  render:(categoryRows:HTMLElement[])=>{
   const visibleRows=new Set(categoryRows.filter(row=>{const item=items.get(row);return item&&matchesRead(state,item,filter);}));
   for(const row of mountedRows)if(!visibleRows.has(row)){row.querySelector('[data-reading-actions]')?.remove();mountedRows.delete(row);}
   for(const row of visibleRows){const item=items.get(row);if(item)renderRow(row,item);}
   for(const button of filters){const choice=button.dataset.readFilter as typeof filter;button.setAttribute('aria-pressed',String(choice===filter));button.querySelector('[data-read-count]')!.textContent=String(categoryRows.filter(row=>{const item=items.get(row);return item?matchesRead(state,item,choice):choice!=='read'}).length);}
   renderSaved();
  }
 };
}
