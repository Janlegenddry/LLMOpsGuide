import { parseFragment, serialize } from 'parse5';
const children = n => n?.childNodes || [];
const text = n => n?.nodeName === '#text' ? n.value : children(n).map(text).join(' ');
const clean = value => value.replace(/\s+/g,' ').trim();
const attr = (n,k) => n.attrs?.find(a=>a.name===k)?.value;
const all = (node,tag) => (node.tagName===tag?[node]:[]).concat(children(node).flatMap(n=>all(n,tag)));
/** Preserve only explicitly tabulated comparisons; never infer a runtime sequence. */
export function chapterEvidence(html) {
 const root=parseFragment(html), tables=all(root,'table');
 for (const table of tables) {
   const tr=all(table,'tr'), cells=row=>children(row).filter(n=>n.tagName==='th'||n.tagName==='td');
   const a=cells(tr[0]||{}), cols=a.map(c=>clean(text(c)));
   if(a.length<2||a.length>7||a.some(c=>c.tagName!=='th'||attr(c,'colspan')||attr(c,'rowspan'))||cols.some(v=>!v||v.length>100))continue;
   const rows=tr.slice(1).map(r=>cells(r));
   if(rows.length<2||rows.length>24||rows.some(r=>r.length!==cols.length||r.some(c=>attr(c,'colspan')||attr(c,'rowspan'))))continue;
   const values=rows.map(r=>r.map(c=>clean(text(c))));
   if(values.some(r=>r.some(v=>!v||v.length>550)))continue;
   const caption=all(table,'caption')[0];
   return {title:caption?clean(text(caption)):'原文章节对照表',columns:cols,rows:values};
 }
 return null;
}
export function chapterReading(html) {
 const root=parseFragment(html), result=[], details=[], ids=new Set();
 function collect(n){const id=attr(n,'id');if(id)ids.add(id);children(n).forEach(collect);}
 collect(root);
 function walk(n){
 const heading=['h2','h3','h4'].includes(n.tagName),summary=n.tagName==='summary'&&n.parentNode?.tagName==='details';
 if(heading||summary){const label=clean(text(n));if(label){let id=attr(n,'id');if(!id){id=(heading?'handbook-chapter-section-'+(result.length+1):'handbook-chapter-detail-'+(details.length+1));while(ids.has(id))id+='-x';ids.add(id);n.attrs.push({name:'id',value:id});}
 if(heading)result.push({label,level:Number(n.tagName.slice(1)),id});else details.push({label,id});
 }}
 children(n).forEach(walk);
 }
 walk(root); return {headings:result,details,html:serialize(root)};
}
export const chapterHeadings=html=>chapterReading(html).headings;
export function chapterFirstFigure(html) {
 const root=parseFragment(html);
 const image=all(root,'img').find(n=>attr(n,'src')?.startsWith('/LLMOpsGuide/knowledge-assets/')&&attr(n,'alt'));
 return image?{src:attr(image,'src'),alt:attr(image,'alt')}:null;
}
