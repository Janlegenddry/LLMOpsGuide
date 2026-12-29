import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFragment} from 'parse5';
import {readingTables} from '../src/lib/reading-tables.mjs';
const nodes=(n,tag)=>[...(n.tagName===tag?[n]:[]),...(n.childNodes||[]).flatMap(c=>nodes(c,tag))];
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
test('Reading tables preserve native data, link, caption, and exact source anchor while adding static keyboard regions',()=>{
 const raw='<details><summary id="source">Config</summary><table id="existing"><caption>Evidence</caption><thead><tr><th scope="col">Field</th><th>Default</th></tr></thead><tbody><tr><td><a href="https://example.org/source#x">max_total_tokens</a></td><td><code>None</code></td></tr></tbody></table></details><table><tr><td>Other</td></tr></table>';
 const original=parseFragment(raw),html=readingTables(raw),rendered=parseFragment(html);
 const old=nodes(original,'table'),next=nodes(rendered,'table');
 assert.equal(next.length,2);
 for(let i=0;i<next.length;i++){
  assert.equal(attr(next[i].parentNode,'role'),'region');
  assert.equal(attr(next[i].parentNode,'tabindex'),'0');
  assert.equal(attr(next[i].parentNode,'aria-label'),`章节表格 ${i+1}，可横向滚动`);
  assert.deepEqual(nodes(next[i],'td').map(c=>c.childNodes.map(n=>n.value||n.tagName)),nodes(old[i],'td').map(c=>c.childNodes.map(n=>n.value||n.tagName)));
 }
 assert.match(html,/id="source"/);assert.match(html,/id="existing"/);assert.match(html,/scope="col"/);assert.match(html,/href="https:\/\/example.org\/source#x">max_total_tokens/);
 assert.match(html,/左右滑动查看完整列/);
 assert.equal(readingTables('<p>No table</p>'),'<p>No table</p>');
});
