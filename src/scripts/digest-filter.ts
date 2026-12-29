import{readDigestView,writeDigestView,digestMatch,classifyDigestVisibility,type DigestView}from '../lib/digest-filter.ts';
type Options={
 query:HTMLInputElement;selects:Record<string,HTMLSelectElement>;cards:HTMLElement[];groups?:HTMLElement[];recordSelector:string;
 count:HTMLElement;empty:HTMLElement;reset:HTMLButtonElement|null;countLabel:(n:number)=>string;onReveal?:(card:HTMLElement)=>void;
};
/** Same navigation contract for the three daily reading columns:
 * shareable URL filters, deep links shown even if excluded, and browser
 * history restoring the displayed results as well as the input controls. */
export function mountDigestFilter(o:Options){
 const {query,selects,cards,groups=[],recordSelector,count,empty,reset}=o;
 const allowed=Object.fromEntries(Object.entries(selects).map(([k,v])=>[k,[...v.options].map(x=>x.value)]));
 const notices=new Map<HTMLElement,HTMLElement>();let frame=0;
 const target=()=>{let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{return undefined}return cards.find(c=>c.id===id)};
 const view=():DigestView=>({query:query.value,filters:Object.fromEntries(Object.entries(selects).map(([k,v])=>[k,v.value]))});
 function render(){
  const state=view(),anchor=target();let matchedCount=0,pin=false;
  for(const card of cards){
   const matched=digestMatch(card.dataset,state),visibility=classifyDigestVisibility({matched,target:card===anchor});
   card.hidden=!visibility.visible;card.toggleAttribute('data-digest-pinned',visibility.pinned);
   if(visibility.counted)matchedCount++;
   const old=notices.get(card);
   if(visibility.pinned){pin=true;if(!old){const p=document.createElement('p');p.className='digest-pin-notice';p.textContent='深链定位 · 不符合当前筛选，单独保留显示';card.prepend(p);notices.set(card,p)}}
   else if(old){old.remove();notices.delete(card);}
  }
  for(const group of groups)group.hidden=![...group.querySelectorAll<HTMLElement>(recordSelector)].some(c=>!c.hidden);
  count.textContent=o.countLabel(matchedCount)+(pin?' · 另显示 1 条深链定位（不计入筛选）':'');empty.hidden=matchedCount>0||pin;
 }
 function restore(){const state=readDigestView(new URLSearchParams(location.search),allowed);query.value=state.query;for(const [key,select] of Object.entries(selects))select.value=state.filters[key];render();}
 function reveal(){restore();const card=target();if(frame)cancelAnimationFrame(frame);if(!card)return;o.onReveal?.(card);frame=requestAnimationFrame(()=>{card.scrollIntoView({block:'start'});card.focus({preventScroll:true});frame=0;});}
 function write(){if(frame){cancelAnimationFrame(frame);frame=0;}try{history.replaceState(history.state,'',writeDigestView(new URL(location.href),view(),Boolean(target())))}catch{/* even if history unavailable filters work */}render();}
 function setFilters(next:Record<string,string>={}){query.value='';for(const [key,select] of Object.entries(selects))select.value=allowed[key].includes(next[key])?next[key]:'all';write();}
 query.addEventListener('input',write);Object.values(selects).forEach(s=>s.addEventListener('change',write));reset?.addEventListener('click',()=>{setFilters();query.focus()});
 window.addEventListener('hashchange',reveal);window.addEventListener('popstate',reveal);window.addEventListener('pageshow',reveal);
 reveal();return {setFilters,restore};
}
