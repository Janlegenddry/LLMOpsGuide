import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('home daily SSR retains real links but only one reusable reading-control template',()=>{
 const source=readFileSync(new URL('../src/components/HomeUpdates.astro',import.meta.url),'utf8');
 assert.equal((source.match(/data-reading-action-template/g)||[]).length,1);
 assert.equal((source.match(/data-read-action="save"/g)||[]).length,1);
 assert.equal((source.match(/data-read-action="read"/g)||[]).length,1);
 assert.match(source,/records\.map\(r=>/);assert.match(source,/href=\{withBase\(r\.href\)\}/);
 const template=source.match(/<template data-reading-action-template>[\s\S]*?<\/template>/)?.[0];assert.ok(template?.includes('data-read-action="read"'));
 assert.ok(!source.includes('data-item-title=')&&!source.includes('data-item-day=')&&!source.includes('data-category-label='));
});
