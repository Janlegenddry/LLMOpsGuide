import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyEventPairs} from '../src/lib/daily-event-pairs.mjs';
import {aihotSourceDate,significantDigest} from '../src/lib/home-updates.mjs';
const row=(category,id,day,change='new')=>({category,id,key:category+':'+id,day,change});
const open='kimi-k3-2-flash-api',product='kimi-k3-2-flash-product-release',first='kimi-k3-2-flash-first-party-api';
const hot={id:'kimi-hot',category:'model',related:'/sota/#'+open,sameEvent:true};
test('daily same-event grouping is explicit, same-day and flattened through known API status sync only',()=>{
 const day='2026-12-28',rows=[row('sota',first,day),row('sota',open,day,'updated'),row('sota',product,day,'updated'),row('aihot',hot.id,day,'updated'),
 row('sota','kimi-new-weights',day),row('radar','kimi-article',day),row('aihot','m4-preview',day)];
 const pairs=dailyEventPairs(rows,[hot,{id:'m4-preview',category:'model',related:'/sota/#'+first}]);
 assert.equal(pairs.length,3);
 assert.deepEqual(pairs.map(p=>p.aliasKey).sort(),['aihot:kimi-hot','sota:'+open,'sota:'+product].sort());
 assert.ok(pairs.every(p=>p.primaryKey==='sota:'+first));
 assert.deepEqual(dailyEventPairs([row('sota',open,'2026-12-26'),row('aihot',hot.id,'2026-12-27')],[hot]),[]);
 assert.equal(dailyEventPairs([row('sota',open,'2026-12-26'),row('aihot',hot.id,'2026-12-26')],[hot])[0].primaryKey,'sota:'+open);
 assert.deepEqual(dailyEventPairs([row('sota',first,day,'updated'),row('sota',open,day,'updated')],[hot]),[]);
 assert.equal(rows.length,7);
});
test('AIHOT original post day uses Beijing time, and cross-links/verification alone do not create revisions',()=>{
 const r={firstSeen:'2026-12-27',posts:[{publishedAt:'2026-12-25T19:44:32.030Z'},{publishedAt:'2026-12-26T03:00:00.000Z'}],summary:'same text',verifiedAt:'2026-12-27T00:00:00Z'};
 assert.equal(aihotSourceDate(r),'2026-12-26');
 assert.equal(aihotSourceDate({firstSeen:'2026-12-27',posts:[]}),null);
 assert.equal(significantDigest(r,'aihot'),significantDigest({...r,related:'/sota/#x',sameEvent:true,verifiedAt:'2026-12-28T00:00:00Z'},'aihot'));
 assert.notEqual(significantDigest(r,'aihot'),significantDigest({...r,summary:'substantive correction'},'aihot'));
});
