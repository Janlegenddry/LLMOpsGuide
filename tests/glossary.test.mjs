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

test('request KV ownership is discoverable as a distinct term without changing KV Cache or APC exact matches',()=>{
 for(const q of ['KV Cache 独占','KV Cache 共享','每个请求都只能独占 KVCache 吗？','block table','copy-on-write'])assert.deepEqual(ids(q),['kv-cache-ownership'],q);
 assert.deepEqual(ids('KV Cache'),['kv-cache']);assert.deepEqual(ids('Prefix Cache'),['prefix-cache']);
 const x=terms.find(t=>t.id==='kv-cache-ownership');assert.match(x.caution,/CoW/);assert.ok(x.links.some(l=>l.href.includes('/radar/autoregressive-kv-cache-request-ownership-vllm-sglang/')));
});

test('DiT and clean history are separately searchable; ordinary KV Cache exact alias unchanged',()=>{
 for(const q of ['DiT','Diffusion Transformer','DiT KV Cache','DiT 模型没有 KV Cache？'])assert.deepEqual(ids(q),['diffusion-transformer']);
 for(const q of ['Clean commit','Segmented KV Cache','块因果KV'])assert.deepEqual(ids(q),['clean-history-kv']);
 assert.deepEqual(ids('DiT / Clean commit'),['diffusion-transformer','clean-history-kv']);
 assert.deepEqual(ids('KV Cache'),['kv-cache']);
 assert.match(terms.find(x=>x.id==='diffusion-transformer').caution,/不能说所有DiT都没有KV Cache/);
 assert.match(terms.find(x=>x.id==='clean-history-kv').caution,/客户端播放不是同一终态/);
});

test('KV residency events and canonical media identities are distinct from ordinary KV',()=>{
 assert.deepEqual(ids('residency-only'),['kv-residency-events']);assert.deepEqual(ids('BlockStored'),['kv-residency-events']);
 assert.deepEqual(ids('trust-caller-mm-hashes'),['canonical-media-identity']);assert.deepEqual(ids('KV Cache'),['kv-cache']);
 assert.deepEqual(ids('residency-only / canonical caller hash'),['kv-residency-events','canonical-media-identity']);
});
