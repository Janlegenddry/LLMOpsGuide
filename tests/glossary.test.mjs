import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {matchGlossary,glossaryComparison,normalizeTerm,parseGlossaryPreview} from '../src/lib/glossary-search.ts';
const terms=JSON.parse(fs.readFileSync(new URL('../src/content/glossary.json',import.meta.url),'utf8'));
const ids=q=>matchGlossary(terms,q).map(t=>t.id);
test('source-backed terms, five groups, exact acronym and alias search plus normalized Chinese and code forms',()=>{
 assert.ok(terms.length>=20);assert.equal(new Set(terms.map(t=>t.id)).size,terms.length);assert.equal(new Set(terms.map(t=>t.category)).size,5);
 for(const [query,id] of [['dim','dim'],['维度','dim'],['hidden_size','hidden-size'],['d_model','hidden-size'],['KV','kv-cache'],['K/V','kv-cache'],['TTFT','ttft'],['首 token 延迟','ttft'],['PD','pd-disaggregation'],['TP','tensor-parallel'],['TPOT','tpot'],['TP8PP2','pipeline-parallel'],['专家并行','expert-parallel'],['有效吞吐','goodput']])assert.equal(ids(query)[0],id,query);
 assert.deepEqual(ids('TP'),['tensor-parallel']);assert.deepEqual(ids('Infer RSI'),['inference-rsi']);assert.deepEqual(ids('推理RSI'),['inference-rsi']);assert.deepEqual(ids('Loop Transformer'),['loop-transformer']);assert.deepEqual(ids('ELR'),['loop-transformer']);assert.deepEqual(ids('nonexistent'),[]);assert.deepEqual(ids(''),[]);
 for(const t of terms){assert(t.definition&&t.caution&&t.links.some(l=>l.kind==='internal')&&t.links.some(l=>l.kind==='external'))}
});

test('compact glossary preview rejects malformed, duplicate and unsafe partial data before rendering',()=>{
 const path='/LLMOpsGuide/glossary/', valid={...terms[0],href:path+'#'+terms[0].id};
 assert.deepEqual(parseGlossaryPreview({schemaVersion:1,terms:[valid]},path),[valid]);
 for(const payload of [null,{schemaVersion:0,terms:[valid]},{schemaVersion:1,terms:[]},{schemaVersion:1,terms:[null]},{schemaVersion:1,terms:[valid,valid]},{schemaVersion:1,terms:[{...valid,aliases:[null]}]},{schemaVersion:1,terms:[{...valid,href:'javascript:alert(1)'}]}])assert.throws(()=>parseGlossaryPreview(payload,path),/index format/);
});

test('exact glossary comparison requires all distinct names, not arbitrary slash fragments',()=>{
 for(const [q,want] of [['TTFT/TPOT',['ttft','tpot']],['TP / PP',['tensor-parallel','pipeline-parallel']],['KV Cache、Prefix Cache',['kv-cache','prefix-cache']],['ｔｔｆｔ／ｉｔｌ',['ttft','itl']]])assert.deepEqual(ids(q),want,q);
 for(const q of ['K/V','P/D 分离','TP','TTFT/uncertain','foo/bar','NCCL_IB_HCA','TTFT/TTFT','/TTFT','TTFT/TPOT/ITL/KV/PP'])assert.equal(glossaryComparison(terms,q),null,q);
 assert.equal(glossaryComparison(terms,'TTFT/TPOT').query,'TTFT TPOT');
 assert.deepEqual(ids('K/V'),['kv-cache']);assert.deepEqual(ids('P/D 分离'),['pd-disaggregation']);
});
