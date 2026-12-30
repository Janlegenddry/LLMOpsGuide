import test from'node:test';import assert from'node:assert/strict';import{turnGate,bodies}from'../src/lib/pd-turn-gate.mjs';
test('candidate all nine bad bodies reject cold/warm with no commit',()=>{for(const state of['cold','warm'])for(const body of bodies.slice(0,9)){let x=turnGate({state,body});assert.equal(x.status,502);assert.equal(x.turns,state==='cold'?0:1)}});
test('baseline six of nine false successes in both states',()=>{for(const state of['cold','warm'])assert.equal(bodies.slice(0,9).filter(body=>turnGate({version:'baseline',state,body}).leak).length,6)});
test('old error+miss warm retry observed, candidate only D',()=>{assert.deepEqual(turnGate({version:'baseline',state:'warm',body:'error_miss'}).ports,['D','P','D']);assert.deepEqual(turnGate({state:'warm',body:'error_miss'}).ports,['D'])});
test('tool and text both accepted; no text requirement',()=>{assert.equal(turnGate({body:'tool'}).turns,1);assert.equal(turnGate({body:'text'}).status,200)});
test('candidate shape-only false success vs hypothetical strict',()=>{assert.equal(turnGate({body:'shape_only'}).leak,true);let x=turnGate({body:'shape_only',strict:true});assert.equal(x.status,502);assert.equal(x.hypothetical,true);assert.equal(x.measured,false)});
test('baseline unmeasured controls not claimed observed',()=>{assert.equal(turnGate({version:'baseline',body:'text'}).measured,false)});
