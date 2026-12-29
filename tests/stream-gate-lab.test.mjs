import test from 'node:test';import assert from 'node:assert/strict';import {parseDataSSE,streamScenarios,inspectStream} from '../src/lib/stream-gate-lab.ts';
const inspect=k=>inspectStream(k,streamScenarios[k].packets.length);
test('SSE framing handles CR and LF, multiline data, comments, no final blank line',()=>{
 assert.deepEqual(parseDataSSE(': heartbeat\r\ndata: one\r\ndata: two\r\n\r\ndata: missing\r\n'),['one\ntwo']);
 assert.deepEqual(parseDataSSE('data: [DONE]\n'),[]);assert.deepEqual(parseDataSSE('data: [DONE]\n\n'),['[DONE]']);
 assert.deepEqual(parseDataSSE('data: a\r\rdata: b\n\ndata: c'),['a','b']);
});
test('normal terminal with usage; frames != tokens and reasoning != final text',()=>{
 const x=inspect('normal');assert.equal(x.protocol,'协议终态齐全');assert.match(x.business,/文本可验收/);assert.equal(x.text,'结果是 36。');assert.equal(x.usage,13);assert.notEqual(x.usage,x.choices);assert.equal(x.firstPayload,90);assert.equal(x.firstVisible,160);
});
test('error+DONE, only reasoning, missing choice or missing marker must not be treated successful',()=>{
 const x=inspect('errorDone');assert.equal(x.naive,'通过');assert.equal(x.protocol,'失败：error');assert.equal(x.usage,null);
 const y=inspect('reasoningOnly');assert.equal(y.firstVisible,null);assert.equal(y.finish,'length');assert.match(y.business,/未完成/);
 for(const k of ['eof','partial'])assert.match(inspect(k).protocol,/缺 choice/);
 assert.match(inspect('missingDone').protocol,/缺 \[DONE\]/);
});
test('intentional length is distinct from failure; split tool JSON validated only after terminal',()=>{
 assert.match(inspect('capped').business,/符合本例目标/);
 assert.equal(inspect('tool').toolValid,true);assert.match(inspect('tool').business,/工具请求可验收/);assert.equal(inspectStream('tool',2).toolValid,false);
 assert.equal(inspect('brokenTool').toolValid,false);assert.match(inspect('brokenTool').business,/不合格/);
});
