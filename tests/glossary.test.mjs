import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {matchGlossary,normalizeTerm} from '../src/lib/glossary-search.ts';
const terms=JSON.parse(fs.readFileSync(new URL('../src/content/glossary.json',import.meta.url),'utf8'));
const ids=q=>matchGlossary(terms,q).map(t=>t.id);
test('source-backed terms, five groups, exact acronym and alias search plus normalized Chinese and code forms',()=>{
 assert.ok(terms.length>=20);assert.equal(new Set(terms.map(t=>t.id)).size,terms.length);assert.equal(new Set(terms.map(t=>t.category)).size,5);
 for(const [query,id] of [['dim','dim'],['维度','dim'],['hidden_size','hidden-size'],['d_model','hidden-size'],['KV','kv-cache'],['K/V','kv-cache'],['TTFT','ttft'],['首 token 延迟','ttft'],['PD','pd-disaggregation'],['TP','tensor-parallel'],['TPOT','tpot'],['TP8PP2','pipeline-parallel'],['专家并行','expert-parallel'],['有效吞吐','goodput']])assert.equal(ids(query)[0],id,query);
 assert.deepEqual(ids('TP'),['tensor-parallel']);assert.deepEqual(ids('Infer RSI'),['inference-rsi']);assert.deepEqual(ids('推理RSI'),['inference-rsi']);assert.deepEqual(ids('nonexistent'),[]);assert.deepEqual(ids(''),[]);
 for(const t of terms){assert(t.definition&&t.caution&&t.links.some(l=>l.kind==='internal')&&t.links.some(l=>l.kind==='external'))}
});
