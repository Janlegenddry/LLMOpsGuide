export const animationCategories={engine:'推理引擎与服务',parallel:'并行与切分',kv:'KV Cache',hardware:'GPU 与硬件',model:'模型与生成'};
const assert=(ok,msg)=>{if(!ok)throw new Error('Animation references: '+msg)};
const isDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const isText=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\u0000-\u001f<>]/.test(s);
const idPattern=/^[a-f0-9]{24}$/;
export const animationSearchURL=title=>'https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(title);
export function validateAnimationReferences(data){
 assert(data?.schemaVersion===1&&Array.isArray(data.records)&&Array.isArray(data.scans),'invalid format');
 const a=data.author;assert(a?.id==='633bed72000000001802c0a2'&&isText(a.name,80)&&a.platform==='小红书'&&a.profile==='https://www.xiaohongshu.com/user/profile/'+a.id,'invalid author attribution');
 let last='';const dates=new Set();for(const s of data.scans){assert(isDay(s.date)&&s.date>last&&['partial','unavailable','checked'].includes(s.coverage)&&Number.isSafeInteger(s.observedNotes)&&s.observedNotes>=0&&Number.isSafeInteger(s.reportedTotal)&&s.reportedTotal>=s.observedNotes&&isText(s.note,500),'invalid scan');last=s.date;dates.add(s.date);}
 const ids=new Set();for(const r of data.records){
 assert(r&&idPattern.test(r.id)&&!ids.has(r.id),'duplicate/invalid note ID');ids.add(r.id);
 assert(isText(r.title,160)&&isText(r.learningPrompt,300)&&Object.hasOwn(animationCategories,r.category),'invalid record');
 assert(dates.has(r.verifiedAt)&&(r.publishedAt===null||isDay(r.publishedAt)&&r.publishedAt<=r.verifiedAt),'invalid date');
 assert(['profile','detail'].includes(r.evidence),'invalid evidence level');
 assert(r.durationSeconds===undefined||r.evidence==='detail'&&Number.isSafeInteger(r.durationSeconds)&&r.durationSeconds>0,'unverified duration');
 assert(r.sourceCredit===undefined||r.evidence==='detail'&&isText(r.sourceCredit,300),'unverified source credit');
 // No external assets, tokens, copied content or raw HTML. Search links are generated from the exact title.
 assert(Object.keys(r).every(k=>['id','title','category','learningPrompt','verifiedAt','publishedAt','evidence','durationSeconds','sourceCredit','shareUrl'].includes(k)),'unexpected record field');
 if(r.shareUrl!==undefined){const u=new URL(r.shareUrl);assert(r.evidence==='detail'&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.hostname==='xhslink.com'&&/^\/a\/[A-Za-z0-9]+$/.test(u.pathname),'share link must be verified official short link with no query');}
 }
 return data;
}
