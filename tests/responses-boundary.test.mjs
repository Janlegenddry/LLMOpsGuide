import test from'node:test';import assert from'node:assert/strict';import{view}from'../src/lib/responses-boundary.mjs';
test('first tool closes at next index vs EOS',()=>{assert.equal(view({version:'base'}).firstStatus,'in_progress');assert.equal(view().firstStatus,'completed');assert.equal(view().firstDone,3)});
test('length suppressed tail does not corrupt first item',()=>{assert.equal(view({version:'base',step:5}).firstStatus,'incomplete');assert.equal(view({step:5}).firstStatus,'completed')});
test('actual first truncated unchanged',()=>{assert.equal(view({n:1,step:3}).firstStatus,'incomplete');assert.equal(view({version:'base',n:1,step:3}).firstStatus,'incomplete')});
test('parallel true and None expose three tools',()=>{for(const flag of[true,null])assert.equal(view({flag,n:3,step:7}).visible,3)});
test('all 36 actual new stream and nonstream status align',()=>{for(const flag of[false,true,null])for(const n of[1,2,3])for(const text of[true,false])for(const reason of['stop','length']){const x=view({flag,n,text,reason,step:99});assert.deepEqual(x.items.map(i=>[i.id,i.status]),x.nonstream);assert.equal(x.done,x.items.length)}});
test('no suppressed output and step clamped',()=>{const a=view({n:3,step:99});assert.equal(a.visible,1);assert.equal(a.at,a.max);assert.equal(view({step:0,text:true}).firstStatus,'not_started')});
