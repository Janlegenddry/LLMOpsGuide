import test from 'node:test';import assert from 'node:assert/strict';
import{normalizeDailyQuery,matchesDailyTitle,dailyAnchorDay}from '../src/lib/daily-query.mjs';
test('daily title query is normalized, literal, multi-term and empty keeps all',()=>{
 assert.equal(normalizeDailyQuery('  ＳＧＬａｎｇ  PD '),'sglang pd');
 assert(matchesDailyTitle('SGLang P/D 生产准入与 KV Cache','sglang kv'));
 assert(!matchesDailyTitle('SGLang P/D 生产准入','sglang vllm'));
 assert(matchesDailyTitle('任何标题',''));assert(!matchesDailyTitle('普通标题','.*'));
 assert.equal(normalizeDailyQuery('a'.repeat(300)).length,160);
});
test('dated homepage fragment exposes only existing dates, not arbitrary or stale targets',()=>{
 const days=['2026-12-30','2026-12-29'];
 assert.equal(dailyAnchorDay('#daily-all-2026-12-29',days),'2026-12-29');
 for(const hash of ['#today','#daily-filter-controls','#daily-all-2026-12-31','#daily-all-2020-01-01','#daily-all-2026-12-29%20','#daily-all-2026-12-29-x','%ZZ'])assert.equal(dailyAnchorDay(hash,days),null);
});
