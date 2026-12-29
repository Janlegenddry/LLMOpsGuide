export const domains = {infra:'AI Infra',podcast:'AI 播客',popular:'AI 科普','train-infer':'大模型训练与推理',model:'大模型',aigc:'AIGC / AI',career:'AI Infra 转型',sglang:'SGLang',vllm:'vLLM'};
export const platforms = {bili:'B站',zhihu:'知乎',podcast:'播客',xhs:'小红书',wechat:'公众号',youtube:'YouTube',github:'GitHub', 'creator-site':'作者技术站'};
export const states={checked:'已巡检',partial:'部分覆盖',unverified:'身份待核验',unavailable:'访问受限'};
export const types={video:'视频',podcast:'播客',article:'文章'};
export const evidences={direct:'原节目核验',archive:'公开存档核验 · 原页受限','creator-site':'作者官网核验',metadata:'官方元数据核验'};
const hosts=new Set(['space.bilibili.com','www.bilibili.com','api.bilibili.com','www.zhihu.com','zhuanlan.zhihu.com','www.xiaohongshu.com','podcasts.apple.com','www.xiaoyuzhoufm.com','mp.weixin.qq.com','freewechat.com','github.com','www.waytoagi.com','unclemoon.ai','www.youtube.com','princepride.github.io','zhaochenyang20.github.io']);
const originalHosts={bili:['www.bilibili.com'],zhihu:['www.zhihu.com','zhuanlan.zhihu.com'],podcast:['www.xiaoyuzhoufm.com','podcasts.apple.com'],xhs:['www.xiaohongshu.com'],wechat:['mp.weixin.qq.com'],youtube:['www.youtube.com'],github:['github.com'],'creator-site':['princepride.github.io','zhaochenyang20.github.io','unclemoon.ai']};
const supplementalPlatforms=new Set(['youtube','github','creator-site']);
const need=(ok,msg)=>{if(!ok)throw new Error('Creators: '+msg);};
const str=v=>typeof v==='string'&&v.trim().length>0;
const key=(o,k)=>Object.hasOwn(o,k);
const slug=v=>str(v)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
function date(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
function url(v){
 need(str(v),'missing source URL');
 const u=new URL(v);
 need(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname),'unapproved source URL '+u.hostname);
 const params=u.hostname==='mp.weixin.qq.com'?['__biz','mid','idx','sn']:u.hostname==='podcasts.apple.com'?['i']:u.hostname==='api.bilibili.com'?['bvid']:u.hostname==='www.youtube.com'&&u.pathname==='/watch'?['v']:u.hostname==='www.youtube.com'&&u.pathname==='/feeds/videos.xml'?['channel_id']:[];
 for(const k of u.searchParams.keys())need(params.includes(k),'unapproved URL parameter '+k);
 need(!u.hash,'unexpected URL fragment');
 if(u.hostname==='www.youtube.com'&&u.pathname==='/watch')need(/^[A-Za-z0-9_-]{11}$/.test(u.searchParams.get('v')||''),'YouTube original video ID');
 if(u.hostname==='www.youtube.com'&&u.pathname==='/feeds/videos.xml')need(/^UC[A-Za-z0-9_-]{22}$/.test(u.searchParams.get('channel_id')||''),'YouTube feed channel ID');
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
   need(supplementalPlatforms.has(ch.platform)?ch.supplemental===true:!ch.supplemental,'supplemental source must remain distinct '+c.id);
   if(ch.supplemental)need(ch.identity==='verified'&&str(ch.accountId),'supplemental source requires verified identity '+c.id);
   if(ch.feed){need(ch.supplemental===true,'feed is an explicit supplemental source');const f=url(ch.feed);need((f.hostname==='github.com'&&/^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/commits\/main\.atom$/.test(f.pathname))||(f.hostname==='www.youtube.com'&&f.pathname==='/feeds/videos.xml'),'approved read-only feed type');if(ch.platform==='youtube')need(f.hostname==='www.youtube.com'&&f.searchParams.get('channel_id')===ch.accountId,'feed identity mismatch');}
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
  need(r.dateKind===undefined||r.dateKind==='published'||r.dateKind==='revision','date kind '+r.id);
  if(r.dateKind==='revision')need(r.platform==='github'&&str(r.revisionAt)&&!r.publishedAt,'revision is not publication '+r.id);else need(!r.revisionAt,'revision timestamp requires revision kind '+r.id);
  if(r.revisionAt)need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(r.revisionAt)&&!isNaN(Date.parse(r.revisionAt))&&new Date(Date.parse(r.revisionAt)+8*3600000).toISOString().slice(0,10)===r.date,'Beijing revision date '+r.id);
  if(r.publishedAt){need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(r.publishedAt)&&!isNaN(Date.parse(r.publishedAt))&&new Date(Date.parse(r.publishedAt)+8*3600000).toISOString().slice(0,10)===r.date,'Beijing publication date '+r.id)}
  const u=url(r.url);need(originalHosts[r.platform].includes(u.hostname),'original link does not match platform');
  const channel=c.channels.find(ch=>ch.platform===r.platform);
  if(r.platform==='youtube')need(u.pathname==='/watch'&&u.searchParams.has('v'),'canonical YouTube watch URL');
  if(r.dateKind==='revision')need(u.hostname==='github.com'&&u.pathname.startsWith('/'+channel.accountId+'/blob/')&&/\/blob\/[a-f0-9]{40}\/.+/.test(u.pathname),'fixed repository revision URL');
  const canonical=u.hostname==='www.youtube.com'?'youtube:'+u.searchParams.get('v'):u.hostname==='github.com'&&r.platform==='github'?u.hostname+u.pathname.replace(/\/blob\/[a-f0-9]{40}\//,'/blob/revision/'):u.hostname==='mp.weixin.qq.com'?u.hostname+u.pathname+'?'+['__biz','mid','idx'].map(k=>u.searchParams.get(k)).join('/') : u.hostname+u.pathname.replace(/\/$/,'')+(u.hostname==='podcasts.apple.com'?'?i='+u.searchParams.get('i'):'');
  need(!urls.has(canonical),'duplicate original URL '+r.id);urls.add(canonical);
  need(['recent','history'].includes(r.kind)&&key(evidences,r.evidence),'record classification '+r.id);url(r.evidenceUrl);
  if(r.guests)need(Array.isArray(r.guests)&&new Set(r.guests).size===r.guests.length&&r.guests.every(g=>ids.has(g)&&g!==r.creatorId),'guest identity '+r.id);
 }
 return data;
}
export function orderedCreatorsRecords(data){return [...data.records].sort((a,b)=>b.date.localeCompare(a.date)||(b.publishedAt||b.revisionAt||'').localeCompare(a.publishedAt||a.revisionAt||'')||a.id.localeCompare(b.id))}
