import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/mooncake-ipc-idle-fixture.json',import.meta.url)));
test('fixed C++ fake CUDA lifecycle: pin, idle cutoff, failed close retry and opening device',()=>{
const i=f.rows.filter(x=>x.kind==='I'),r=f.rows.filter(x=>x.kind==='R'),b=f.rows.filter(x=>x.kind==='B'),p=f.rows.filter(x=>x.kind==='P');
assert.equal(i.length,32);assert.equal(r.length,8);assert.equal(b.length,2);assert.equal(p.length,11);assert.equal(i.filter(x=>x.retained).length,8);
for(const x of i){const retained=x.status===3&&x.drainFail;assert.equal(x.retained,retained);assert.equal(x.activeAfterFirst,+(retained||x.early||x.closeFail));assert.equal(x.closesFirst,+( !retained&&!x.early));assert.equal(x.activeAfterRetry,+retained);assert.equal(x.closesTotal,retained?0:x.closeFail&&!x.early?2:1)}
for(const x of r){assert.equal(x.resetRc,x.pin||x.closeFail?-1:0);assert.equal(x.retiredFirst,+x.pin);assert.equal(x.activeAfterRetry,1);assert.equal(x.closesTotal,x.closeFail?3:2);assert.equal(x.callerDevice,7)}
assert.deepEqual(b.map(x=>[x.openingDevice,x.closeDevice]),[[0,7],[1,7]]);assert.deepEqual(p.map(x=>x.seconds),[60,0,1,60,86400,86400,60,60,60,60,60]);
});
