import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {chapterSearchRecords} from '../src/lib/chapter-search.ts';
import {rankSearch} from '../src/lib/library-filter.ts';
const path=new URL('../src/content/whitepapers/',import.meta.url);
const books=readdirSync(path).filter(x=>x.endsWith('.json')).map(x=>JSON.parse(readFileSync(new URL(x,path),'utf8')));
test('all current reading units map once to actual direct chapter URLs; no full body in index',()=>{
 const records=chapterSearchRecords(books,'/LLMOpsGuide/');
 assert.equal(records.length,books.reduce((n,b)=>n+b.chapters.length,0));
 assert.equal(new Set(records.map(r=>r.href)).size,records.length);
 for(const b of books) for(const c of b.chapters){
  const r=records.find(r=>r.href==='/LLMOpsGuide/knowledge/'+b.id+'/'+c.id+'/');
  assert.equal(r.title,c.title);
  assert.ok(r.section.includes(b.title));
  assert.equal(r.search,[c.title,c.lead||'',b.title].join(' '));
 }
 assert.ok(rankSearch(records,'Scaling Factor Format')[0].href.endsWith('/deepgemm/official-5/'));
 assert.ok(rankSearch(records,'批次准入')[0].href.endsWith('/sglang/scheduler/'));
 assert.ok(rankSearch(records,'sglang 前缀树')[0].href.endsWith('/sglang/kv/'));
 assert.ok(rankSearch(records,'多输入一个 Token，为什么少算十五个')[0].href.endsWith('/vllm/prefix-cache-lab/'));
 assert.equal(rankSearch(records,'sprint-nonexistent-59328').length,0);
});
