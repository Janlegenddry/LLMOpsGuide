export type DigestView={query:string;filters:Record<string,string>};
export function readDigestView(params:URLSearchParams,options:Record<string,string[]>):DigestView{
 const filters=Object.fromEntries(Object.entries(options).map(([key,values])=>{const v=params.get(key)||'all';return [key,values.includes(v)?v:'all']}));
 return {query:params.get('query')||'',filters};
}
export function writeDigestView(url:URL,view:DigestView,clearTarget=false):URL{
 const next=new URL(url),q=view.query.trim();if(q)next.searchParams.set('query',q);else next.searchParams.delete('query');
 for(const [key,v] of Object.entries(view.filters)){if(v&&v!=='all')next.searchParams.set(key,v);else next.searchParams.delete(key)}
 if(clearTarget)next.hash='';return next;
}
export function digestMatch(data:Record<string,string|undefined>,view:DigestView){
 const q=view.query.trim().toLowerCase();
 return (!q||(data.search||'').includes(q))&&Object.entries(view.filters).every(([k,v])=>v==='all'||(k==='author'?(data.author||'').split(' ').includes(v):data[k]===v));
}
export function classifyDigestVisibility({matched,target}:{matched:boolean;target:boolean}){
 return {visible:matched||target,pinned:!matched&&target,counted:matched};
}
