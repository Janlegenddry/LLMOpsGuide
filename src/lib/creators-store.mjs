export const domains = {infra:'AI Infra',podcast:'AI 播客',popular:'AI 科普','train-infer':'大模型训练与推理',model:'大模型',aigc:'AIGC / AI',career:'AI Infra 转型',sglang:'SGLang',vllm:'vLLM'};
export const platforms = {bili:'B站',zhihu:'知乎',podcast:'播客',xhs:'小红书',wechat:'公众号'};
export const states={checked:'已巡检',partial:'部分覆盖',unverified:'身份待核验',unavailable:'访问受限'};
export const types={video:'视频',podcast:'播客',article:'文章'};
export const evidences={direct:'原节目核验',archive:'公开存档核验 · 原页受限','creator-site':'作者官网核验',metadata:'官方元数据核验'};
const hosts=new Set(['space.bilibili.com','www.bilibili.com','api.bilibili.com','www.zhihu.com','zhuanlan.zhihu.com','www.xiaohongshu.com','podcasts.apple.com','www.xiaoyuzhoufm.com','mp.weixin.qq.com','freewechat.com','github.com','www.waytoagi.com','unclemoon.ai']);
const originalHosts={bili:['www.bilibili.com'],zhihu:['www.zhihu.com','zhuanlan.zhihu.com'],podcast:['www.xiaoyuzhoufm.com','podcasts.apple.com'],xhs:['www.xiaohongshu.com'],wechat:['mp.weixin.qq.com']};
const need=(ok,msg)=>{if(!ok)throw new Error('Creators: '+msg);};
const str=v=>typeof v==='string'&&v.trim().length>0;
const key=(o,k)=>Object.hasOwn(o,k);
const slug=v=>str(v)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
function date(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
function url(v){
 need(str(v),'missing source URL');
 const u=new URL(v);
 need(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname),'unapproved source URL '+u.hostname);
 const params=u.hostname==='mp.weixin.qq.com'?['__biz','mid','idx','sn']:u.hostname==='podcasts.apple.com'?['i']:u.hostname==='api.bilibili.com'?['bvid']:[];
 for(const k of u.searchParams.keys())need(params.includes(k),'unapproved URL parameter '+k);
 need(!u.hash,'unexpected URL fragment');
 return u;
}
export function validateCreators(data){
 need(data?.schemaVersion===1&&Array.isArray(data.creators)&&Array.isArray(data.records)&&Array.isArray(data.scans)&&data.scans.length,'schema');
 const ids=new Map(), recordIds=new Set(), urls=new Set();
 let previous='';
 for(const scan of data.scans){need(date(scan.date)&&scan.date>previous&&str(scan.note),'scan date/note');previous=scan.date}
 for(const c of data.creators){
  need(slug(c.id)&&!ids.has(c.id)&&str(c.name)&&key(domains,c.domain)&&Array.isArray(c.channels)&&c.channels.length,'creator '+c.id);
  ids.set(c.id,c); const seen=new Set();
  for(const ch of c.channels){
   need(key(platforms,ch.platform)&&!seen.has(ch.platform)&&key(states,ch.state)&&str(ch.note),'channel '+c.id);
   seen.add(ch.platform);if(ch.url)url(ch.url);if(ch.evidence)url(ch.evidence);
   need(['verified','unverified'].includes(ch.identity),'identity status '+c.id);
   if(ch.identity==='verified')need(str(ch.accountId)&&str(ch.url),'verified identity requires stable account ID and source URL '+c.id);
   else need(!ch.accountId,'unverified identity may not bind an account ID '+c.id);
  }
 }
 for(const r of data.records){
  const c=ids.get(r.creatorId);
  need(slug(r.id)&&!recordIds.has(r.id)&&c,'record '+r.id);recordIds.add(r.id);
  need(c.channels.some(ch=>ch.platform===r.platform)&&key(types,r.type),'record platform/type '+r.id);
  need(str(r.title)&&str(r.summary)&&str(r.why)&&date(r.date)&&r.date<=previous,'record text/date '+r.id);
  if(r.publishedAt){need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(r.publishedAt)&&!isNaN(Date.parse(r.publishedAt))&&new Date(Date.parse(r.publishedAt)+8*3600000).toISOString().slice(0,10)===r.date,'Beijing publication date '+r.id)}
  const u=url(r.url);need(originalHosts[r.platform].includes(u.hostname),'original link does not match platform');
  const canonical=u.hostname==='mp.weixin.qq.com'?u.hostname+u.pathname+'?'+['__biz','mid','idx'].map(k=>u.searchParams.get(k)).join('/') : u.hostname+u.pathname.replace(/\/$/,'')+(u.hostname==='podcasts.apple.com'?'?i='+u.searchParams.get('i'):'');
  need(!urls.has(canonical),'duplicate original URL '+r.id);urls.add(canonical);
  need(['recent','history'].includes(r.kind)&&key(evidences,r.evidence),'record classification '+r.id);url(r.evidenceUrl);
  if(r.guests)need(Array.isArray(r.guests)&&new Set(r.guests).size===r.guests.length&&r.guests.every(g=>ids.has(g)&&g!==r.creatorId),'guest identity '+r.id);
 }
 return data;
}
export function orderedCreatorsRecords(data){return [...data.records].sort((a,b)=>b.date.localeCompare(a.date)||(b.publishedAt||'').localeCompare(a.publishedAt||'')||a.id.localeCompare(b.id))}
