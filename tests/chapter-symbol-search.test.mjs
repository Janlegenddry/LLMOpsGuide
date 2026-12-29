import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {validateWhitepaperBook} from '../src/lib/whitepaper-store.mjs';
import {chapterSearchRecords} from '../src/lib/chapter-search.ts';
import {extractChapterEvidence,chapterEvidenceRecords,isSafeSourceIndexText} from '../src/lib/chapter-symbol-index.ts';
import {matchChapterEvidence,mergeDiscovery,evidenceWanted} from '../src/lib/chapter-symbol-search.ts';
import {rankSearch} from '../src/lib/library-filter.ts';
test('extract exact visible code/link/prose identifiers and stable real headings, not URL or hidden body',()=>{
 const html='<h2>Prefix 机制</h2><p>调用 <code>RadixCache.match_prefix()</code> 与 <a href="https://example.org/FakeURLSymbol">CacheAwarePolicy</a>。</p><script>HiddenSymbol</script><p hidden>SecretSymbol</p><p>普通文字不作为全文索引 SchedulerOutput</p><h3>第二节 mixed Prefill</h3><details><summary>ServerConfig</summary><p><code>max_total_tokens</code></p></details>';
 const x=extractChapterEvidence(html),terms=x.groups.flatMap(g=>g.terms);
 for(const t of ['RadixCache','RadixCache.match_prefix','match_prefix','CacheAwarePolicy','SchedulerOutput','max_total_tokens'])assert.ok(terms.includes(t),t);
 for(const t of ['FakeURLSymbol','HiddenSymbol','SecretSymbol','普通文字'])assert.ok(!terms.includes(t),t);
 assert.equal(x.groups[0].anchor,'handbook-chapter-section-1');assert.equal(x.groups[1].anchor,'handbook-chapter-section-2');assert.equal(x.groups[2].anchor,'handbook-chapter-detail-1');assert.ok(x.groups[2].terms.includes('max_total_tokens'));
 const capped=extractChapterEvidence('<p>'+Array.from({length:300},(_,i)=>'token_id_'+i).join(' ')+'</p>');
 assert.equal(capped.terms,256);assert.equal(capped.omittedTerms,44);
});
const dir=new URL('../src/content/whitepapers/',import.meta.url);
const books=readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>validateWhitepaperBook(JSON.parse(readFileSync(new URL(f,dir),'utf8'))));
const metadata=chapterSearchRecords(books,'/LLMOpsGuide/'),{records,stats}=chapterEvidenceRecords(books,'/LLMOpsGuide/');
test('public current chapters recover real previously absent source queries with exact named section evidence',()=>{
 assert.equal(records.length,metadata.length);assert.equal(new Set(records.map(r=>r.href)).size,metadata.length);assert.ok(stats.terms>100);
 for(const [query,route,symbol] of [
  ['max_total_tokens','/sglang-omni/ch-53/','max_total_tokens'],
  ['SchedulerOutput','/vllm-omni/chapter-13/','SchedulerOutput'],
  ['RadixCache','/sglang/kv/','RadixCache'],
  ['CacheAwarePolicy','/sglang/router/','CacheAwarePolicy'],
  ['running_batch','/sglang/scheduler/','running_batch']
 ]){
  assert.equal(rankSearch(metadata,query).length,0);
  const found=matchChapterEvidence(metadata,records,query).find(r=>r.href.endsWith(route));assert.ok(found,query+route);assert.ok(found.evidence.includes(symbol));assert.ok(found.anchorHref.includes('#'));
 }
 const mixed=matchChapterEvidence(metadata,records,'sglang 前缀树 RadixCache');assert.ok(mixed.some(r=>r.href.endsWith('/sglang/kv/')));
 assert.equal(matchChapterEvidence(metadata,records,'NCCL_IB_HCA').length,0);
 assert.equal(matchChapterEvidence(metadata,records,'nonexistent_fixture_981234').length,0);
});
test('title affinity beats body-only matches and chapter result dedup is stable',()=>{
 const old={title:'RadixCache',description:'A',href:'/a/',section:'example',search:'RadixCache'};
 const proof={title:'Unrelated',description:'B',href:'/b/',section:'example',search:'Unrelated',anchorHref:'/b/#chapter-text',evidence:'原文符号：RadixCache'};
 assert.deepEqual(mergeDiscovery([old],[],[proof],'RadixCache').map(r=>r.href),['/a/','/b/#chapter-text']);
 assert.equal(mergeDiscovery([old],[],[{...old,evidence:'proof',anchorHref:'/a/#chapter-text'}],'RadixCache').length,1);
 assert.equal(evidenceWanted('RadixCache','all',null),true);assert.equal(evidenceWanted('KV Cache','all',[{...old,search:'KV Cache'}]),false);assert.equal(evidenceWanted('mixed prefill','all',[]),true);
});

test('source export rejects opaque credential-shaped text without losing normal code symbols',()=>{
 // Construct the obvious synthetic patterns at runtime; no actual key is
 // stored in the test or printed on failure.
 const opaque=['Demo','Only','Q7X2','Z9P4','kLmN','8Rv3','sTuV','6wY1'].join('');
 const longOpaque=opaque+'aB8Z';
 const hex='a123bc45'.repeat(4);
 const prefixed='sk-'+'DemoOnly'+'Q7X2Z9P4'+'kLmN8Rv3';
 const base64url=['DummyA1','Qz7-Xp4','K9_uY3','T8-aG5','rW2M9p'].join('');
 const dotted='module.'+opaque+'.Handler';
 assert.equal(opaque.length,32);
 for(const suspicious of [opaque,longOpaque,hex,prefixed,base64url,dotted])assert.equal(isSafeSourceIndexText(suspicious),false);
 for(const id of ['max_total_tokens','SchedulerOutput','NCCL_IB_HCA','RadixCache.match_prefix','DFlashV2','engine.decode_request'])assert.equal(isSafeSourceIndexText(id),true);
 const html='<h2>Heading '+opaque+'</h2><p><code>max_total_tokens</code> <code>SchedulerOutput</code> <code>'+dotted+'</code> <code>'+hex+'</code> <code>'+prefixed+'</code> <code>'+base64url+'</code> <code>'+longOpaque+'</code></p><details><summary>Unsafe '+longOpaque+'</summary><p>RadixCache.match_prefix</p></details>';
 const result=extractChapterEvidence(html),serialized=JSON.stringify(result);
 for(const suspicious of [opaque,longOpaque,hex,prefixed,base64url,dotted])assert.equal(serialized.includes(suspicious),false);
 assert.ok(serialized.includes('max_total_tokens'));assert.ok(serialized.includes('SchedulerOutput'));assert.ok(serialized.includes('RadixCache.match_prefix'));
 assert.ok(result.groups.filter(g=>g.label==='小节（长标识未导出）').length>=2);
});
