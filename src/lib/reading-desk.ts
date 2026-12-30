export type ReadingItem={key:string;day:string;title:string;href:string;category:string};
export type SavedItem=ReadingItem&{savedAt:string};
export type ReadingState={version:1;read:string[];saved:SavedItem[]};
export const emptyReadingState=():ReadingState=>({version:1,read:[],saved:[]});
export const readingStorageKey='guanzhi-library-reading-v1';
const safeText=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
const validDay=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function safeReadingHref(href:unknown,base:string):href is string{
 if(!safeText(href,2500)||!href.startsWith(base)||href.startsWith('//')||href.includes('\\'))return false;
 try{const url=new URL(href,'https://library.invalid/');return url.origin==='https://library.invalid'&&url.pathname.startsWith(base)}catch{return false;}
}
export function validReadingItem(r:unknown,base:string):r is ReadingItem{
 if(!r||typeof r!=='object')return false;const x=r as ReadingItem;
 return safeText(x.key,500)&&!x.key.includes('|')&&validDay(x.day)&&safeText(x.title,500)&&safeReadingHref(x.href,base)&&safeText(x.category,100);
}
export const readId=(item:ReadingItem)=>item.key+'|'+item.day;
export function parseReadingState(raw:string|null,base:string):ReadingState{
 if(raw===null)return emptyReadingState();
 const x=JSON.parse(raw);
 if(x.version!==1||!Array.isArray(x.read)||!Array.isArray(x.saved))throw Error('Unsupported reading storage');
 const read=[...new Set<string>(x.read.filter((v:unknown)=>safeText(v,520)&&validDay(v.slice(v.lastIndexOf('|')+1))&&v.lastIndexOf('|')>0))];
 const saved=new Map<string,SavedItem>();
 for(const v of x.saved){if(validReadingItem(v,base)&&safeText((v as SavedItem).savedAt,40)&&!isNaN(Date.parse((v as SavedItem).savedAt)))saved.set(v.key,{key:v.key,day:v.day,title:v.title,href:v.href,category:v.category,savedAt:(v as SavedItem).savedAt});}
 return {version:1,read,saved:[...saved.values()]};
}
export function isRead(s:ReadingState,item:ReadingItem){return s.read.includes(readId(item));}
export function isSaved(s:ReadingState,item:ReadingItem){return s.saved.some(r=>r.key===item.key);}
export function toggleRead(s:ReadingState,item:ReadingItem):ReadingState{
 const id=readId(item);return {...s,read:s.read.includes(id)?s.read.filter(r=>r!==id):[...s.read,id]};
}
export function toggleSaved(s:ReadingState,item:ReadingItem,now:string):ReadingState{
 return {...s,saved:isSaved(s,item)?s.saved.filter(r=>r.key!==item.key):[...s.saved,{...item,savedAt:now}]};
}
// A saved item is deduplicated by content key, refreshed to the newest visible
// substantive day; previous-day completion never auto-marks a new revision.
export function refreshSaved(s:ReadingState,items:ReadingItem[]):ReadingState{
 const latest=new Map<string,ReadingItem>();
 for(const item of items){if(!latest.has(item.key)||latest.get(item.key)!.day<item.day)latest.set(item.key,item);}
 return {...s,saved:s.saved.map(old=>{const item=latest.get(old.key);return item&&item.day>=old.day?{...item,savedAt:old.savedAt}:old;})};
}
export function matchesRead(s:ReadingState,item:ReadingItem,filter:'all'|'unread'|'read'){
 return filter==='all'||(filter==='read')===isRead(s,item);
}

// A navigation return receipt belongs to one homepage history entry, never to
// persistent reading state. Invalid data or a closed list cannot request focus.
export type SavedView={open:boolean;query:string;returnKey:string|null};
export function safeSavedView(raw:unknown):SavedView{
 const v=raw&&typeof raw==='object'?raw as Partial<SavedView>:{};
 const open=v.open===true,query=typeof v.query==='string'?v.query.slice(0,160):'';
 return {open,query,returnKey:open&&safeText(v.returnKey,500)?v.returnKey:null};
}
