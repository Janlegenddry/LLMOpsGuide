import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateAIHot} from '../src/lib/aihot-store.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=validateAIHot(JSON.parse(read('src/content/aihot.json')));
assert.deepEqual(JSON.parse(read('dist/api/aihot.json')),data);
const html=read('dist/aihot/index.html'), home=read('dist/index.html');
assert.equal((html.match(/data-hot-record(?:\s|>)/g)||[]).length,data.records.length);
assert.ok(home.includes('href="/LLMOpsGuide/aihot/"')&&html.includes('id="hot-method"'));
for(const r of data.records){assert.ok(html.includes('id="'+r.id+'"'));for(const p of r.posts)assert.ok(html.includes('href="'+p.url+'"'));for(const e of r.evidence)assert.ok(html.includes('href="'+e.url+'"'));}
console.log(JSON.stringify({events:data.records.length,scans:data.scans.length,xPosts:data.records.reduce((n,r)=>n+r.posts.length,0),publicJSON:'matches',navigation:'linked'}));
