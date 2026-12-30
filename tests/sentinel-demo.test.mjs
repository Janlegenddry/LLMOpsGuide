import {test} from'node:test';import assert from'node:assert/strict';
import{sentinelDemo,sentinelCases}from'../src/lib/sentinel-demo.mjs';
test('independent sentinel prevents conflicts or unapproved exposure and respects aggregate budget',()=>{
 for(const id of ['conflict','unapproved'])for(let p=0;p<=4;p++){const x=sentinelDemo(id,p);assert.equal(x.result,'blocked');assert.equal(x.active,0);assert(!x.locked);assert(x.rows.every(r=>r.status==='not-run'))}
 const x=sentinelDemo('budget',4);assert.equal(x.active,5);assert.equal(x.result,'held');assert.equal(x.rows[2].status,'held');assert.equal(x.rows[3].status,'not-run')
});
test('failed, missing, stale or global stop evidence rolls back and cannot expose a later stage',()=>{
 for(const [id,index]of [['regression',1],['missing',2],['stale',1],['stop',2]]){const x=sentinelDemo(id,4);assert.equal(x.result,'rollback');assert.equal(x.active,0);assert(!x.locked);assert.equal(x.rows[index].status,'rollback');assert(x.rows.slice(index+1).every(r=>r.status==='not-run'))}
 for(let p=0;p<=4;p++){const x=sentinelDemo('clean',p);assert.equal(x.active,[0,1,5,20,50][p]);assert.equal(x.result,p===0?'ready':p===4?'qualified':'stage-pass')}
 for(const id of Object.keys(sentinelCases))for(let p=0;p<=4;p++){const x=sentinelDemo(id,p);assert(x.active<=sentinelCases[id].budget);assert(x.rows.filter(r=>r.status==='pass').length<=p)}
});
