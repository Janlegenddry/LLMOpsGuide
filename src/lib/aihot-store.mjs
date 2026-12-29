export const categories = { model:'模型', product:'产品', agent:'Agent / Infra', paper:'研究论文', industry:'行业', opinion:'观点 / 技巧' };
export const statuses = { confirmed:'事实已核验', attributed:'作者观点' };
const DAY = 86400000;
const assert = (condition, message) => { if (!condition) throw new Error('AI hotspot: '+message); };
const text = (s, max=1000) => typeof s==='string' && s.trim().length>0 && s.length<=max && !/[\u0000-\u001f]/.test(s) && !/<\/?(?:script|iframe|html|img)\b/i.test(s);
const date = s => typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const timestamp = s => typeof s==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString()===s.replace(/(?<!\.\d{3})Z$/,'.000Z');
export const beijingDate = s => new Date(Date.parse(s)+8*3600000).toISOString().slice(0,10);
function publicURL(s) {
  const u=new URL(s);
  assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hostname.startsWith('[')&&!/^\d/.test(u.hostname)&&u.hostname.includes('.')&&!/\.(?:local|internal|localhost|test|invalid)$/.test(u.hostname),'unsafe external URL');
  return u;
}
export function validateAIHot(data) {
  assert(data?.schemaVersion===1 && Array.isArray(data.records)&&Array.isArray(data.scans),'invalid schema');
  const scanDates=new Set(), ids=new Set(), postIds=new Set(), events=new Set();
  let previous='';
  for(const scan of data.scans) {
    assert(date(scan.date)&&timestamp(scan.checkedAt)&&beijingDate(scan.checkedAt)===scan.date&&scan.date>previous&&!scanDates.has(scan.date),'invalid scan date/order');
    assert(['partial','unavailable','checked'].includes(scan.coverage)&&text(scan.note,450),'invalid coverage');
    scanDates.add(scan.date);previous=scan.date;
  }
  for(const r of data.records) {
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)&&!ids.has(r.id),'invalid/duplicate event ID');ids.add(r.id);
    assert(Object.hasOwn(categories,r.category)&&Object.hasOwn(statuses,r.status),'invalid category/status');
    assert(date(r.firstSeen)&&scanDates.has(r.firstSeen)&&timestamp(r.verifiedAt)&&beijingDate(r.verifiedAt)>=r.firstSeen,'invalid record date');
    assert(text(r.title,160)&&text(r.summary,650)&&text(r.why,650),'missing editorial content');
    const title=r.title.normalize('NFKC').trim().toLowerCase();assert(!events.has(title),'duplicate event title');events.add(title);
    assert(Array.isArray(r.posts)&&r.posts.length>0&&Array.isArray(r.evidence)&&r.evidence.length>0,'missing X or evidence links');
    for(const p of r.posts) {
      const url=publicURL(p.url);
      const match=url.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d{16,22})$/);
      assert(url.hostname==='x.com'&&match&&!url.hash&&match[1].toLowerCase()===p.account.toLowerCase()&&!postIds.has(match[2]),'invalid/duplicate X post');
      postIds.add(match[2]);
      assert(timestamp(p.publishedAt)&&Date.parse(p.publishedAt)<=Date.parse(r.verifiedAt)&&['oembed','direct'].includes(p.verifiedVia),'invalid post evidence/time');
      const ms=Number((BigInt(match[2])>>22n)+1288834974657n);
      assert(Math.abs(ms-Date.parse(p.publishedAt))<1000,'post ID/time mismatch');
    }
    const urls=new Set();
    for(const e of r.evidence){const u=publicURL(e.url);assert(text(e.label,120)&&!urls.has(u.href)&&u.hostname!=='aihot.news','invalid evidence');urls.add(u.href);}
    if(r.related!==undefined) assert(/^(?:\/(?:sota|radar)\/(?:[a-z0-9-]+\/)?(?:#[a-z0-9-]+)?|\/harness\/#[a-z0-9-]+)$/.test(r.related),'invalid related page');
    if(r.sameEvent!==undefined) assert(r.sameEvent===true&&r.category==='model'&&typeof r.related==='string'&&/^\/sota\/#[a-z0-9-]+$/.test(r.related),'invalid same-event relationship');
  }
  return data;
}
// One latest post per account, within the 48 h observation window, with 24 h half-life.
// This is not X-wide popularity and doesn't include external corroboration as discussion volume.
export function observedHeat(record, checkedAt) {
  const now=Date.parse(checkedAt), unique=new Map();
  for(const p of record.posts){const age=now-Date.parse(p.publishedAt);if(age<0||age>2*DAY)continue;const account=p.account.toLowerCase();unique.set(account,Math.max(unique.get(account)||0,2**(-age/DAY)));}
  return {count:unique.size,score:[...unique.values()].reduce((a,b)=>a+b,0)};
}
export function rankAIHot(records, checkedAt) { return [...records].sort((a,b)=>observedHeat(b,checkedAt).score-observedHeat(a,checkedAt).score || b.verifiedAt.localeCompare(a.verifiedAt)||a.id.localeCompare(b.id)); }
