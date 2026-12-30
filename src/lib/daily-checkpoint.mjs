// A local explicit browse checkpoint, independent of reading marks and saved list.
export const checkpointKey='guanzhi-library.daily-checkpoint.v1';
const MAX=12000, dayPattern=/^\d{4}-\d{2}-\d{2}$/,keyPattern=/^[a-z]+:[a-z0-9][a-z0-9-]*$/;
const iso=at=>{if(typeof at!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(at)||!Number.isFinite(Date.parse(at)))return null;return new Date(at).toISOString()};
export function eventToken(row){const {key,day,at,change}=row||{};const time=iso(at);return keyPattern.test(key||'')&&dayPattern.test(day||'')&&time&&['new','updated'].includes(change)?JSON.stringify([key,day,time,change]):null}
export function parseCheckpoint(raw){
 try{const x=JSON.parse(raw);if(x.version!==1||!iso(x.markedAt)||!iso(x.buildAt)||!Array.isArray(x.events)||x.events.length>MAX)return null;const seen=new Set();for(const token of x.events){if(typeof token!=='string'||token.length>420)return null;const a=JSON.parse(token);if(!Array.isArray(a)||a.length!==4||eventToken({key:a[0],day:a[1],at:a[2],change:a[3]})!==token||seen.has(token))return null;seen.add(token)}return {version:1,markedAt:iso(x.markedAt),buildAt:iso(x.buildAt),events:[...seen]}}catch{return null}
}
export function makeCheckpoint(rows,{markedAt,buildAt,complete}){
 if(!complete||!iso(markedAt)||!iso(buildAt)||!Array.isArray(rows)||rows.length>MAX)return null;
 const events=rows.map(eventToken);if(events.some(x=>!x)||new Set(events).size!==events.length)return null;
 return{version:1,markedAt:iso(markedAt),buildAt:iso(buildAt),events}
}
export function checkpointDelta(rows,checkpoint,{buildAt,complete}={}){
 const current=iso(buildAt);if(!checkpoint||!complete||!current||Date.parse(current)<Date.parse(checkpoint.buildAt))return {available:false,keys:new Set(),count:0};
 const old=new Set(checkpoint.events),events=rows.map(eventToken);if(events.some(x=>!x)||new Set(events).size!==events.length)return {available:false,keys:new Set(),count:0};
 const keys=new Set(events.filter(e=>!old.has(e)));return{available:true,keys,count:keys.size}
}
