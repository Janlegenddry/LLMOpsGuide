import test from'node:test';import assert from'node:assert/strict';
import{traceFrame,toolFrame,prefixFrame,renderTrace}from'../src/lib/agent-trace-walkthrough.ts';
test('fan-in starts two roots, waits for both signals, then replaces exact messages and sends child',()=>{
 let s=traceFrame('fan-in',1);assert.equal(s.sent,2);assert.equal(s.childNode.state,'waiting');assert.equal(s.successParents,0);
 s=traceFrame('fan-in',2);assert.equal(s.successParents,1);assert.equal(s.childNode.state,'waiting');assert.deepEqual(s.messages,['aaa','bbb']);
 s=traceFrame('fan-in',3);assert.equal(s.successParents,2);assert.equal(s.childNode.state,'ready');assert.equal(s.substituted,false);
 s=traceFrame('fan-in',4);assert.deepEqual(s.messages,['AAA*','BBB*']);assert.equal(s.childNode.state,'ready');assert.deepEqual(s.exactIndices,[0,1]);
 s=traceFrame('fan-in',5);assert.equal(s.sent,3);assert.equal(s.childNode.state,'sent');
});
test('partial text edge waits, does not replace substring; failure propagates to unsent same-session events only',()=>{
 let s=traceFrame('partial',2);assert.equal(s.total,1);assert.equal(s.successParents,1);assert.deepEqual(s.exactIndices,[]);
 s=traceFrame('partial',5);assert.equal(s.childNode.id,'P');assert.deepEqual(s.messages,['prefix aaa suffix']);assert.equal(s.substituted,false);
 s=traceFrame('failure',2);assert.equal(s.parentNodes[0].state,'failed');assert.equal(s.sessionFailed,false);assert.equal(s.parentNodes[1].state,'sent');
 s=traceFrame('failure',3);assert.equal(s.sessionFailed,true);assert.equal(s.childNode.state,'skipped');assert.equal(s.notifications,1);assert.equal(s.d.state,'preflight');
 s=traceFrame('failure',5);assert.equal(s.d.state,'skipped');assert.equal(s.e.state,'sent');assert.equal(s.parentNodes[1].state,'sent');assert.equal(s.skipped,2);assert.equal(s.notifications,1);assert.equal(s.sent,3);
});
test('tool IDs follow names after live reorder, recorded outputs remain and tools not executed',()=>{
 const s=toolFrame(5);assert.deepEqual(s.live.map(r=>r.name),['list','read']);assert.deepEqual(s.result.map(r=>r.tool_call_id),['new-a','new-b']);assert.deepEqual(s.result.map(r=>r.content),['REC_READ','REC_LIST']);assert.equal(s.executed,0);
 assert.equal(toolFrame(2).replaced,false);
});
test('duplicate marker changes unique message text only; no tokenizer/KV assertion',()=>{
 const s=prefixFrame(5);assert.equal(s.original.system,'COMMON SYSTEM');assert.equal(s.duplicate.system,'[SESS:two] COMMON SYSTEM');assert.equal(s.duplicate.user,'[SESS:two] session task');assert.equal(s.toolSchemaChanged,false);assert.equal(s.tokenizerRun,false);
 assert.match(renderTrace('prefix',5),/data-tokenizer-run="false"/);
 assert.match(renderTrace('failure',5),/data-notifications="1"/);assert.match(renderTrace('failure',5),/不宣称取消/);
});
