import test from 'node:test';import assert from 'node:assert/strict';import{readDigestView,writeDigestView,digestMatch,classifyDigestVisibility}from '../src/lib/digest-filter.ts';
test('Digest URLs restore only known filters and preserve unrelated state and anchor until user changes the filter',()=>{
 const options={category:['all','model'],day:['all','2026-12-29']};
 const v=readDigestView(new URLSearchParams('query=Kimi&category=model&day=invalid&v=123'),options);
 assert.deepEqual(v,{query:'Kimi',filters:{category:'model',day:'all'}});
 const u=writeDigestView(new URL('https://example.invalid/aihot/?v=123&day=invalid#target'),v,true);
 assert.equal(u.searchParams.get('v'),'123');assert.equal(u.searchParams.get('query'),'Kimi');assert.equal(u.searchParams.get('category'),'model');assert.equal(u.searchParams.has('day'),false);assert.equal(u.hash,'');
 assert.equal(writeDigestView(new URL('https://example.invalid/aihot/#hot-results'),v).hash,'#hot-results');
});
test('Filters retain original author/guest membership and separate matched count from pinned deep-link visibility',()=>{
 const v={query:'KV',filters:{author:'guest',platform:'podcast'}};
 assert(digestMatch({search:'kv cache',author:'creator guest',platform:'podcast'},v));
 assert(!digestMatch({search:'kv cache',author:'creator guestish',platform:'podcast'},v));
 assert.deepEqual(classifyDigestVisibility({matched:false,target:true}),{visible:true,pinned:true,counted:false});
 assert.deepEqual(classifyDigestVisibility({matched:true,target:true}),{visible:true,pinned:false,counted:true});
 assert.deepEqual(classifyDigestVisibility({matched:false,target:false}),{visible:false,pinned:false,counted:false});
});
