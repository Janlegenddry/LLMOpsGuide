import {parseFragment, serialize} from 'parse5';

// Presentation only: the source HTML and chapter symbol extraction remain
// untouched; table cells, links, headings and ids are moved, not rewritten.
export function readingTables(html) {
  const root=parseFragment(html);
  const tables=[];
  function walk(n){if(n.tagName==='table')tables.push(n);for(const c of n.childNodes||[])walk(c);}
  walk(root);
  tables.forEach((table,i)=>{
    const parent=table.parentNode;
    if(!parent)return;
    const ordinal=i+1;
    const outer=parseFragment('<div class="chapter-table-frame"><p class="reading-scroll-hint" aria-hidden="true">↔ 左右滑动查看完整列 · 键盘聚焦后按 ← →</p><div class="chapter-table-scroll" role="region" tabindex="0" aria-label="章节表格 '+ordinal+'，可横向滚动"></div></div>').childNodes[0];
    const scroll=outer.childNodes[1];
    parent.childNodes.splice(parent.childNodes.indexOf(table),1,outer);
    outer.parentNode=parent;
    scroll.childNodes.push(table);
    table.parentNode=scroll;
  });
  return serialize(root);
}
