import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parse} from 'parse5';
import {validateCreators} from '../src/lib/creators-store.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=validateCreators(JSON.parse(read('src/content/creators.json')));
assert.deepEqual(JSON.parse(read('dist/api/creators.json')),source);
const nodes=[];function visit(n){nodes.push(n);for(const c of n.childNodes||[])visit(c)}
visit(parse(read('dist/creators/index.html')));
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
for(const c of source.creators)assert.equal(nodes.filter(n=>attr(n,'data-creator-watch')===c.id).length,1);
for(const r of source.records){const card=nodes.filter(n=>attr(n,'id')===r.id);assert.equal(card.length,1);const links=[];function walk(n){if(attr(n,'data-original')!==undefined)links.push(attr(n,'href'));for(const c of n.childNodes||[])walk(c)}walk(card[0]);assert.deepEqual(links,[r.url])}
assert.ok(read('dist/index.html').includes('/LLMOpsGuide/creators/'));
console.log('Creator records verified:',source.creators.length,'creators,',source.records.length,'records, original links and API.');
