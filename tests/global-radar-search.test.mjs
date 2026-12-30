import test from 'node:test';import assert from 'node:assert/strict';
import {explicitSourceQuery,matchRadarCatalog} from '../src/lib/global-radar-search.ts';import{makeSourceIndex}from'../src/lib/radar-filter.ts';
const records=[{id:'a',sources:[{title:'real PR',url:'https://github.com/sgl-project/sglang/pull/62612'},{title:'real source',url:'https://github.com/sgl-project/sglang/blob/4a6b76714961a6730a99d2a4de00ed1992658cfe/detector.py'}]},{id:'b',sources:[{title:'other PR',url:'https://github.com/vllm-project/vllm/pull/62612'}]}],index=makeSourceIndex(records),catalog=['a','b','c'].map(id=>({title:id,href:'/LLMOpsGuide/radar/'+id+'/',description:'chapter says 62612',section:'完整报告',search:'test'}));
test('explicit source lookup joins exact canonical identity to real catalog entry, not titles or incidental number',()=>{
 const hit=q=>matchRadarCatalog(catalog,index,q).map(x=>x.title);
 assert.deepEqual(hit('#62612'),['a','b']);assert.deepEqual(hit('sgl-project/sglang PR 62612'),['a']);assert.deepEqual(hit('https://github.com/sgl-project/sglang/pull/62612'),['a']);assert.deepEqual(hit('sgl-project/sglang issue #62612'),[]);assert.deepEqual(hit('4a6b76714961a6730a99d2a4de00ed1992658cfe'),['a']);assert.deepEqual(hit('fake/repo #62612'),[]);assert.deepEqual(hit('#6261'),[]);assert.match(matchRadarCatalog(catalog,index,'sglang #62612')[0].evidence,/real PR/);
});
test('bare numeric/technical text remains ordinary global search',()=>{for (const q of ['12','910','2027','62612','max_total_tokens','KV Cache','TTFT/TPOT','RadixCache'])assert.equal(explicitSourceQuery(q),null,q);});

test('global explicit paper lookup uses reviewed paper identity without version guessing',()=>{
 const i=makeSourceIndex([{id:'a',sources:[{title:'paper v1',url:'https://arxiv.org/html/2612.16457v1'}]},{id:'b',sources:[{title:'paper v2',url:'https://arxiv.org/abs/2612.16457v2'}]},{id:'c',sources:[{title:'unversioned',url:'https://arxiv.org/pdf/2612.16457'}]}]);
 const hit=q=>matchRadarCatalog(catalog,i,q).map(x=>x.title);
 assert.deepEqual(hit('arxiv:2612.16457'),['a','b','c']);
 assert.deepEqual(hit('https://arxiv.org/pdf/2612.16457v2.pdf'),['b']);
 assert.deepEqual(hit('2612.16457v9'),[]);
 assert.equal(explicitSourceQuery('910.80'),null);
});
