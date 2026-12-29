// Group only explicitly curated same-event or known status-sync records in
// the default overview. The public per-ID ledger remains unchanged.
const explicitStatusSync = [
 {day:'2026-12-28',primaryId:'kimi-k3-2-flash-first-party-api',
  aliasIds:['kimi-k3-2-flash-api','kimi-k3-2-flash-product-release']},
];
export function dailyEventPairs(rows,aihotRecords){
 const same=new Map(aihotRecords.filter(r=>r.sameEvent===true&&r.category==='model'&&/^\/sota\/#[a-z0-9-]+$/.test(r.related||'')).map(r=>[r.id,r.related.slice('/sota/#'.length)]));
 const primaryByDay=new Map(rows.filter(r=>r.category==='sota').map(r=>[r.day+':'+r.id,r]));
 const pairs=[];
 for(const sync of explicitStatusSync){
  const primary=primaryByDay.get(sync.day+':'+sync.primaryId);
  if(primary?.change!=='new')continue;
  for(const id of sync.aliasIds){
   const alias=primaryByDay.get(sync.day+':'+id);
   if(alias?.change==='updated')pairs.push({aliasKey:alias.key,primaryKey:primary.key,day:sync.day,kind:'status-sync'});
  }
 }
 for(const row of rows){
  if(row.category!=='aihot'||!same.has(row.id))continue;
  const primary=primaryByDay.get(row.day+':'+same.get(row.id));
  if(!primary)continue;
  const sync=pairs.find(pair=>pair.aliasKey===primary.key&&pair.day===row.day);
  pairs.push({aliasKey:row.key,primaryKey:sync?.primaryKey||primary.key,day:row.day,kind:'aihot'});
 }
 return pairs;
}
