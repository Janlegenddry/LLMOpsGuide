import test from'node:test';import assert from'node:assert/strict';import{scoreGate}from'../src/lib/rollout-score-gate.mjs';
test('28 nonstream actual fixture matrix eight reject',()=>{let n=0;for(const score of['finite','positive','zero','nan','posinf','neginf','none'])for(const ask of[true,false])for(const batch of[true,false])n+=scoreGate({score,ask,batch}).reject;assert.equal(n,8)});
test('four stream invalid controls remain null 200',()=>{for(const score of['nan','posinf','neginf','none']){const s=scoreGate({score,stream:true});assert.equal(s.status,'200');assert.equal(s.serialized,'null')}});
test('absent list candidate 200 but insufficient data',()=>{let x=scoreGate({score:'absent'});assert.equal(x.status,'200');assert.equal(x.trainingUsable,false)});
test('finite positive passes candidate not probability contract',()=>{let x=scoreGate({score:'positive'});assert.equal(x.reject,false);assert.equal(x.trainingUsable,false)});
test('strict teaching checks absent or nonfinite',()=>{assert.equal(scoreGate({score:'absent',strict:true}).status,'500');assert.equal(scoreGate({stream:true,strict:true}).status,'SSE error (teaching)')});
test('batch rejects all when requested nonstream invalid',()=>{assert.equal(scoreGate({batch:true}).wholeBatch,true);assert.equal(scoreGate({batch:true,ask:false}).wholeBatch,false)});
