import {emptySotaFilter,matchesSota,matchesSotaName,readSotaFilter,writeSotaFilter,type SotaKind,type SotaFilter} from '../lib/sota-filter';
export function mountSotaIndex(root:HTMLElement){
 const toolbar=root.querySelector<HTMLElement>('[data-sota-filter]')!,query=root.querySelector<HTMLInputElement>('#sota-query')!,buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-kind]')].filter(b=>b.closest('[data-sota-filter]'));
 const cards=[...root.querySelectorAll<HTMLElement>('[data-sota-record]')],reset=root.querySelector<HTMLButtonElement>('[data-sota-reset]')!,empty=root.querySelector<HTMLElement>('[data-sota-empty]')!,count=root.querySelector<HTMLElement>('[data-sota-count]')!;
 const info=(card:HTMLElement)=>({model:card.dataset.model||'',publisher:card.dataset.publisher||'',kind:card.dataset.eventKind||''});
 let filter:SotaFilter=readSotaFilter(new URLSearchParams(location.search));
 function targetCard(){let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}return cards.find(c=>c.id===id);}
 function render(){
  const target=targetCard();let n=0,pinned=false;
  for(const card of cards){const matched=matchesSota(info(card),filter);if(matched)n++;else if(card===target)pinned=true;card.hidden=!matched&&card!==target;}
  for(const button of buttons){const k=button.dataset.kind as SotaKind;button.setAttribute('aria-pressed',String(k===filter.kind));button.querySelector('[data-kind-count]')!.textContent=String(cards.filter(c=>matchesSotaName(info(c),filter.query)&&(k==='all'||info(c).kind===k)).length);}
  count.textContent='匹配 '+n+' / '+cards.length+' 条事件'+(pinned?' · 另显示 1 条深链事件（不计入筛选）':'');
  reset.hidden=filter.kind==='all'&&!filter.query.trim();empty.hidden=n>0||pinned;
 }
 function restore(){filter=readSotaFilter(new URLSearchParams(location.search));query.value=filter.query;render();}
 function write(){const clearHash=Boolean(targetCard());try{history.replaceState(history.state,'',writeSotaFilter(new URL(location.href),filter,clearHash))}catch{}render();}
 function clear(){filter={...emptySotaFilter};query.value='';write();query.focus();}
 query.addEventListener('input',()=>{filter.query=query.value;write()});buttons.forEach(b=>b.addEventListener('click',()=>{filter.kind=b.dataset.kind as SotaKind;write()}));
 root.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();write()});reset.addEventListener('click',clear);root.querySelector('[data-sota-clear]')?.addEventListener('click',clear);
 function exposeHash(){restore();const target=targetCard();if(target)requestAnimationFrame(()=>{target.scrollIntoView({block:'start'});target.focus({preventScroll:true});});}
 window.addEventListener('hashchange',exposeHash);window.addEventListener('popstate',exposeHash);window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 toolbar.hidden=false;restore();if(targetCard())exposeHash();
}
