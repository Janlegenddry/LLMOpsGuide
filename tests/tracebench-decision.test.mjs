import test from'node:test';import assert from'node:assert/strict';import {decisionMetrics,replayToy,pct} from '../src/lib/tracebench-decision.mjs';
test('micro short TTFT and replay all-request TTFT have opposing directions',()=>{assert(pct(155,85)<0);assert(pct(371,443)>0);assert.notEqual(decisionMetrics[0].scope,decisionMetrics[1].scope)});
test('fixed-fast arrivals complete with no backlog',()=>{const r=replayToy('fixed',1);assert.deepEqual(r.map(x=>x.latency),[1,1,1]);assert.equal(r[2].finish,3)});
test('fixed-slow retains starts and observes queue growth',()=>{const r=replayToy('fixed',2);assert.deepEqual(r.map(x=>x.due),[0,1,2]);assert.deepEqual(r.map(x=>x.latency),[2,3,4]);assert.deepEqual(r.map(x=>x.wait),[0,1,2]);assert.equal(r[2].finish,6)});
test('closed-slow hides queue by shifting arrivals but same drain',()=>{const r=replayToy('closed',2);assert.deepEqual(r.map(x=>x.due),[0,2,4]);assert.deepEqual(r.map(x=>x.latency),[2,2,2]);assert.equal(r[2].finish,6)});
test('closed-fast control matches fixed-fast',()=>{assert.deepEqual(replayToy('closed',1),replayToy('fixed',1));assert.throws(()=>replayToy('other',2))});
