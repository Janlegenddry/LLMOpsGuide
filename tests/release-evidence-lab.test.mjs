import{test}from'node:test';import assert from'node:assert/strict';
import{evaluateWorksheet,exampleWorksheet,buildMarkdown,checks,metadata,scopeKeys}from'../src/lib/release-evidence-lab.ts';
test('unknown/verified-without-ref cannot pass and fail blocks even if other missing',()=>{
 const blank=evaluateWorksheet(exampleWorksheet('blank'));assert.equal(blank.verdict,'pending');assert.equal(blank.required,7);assert.equal(blank.missingMeta.length,6);
 const pending=evaluateWorksheet(exampleWorksheet('missing'));assert.equal(pending.verdict,'pending');assert.equal(pending.pending,1);assert.equal(pending.missingMeta.length,1);
 const blocked=evaluateWorksheet(exampleWorksheet('blocked'));assert.equal(blocked.verdict,'blocked');assert.equal(blocked.failed,1);
 const ready=exampleWorksheet('ready');assert.equal(evaluateWorksheet(ready).verdict,'review-ready');ready.scopeConfirmed=false;assert.equal(evaluateWorksheet(ready).verdict,'pending');ready.scopeConfirmed=true;ready.results.correct.ref='   ';assert.equal(evaluateWorksheet(ready).verdict,'pending');
});
test('scope toggles activate mandatory checks and cannot be waived by stale status',()=>{
 const w=exampleWorksheet('ready');w.scopes.media=true;assert.equal(evaluateWorksheet(w).pending,1);w.results.media={status:'verified',ref:'dummy'};assert.equal(evaluateWorksheet(w).verdict,'review-ready');w.scopes.distributed=true;assert.equal(evaluateWorksheet(w).pending,1);
 w.results.distributed={status:'failed',ref:'dummy-failed'};w.scopes.distributed=false;assert.equal(evaluateWorksheet(w).verdict,'blocked');assert.equal(evaluateWorksheet(w).excludedFailures,1);for(const k of scopeKeys)w.scopes[k]=true;const all=evaluateWorksheet(w);assert.equal(all.required,checks.length);
});
test('Markdown export remains local, labelled self-reported and escapes formatting',()=>{
 const w=exampleWorksheet('ready');w.meta.artifact='\n# not\n**pass** | demo';const s=buildMarkdown(w);assert.match(s,/未验证证据真实性/);assert.match(s,/可提交独立人工评审/);assert.match(s,/\\# not \\\*\\\*pass\\\*\\\*/);assert.match(s,/未选择该范围/);
});
