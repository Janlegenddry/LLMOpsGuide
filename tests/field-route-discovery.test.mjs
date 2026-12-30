import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldPaths} from '../src/lib/field-guide.ts';
import {fieldCategories,fieldCategoryFor,findFieldPaths} from '../src/lib/field-route-discovery.ts';
test('each actual symptom has exactly one visible direction and all remain discoverable',()=>{
 assert.equal(findFieldPaths(fieldPaths,'').length,fieldPaths.length);
 assert.equal(new Set(fieldPaths.map(p=>fieldCategoryFor(p.id))).size,4);
 assert.ok(fieldPaths.every(p=>fieldCategoryFor(p.id)));
 assert.equal(fieldCategories.slice(1).reduce((n,c)=>n+findFieldPaths(fieldPaths,'',c.id).length,0),fieldPaths.length);
});
test('local aliases, combined query, fullwidth case, negative controls and direction filters',()=>{
 const ids=(q,c='all')=>findFieldPaths(fieldPaths,q,c).map(p=>p.id);
 assert.deepEqual(ids('ＴＴＦＴ GPU'),['ttft']);
 assert.deepEqual(ids('503 摘流'),['503-endpoint-ejection']);
 assert.deepEqual(ids('昇腾 D写回'),['ascend-decode-writeback']);
 assert.deepEqual(ids('token 归属'),['weight-token-attribution']);
 assert.deepEqual(ids('L3缓存故障'),['cache-failure-domain']);
 assert.deepEqual(ids('warmup'),['ready-first-request']);
 assert.deepEqual(ids('P/D滚动升级','release'),['pd-revision-rollout']);
 assert.deepEqual(ids('过载准入 承诺','request'),['certified-admission']);
 assert.deepEqual(ids('TPU 三层KV','cache'),['tiered-kv-shard-read']);
 assert.deepEqual(ids('Mooncake host drain','cache'),['pd-host-receive-drain']);
 assert.deepEqual(ids('字面think tool','request'),['literal-think-tool-boundary']);
 assert.deepEqual(ids('多prompt 串请求','cache'),['multi-prompt-pd-child-identity']);
 assert.deepEqual(ids('P/D角色切换 MR注销','cache'),['pd-role-switch-drain']);
 assert.deepEqual(ids('warmup','cache'),[]);
 assert.deepEqual(ids('不可能匹配的现象'),[]);
});
