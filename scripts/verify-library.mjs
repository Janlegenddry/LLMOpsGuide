import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import {parse} from 'parse5';
import {figureDimensions} from '../src/lib/figure-dimensions.mjs';
import { verifyInfraSites } from './verify-infra-sites.mjs';
import {verifyInteractiveLabRegistry} from '../src/lib/home-updates.mjs';
import {verifySiteToolRegistry} from '../src/lib/site-tool-registry.mjs';
import {isSafeSourceIndexText,isSafeSourceIndexHref} from '../src/lib/chapter-symbol-index.ts';
const root = fileURLToPath(new URL('../',import.meta.url)), dist = join(root,'dist');
const read = path => readFileSync(join(dist,path),'utf8');
const home = read('index.html'), directory = read('library/index.html'), papers = read('knowledge/index.html');
const searchIndexPath = '/LLMOpsGuide/api/search-index.json';
const index = JSON.parse(read('api/search-index.json'));
assert.equal(index.schemaVersion, 1);
const catalog = index.records;
const glossary=JSON.parse(readFileSync(join(root,'src/content/glossary.json'),'utf8'));
const glossaryHtml=read('glossary/index.html');
const glossaryPreview=JSON.parse(read('api/glossary-index.json'));
assert.equal(glossaryPreview.schemaVersion,1);
assert.deepEqual(glossaryPreview.terms,index.terms);
assert.deepEqual(Object.keys(glossaryPreview).sort(),['schemaVersion','terms']);
assert.ok(directory.includes('data-term-index="/LLMOpsGuide/api/glossary-index.json"'));
assert.ok(!directory.includes('data-term-index="'+searchIndexPath+'"'));

assert.equal(index.terms.length,glossary.length);
assert.equal(new Set(index.terms.map(t=>t.href)).size,glossary.length);
for(const r of glossary){const t=index.terms.find(x=>x.id===r.id);assert.equal(t.href,'/LLMOpsGuide/glossary/#'+r.id);assert.equal(t.definition,r.definition);assert.ok(glossaryHtml.includes('id="'+r.id+'"'));assert.ok(!catalog.some(x=>x.href===t.href));}
assert.equal(catalog.filter(x=>x.href==='/LLMOpsGuide/glossary/').length,1);
const chapterIndexPath = '/LLMOpsGuide/api/chapter-search-index.json';
const chapterIndex = JSON.parse(read('api/chapter-search-index.json'));
assert.equal(chapterIndex.schemaVersion,1);
const booksDir = join(root,'src/content/whitepapers');
const expectedChapters = new Map(readdirSync(booksDir).filter(f=>f.endsWith('.json')).flatMap(f=>{
  const b=JSON.parse(readFileSync(join(booksDir,f),'utf8'));
  return b.chapters.map(c=>['/LLMOpsGuide/knowledge/'+b.id+'/'+c.id+'/',c.title]);
}));
assert.equal(chapterIndex.records.length,expectedChapters.size);
assert.equal(new Set(chapterIndex.records.map(r=>r.href)).size,expectedChapters.size);
for(const r of chapterIndex.records){
  assert.equal(r.title,expectedChapters.get(r.href),'Chapter index must match a current reading unit');
  read(r.href.slice('/LLMOpsGuide/'.length)+'index.html');
  assert.ok(!catalog.some(c=>c.href===r.href),'Chapter pollutes top-level catalogue');
}

const symbolIndexPath='/LLMOpsGuide/api/chapter-symbol-index.json';
const symbolIndex=JSON.parse(read('api/chapter-symbol-index.json'));
assert.equal(symbolIndex.schemaVersion,1);
assert.equal(symbolIndex.records.length,expectedChapters.size);
assert.equal(new Set(symbolIndex.records.map(r=>r.href)).size,expectedChapters.size);
let symbolTerms=0;
for(const record of symbolIndex.records){
 assert.ok(expectedChapters.has(record.href),'Source index may only contain current reading units');
 assert.ok(isSafeSourceIndexHref(record.href),'Unsafe lexical source path (redacted)');
 const html=read(record.href.slice('/LLMOpsGuide/'.length)+'index.html');
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 assert.ok(record.groups.length<=65);
 let terms=0;
 for(const group of record.groups){assert.ok(isSafeSourceIndexText(group.anchor)&&isSafeSourceIndexText(group.label)&&group.terms.every(isSafeSourceIndexText),'Unsafe lexical source evidence (redacted)');assert.ok(ids.has(group.anchor),'Source evidence points to a missing anchor: '+record.href+'#'+group.anchor);assert.ok(group.label.length<=160);terms+=group.terms.length;}
 assert.ok(terms<=256);symbolTerms+=terms;
}
assert.equal(symbolTerms,symbolIndex.stats.terms);
for (const html of [home,directory,papers]) {
  assert.ok(html.includes('data-search-index="'+searchIndexPath+'"'));
  assert.ok(html.includes('data-chapter-index="'+chapterIndexPath+'"'));
  assert.ok(html.includes('data-symbol-index="'+symbolIndexPath+'"'));
  assert.ok(!html.includes('id="search-data"'),'Search index is embedded again');
}
assert.equal(new Set(catalog.map(item => item.href)).size,catalog.length,'Search duplicates a catalog item');
assert.equal((directory.match(/data-library-record(?:\s|>)/g)||[]).length,catalog.length);
const parsedCards=[];
const walk=node=>{if(node.attrs?.some(a=>a.name==='data-library-record'))parsedCards.push(node);node.childNodes?.forEach(walk);};walk(parse(directory));
const cardLinks=parsedCards.map(card=>{
  const links=[];const walk=n=>{if(n.tagName==='a')links.push(n.attrs.find(a=>a.name==='href')?.value);n.childNodes?.forEach(walk);};walk(card);return links[0];
});
assert.deepEqual(cardLinks,catalog.map(item=>item.href),'Library directory and quick search are out of sync');
for(const [name,records,links] of [
  ['SOTA',JSON.parse(readFileSync(join(root,'src/content/sota.json'),'utf8')),catalog.filter(r=>r.href.startsWith('/LLMOpsGuide/sota/#'))],
  ['AIHOT',JSON.parse(readFileSync(join(root,'src/content/aihot.json'),'utf8')).records,catalog.filter(r=>r.href.startsWith('/LLMOpsGuide/aihot/#'))],
  ['Creators',JSON.parse(readFileSync(join(root,'src/content/creators.json'),'utf8')).records,catalog.filter(r=>r.href.startsWith('/LLMOpsGuide/creators/#'))],
  ['Animations',JSON.parse(readFileSync(join(root,'src/content/animation-references.json'),'utf8')).records,catalog.filter(r=>r.href.startsWith('/LLMOpsGuide/labs/harnessworld/')||r.href.startsWith('/LLMOpsGuide/labs/#xhs-'))],
  ['Infra resources',JSON.parse(readFileSync(join(root,'src/content/infra-sites.json'),'utf8')),catalog.filter(r=>r.href.startsWith('/LLMOpsGuide/infra-sites/#'))],
]) assert.equal(links.length,records.length,name+' search coverage mismatch');
// HTML and API share one exact publication snapshot, including pending
// record timestamps. Compare every historical day/row rather than counts.
const daily=JSON.parse(read('api/home-updates.json'));
let deskStamp=null;
const actualDaily=[];
function inspectDaily(node,day=null,row=null){
 const attrs=Object.fromEntries((node.attrs||[]).map(a=>[a.name,a.value]));
 if('data-daily-desk' in attrs)deskStamp=attrs['data-build-generated-at'];
 if('data-panel' in attrs)day=attrs['data-panel'];
 if('data-update-row' in attrs){row={key:attrs['data-key'],category:attrs['data-category'],change:attrs['data-change'],day};actualDaily.push(row);}
 if(row&&node.tagName==='time'&&!row.at)row.at=attrs.datetime;
 if(row&&node.tagName==='a'&&!row.href)row.href=attrs.href;
 for(const child of node.childNodes||[])inspectDaily(child,day,row);
}
inspectDaily(parse(home));
assert.equal(deskStamp,daily.generatedAt,'Home HTML and public feed were built from different snapshot timestamps');
const expectedDaily=daily.records.map(r=>({key:r.key,category:r.category,change:r.change,day:r.day,at:r.at,href:r.href.startsWith('/')?'/LLMOpsGuide'+r.href:'/LLMOpsGuide/'+r.href}));
const compareDaily=(a,b)=>a.day.localeCompare(b.day)||a.key.localeCompare(b.key);
assert.deepEqual(actualDaily.sort(compareDaily),expectedDaily.sort(compareDaily),'Home HTML daily history differs from API at row level');
assert.ok(home.includes('Guanzhi Library') && home.includes('id="notes"') && home.includes('id="path"'));
assert.ok(home.includes('action="/LLMOpsGuide/library/"'));
const knowledge = JSON.parse(readFileSync(join(root,'src/content/knowledge.json'),'utf8'));
assert.equal((papers.match(/data-library-record(?:\s|>)/g)||[]).length,knowledge.length);
if (!knowledge.length) assert.ok(papers.includes('白皮书还未收录') && !papers.includes('type="file"'));
let links = 0, pages = 0, reservedFigures=0;
function inspectChapterFigureSizes(html,path){
  // Only rendered reader-body figures; standalone authored editions have their own layout.
  if(!html.includes('id="chapter-text"'))return;
  function walk(n,inBody=false){
    const attrs=Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
    inBody=inBody||attrs.id==='chapter-text';
    if(inBody&&n.tagName==='img'&&attrs.src?.startsWith('/LLMOpsGuide/knowledge-assets/')&&/\.(?:svg|png)$/i.test(attrs.src)){
      const size=figureDimensions(attrs.src,dist);
      assert.ok(size,'Missing intrinsic asset size: '+attrs.src);
      assert.deepEqual([Number(attrs.width),Number(attrs.height)],[size.width,size.height],'Unreserved or mismatched chapter figure: '+path+' '+attrs.src);
      reservedFigures++;
    }
    for(const child of n.childNodes||[])walk(child,inBody);
  }
  walk(parse(html));
}
function inspect(folder) {
  for (const entry of readdirSync(folder,{withFileTypes:true})) {
    const path = join(folder,entry.name);
    if(entry.isDirectory()) inspect(path);
    else if(entry.name.endsWith('.html')) {
      pages++; const html = readFileSync(path,'utf8');
      inspectChapterFigureSizes(html,path);
      assert.ok(/<title>[^<]*Guanzhi Library<\/title>/.test(html),'old brand in page title');
      const standalone = path === join(dist,'handbooks/pd-handoff/index.html');
      const authoredEdition=['vllm','sglang'].find(id=>path===join(dist,'editions',id,'index.html'));
      if (standalone) {
        assert.ok(html.includes('id="timeline"') && html.includes('id="diagnosis"') && html.includes('id="handbook-ui"'),'Standalone handbook missing trace or player');
        assert.ok(html.includes('https://janlegenddry.github.io/LLMOpsGuide/'));
      } else if(authoredEdition){
        assert.ok(html.includes('/LLMOpsGuide/knowledge/'+authoredEdition+'/'), 'Authored edition missing return link');
        assert.match(html,/http-equiv=["']Content-Security-Policy["']/i,'Authored edition missing CSP');
        assert.ok(!/<script[^>]*\bsrc\s*=/i.test(html),'Unexpected external script in authored edition');
        assert.ok(!/<(?:iframe|object|embed)\b/i.test(html),'Unexpected embedded external frame in authored edition');
      } else {
      assert.ok(html.includes('data-search-index="'+searchIndexPath+'"'));
  assert.ok(html.includes('data-chapter-index="'+chapterIndexPath+'"'));
  assert.ok(html.includes('data-symbol-index="'+symbolIndexPath+'"'));
      const marks = [...html.matchAll(/<img\b[^>]*src="\/LLMOpsGuide\/brand\/guanzhi-library-mark\.png"[^>]*>/g)];
      assert.equal(marks.length,2,`Missing sidebar or mobile brand: ${path}`);
      for (const mark of marks) assert.ok(/\balt=""/.test(mark[0]),'Brand image must be decorative alongside accessible text');
      assert.equal((html.match(/aria-label="Guanzhi Library 首页"/g)||[]).length,2);
      for (const filename of ['favicon.ico','favicon-32.png','favicon-48.png','apple-touch-icon.png']) {
        assert.ok(html.includes(`href="/LLMOpsGuide/${filename}"`),`Missing brand icon: ${path}`);
      }
      }
      const ids=authoredEdition?(()=>{const out=[];const walk=n=>{const id=n.attrs?.find(a=>a.name==='id');if(id)out.push(id.value);n.childNodes?.forEach(walk);};walk(parse(html));return out;})():[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,`duplicate ID: ${path}`);
      const localMatches=authoredEdition?(()=>{const out=[];const walk=n=>{for(const a of n.attrs||[])if(['href','src','action'].includes(a.name)&&a.value.startsWith('/'))out.push(['',a.value]);n.childNodes?.forEach(walk);};walk(parse(html));return out;})():[...html.matchAll(/(?:href|src|action)="(\/[^"]*)"/g)];
      for(const match of localMatches) {
        const url=new URL(match[1].replaceAll('&amp;','&'),'https://local.invalid');
        if(!url.pathname.startsWith('/LLMOpsGuide/')) throw Error(`Missing base: ${match[1]}`);
        const relative=decodeURIComponent(url.pathname.slice('/LLMOpsGuide/'.length));
        const target=relative.endsWith('/')||!relative ? join(dist,relative,'index.html'):join(dist,relative);
        readFileSync(target);links++;
        if(url.hash && target.endsWith('.html')) assert.ok(readFileSync(target,'utf8').includes(`id="${decodeURIComponent(url.hash.slice(1))}"`),`Missing anchor: ${match[1]}`);
      }
    }
  }
}
inspect(dist);
const infraSites=verifyInfraSites();
const interactiveLabs=verifyInteractiveLabRegistry(root);
const siteTools=verifySiteToolRegistry(root);assert.ok(siteTools>=2);
console.log(JSON.stringify({catalog:catalog.length,whitepapers:knowledge.length,pages,localLinks:links,infraSites,interactiveLabs,chapters:chapterIndex.records.length,symbolTerms,reservedFigures,search:'separate lazy catalog, chapter and source-symbol indexes',legacyAnchors:'preserved'}));
