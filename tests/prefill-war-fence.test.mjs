import test from 'node:test';import assert from 'node:assert/strict';import{warFence,warCases}from'../src/lib/prefill-war-fence.mjs';
test('transfer-only preserves pending through midwait',()=>{const f=warFence('transfer');assert(f.pending&&!f.mid);assert.match(f.stages[3][1],/队列 → 结算/)});
test('intake and pump flush during wait',()=>{for(const id of ['intake','pump']){const f=warFence(id);assert(f.pending&&f.mid)}});
test('unified memory forces immediate fence',()=>{const f=warFence('unified');assert(!f.pending&&!f.mid);assert.equal(f.launch,'立即WAR')});
test('noncoarse L2 waits for launched forward',()=>{const f=warFence('loadback');assert(!f.pending);assert.match(f.launch,/wait_for_launched_forward/)});
test('parked shared rebind with None requires event before checksum and sender',()=>{const f=warFence('rebound');assert(f.rebound);assert.match(f.stages[2][1],/event → checksum wait → sender wait/)});
test('private parked lacks extra rebind fence',()=>{assert(!warFence('private').rebound)});
test('all cases have four ordered states and reject invalid',()=>{for(const c of warCases)assert.equal(warFence(c.id).stages.length,4);assert.throws(()=>warFence('invalid'))});
