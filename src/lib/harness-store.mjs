const categories=['skills','prompt','evaluation','animation','workflow'];
const origins=['practice','reference','hypothesis'];
const key=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const privatePattern=/(?:https?:\/\/[^\s]*(?:antfin\.com|alipay\.com|\.internal\b|\.corp\b)|\/Users\/[^\s]+|file:\/\/\/|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY|sk-[A-Za-z0-9]{24,}|ghp_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16})/i;
const text=(v,max=3000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!privatePattern.test(v);
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function link(s){try{const u=new URL(s);return typeof s==='string'&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/(?:^|\.)(?:localhost|local|internal|intranet|lan|home|test|invalid|example|antfin\.com|alipay\.com)$/i.test(u.hostname)&&!/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)&&!privatePattern.test(s)&&![...u.searchParams.keys()].some(k=>/token|auth|sig|key|credential|session|secret|password/i.test(k));}catch{return false;}}
export function validateHarness(data){
 if(data?.schemaVersion!==1||!Array.isArray(data.records))throw Error('Harness schema invalid');
 const seen=new Set();
 for(const r of data.records){
  if(!key.test(r.id)||seen.has(r.id)||!categories.includes(r.category)||!origins.includes(r.origin)||r.visibility!=='public'||r.containsPrivateData!==false)throw Error('Harness id, classification or public boundary invalid: '+r.id);
  seen.add(r.id);
  if(!date(r.date)||!date(r.updatedAt)||r.updatedAt<r.date)throw Error('Harness dates invalid: '+r.id);
  for(const [k,max] of Object.entries({title:120,summary:350,problem:1000,validation:1500,counterexample:1000,boundary:1500,template:3500}))if(!text(r[k],max))throw Error('Harness invalid '+k+': '+r.id);
  if(!Array.isArray(r.steps)||r.steps.length<2||r.steps.length>9||!r.steps.every(s=>text(s,1000)))throw Error('Harness steps incomplete: '+r.id);
  if(!Array.isArray(r.sources)||!r.sources.length||r.sources.length>8||!r.sources.every(s=>text(s?.label,150)&&link(s?.url)))throw Error('Harness evidence links invalid: '+r.id);
 }
 return data;
}
