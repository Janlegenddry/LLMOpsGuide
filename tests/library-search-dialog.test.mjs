import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { rankSearch } from '../src/lib/library-filter.ts';
import {matchGlossary,glossaryComparison} from '../src/lib/glossary-search.ts';
import {explicitSourceQuery,matchRadarCatalog} from '../src/lib/global-radar-search.ts';
import {evidenceWanted,matchChapterEvidence,mergeDiscovery} from '../src/lib/chapter-symbol-search.ts';

test('title affinity ranks actual titles before incidental mentions, preserving date order for ties',()=>{
  const data=[{title:'Latest',search:'GPU KV Cache'}, {title:'KV Cache tuning',search:'KV Cache tuning GPU'}, {title:'KV Cache',search:'KV Cache GPU'}, {title:'Older',search:'KV Cache GPU'}];
  assert.deepEqual(rankSearch(data,'ｋｖ cache').map(x=>x.title),['KV Cache','KV Cache tuning','Latest','Older']);
  assert.deepEqual(rankSearch(data,'GPU tuning').map(x=>x.title),['KV Cache tuning']);
  assert.deepEqual(rankSearch(data,'').map(x=>x.title),data.map(x=>x.title));
  assert.equal(rankSearch(data,'unknown').length,0);
});

test('shared search lazy loads once, supports keyboard, safe text, retry, query while loading, and focus restoration', async () => {
  const astro=readFileSync(new URL('../src/components/SearchDialog.astro',import.meta.url),'utf8');
  const source=astro.match(/<script>\s*([\s\S]*?)<\/script>/)[1].replace(/^\s*import[^\n]+\n/gm,'');
  let active=null,openedHref=null;
  class Element extends EventTarget {
    value='';textContent='';hidden=false;open=false;children=[];attributes={};className='';dataset={};
    classList={toggle:()=>{}};
    focus(){active=this;}setAttribute(k,v){this.attributes[k]=v;}removeAttribute(k){delete this.attributes[k];}getAttribute(k){return this.attributes[k];}
    showModal(){this.open=true;}close(){this.open=false;this.dispatchEvent(new Event('close'));}
    scrollIntoView(){}click(){openedHref=this.href;this.dispatchEvent(new Event('click'));}
    set innerHTML(_value){this.children=[];}querySelector(key){this.parts??={};return this.parts[key]??=new Element();}
    append(child){this.children.push(child);}
  }
  const elements=Object.fromEntries(['search-dialog','search-close','search-input','search-results','search-count','search-empty','search-recovery','search-retry','search-browse','search-scope-all','search-scope-chapters'].map(id=>[`#${id}`,new Element()]));
  const opener=new Element(),frame=new Element();
  elements['#search-dialog'].dataset.searchIndex='/LLMOpsGuide/api/search-index.json';
  elements['#search-dialog'].dataset.chapterIndex='/LLMOpsGuide/api/chapter-search-index.json';
  elements['#search-dialog'].dataset.symbolIndex='/LLMOpsGuide/api/chapter-symbol-index.json';
  elements['#search-browse'].setAttribute('href','/LLMOpsGuide/library/');
  const data=[{title:'KV Cache <示意>',description:'资料 & 证据',section:'完整报告',href:'/LLMOpsGuide/radar/test/',search:'KV Cache GPU 缓存'}, {title:'学习路线',description:'系统知识地图',section:'文章',href:'/LLMOpsGuide/roadmap/llmops-roadmap/',search:'学习路线 地图'}];
  const document=new EventTarget();Object.defineProperty(document,'activeElement',{get:()=>active});
  document.querySelector=key=>key==='.site-frame'?frame:elements[key];
  document.querySelectorAll=key=>key==='[data-search-open]'?[opener]:elements['#search-results'].children;
  document.createElement=()=>new Element();
  active=opener;
  const requests=[];
  const fetch=url=>new Promise(resolve=>requests.push({url,resolve}));
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  vm.runInNewContext(stripTypeScriptTypes(source),{document,HTMLElement:Element,rankSearch,explicitSourceQuery,matchRadarCatalog,evidenceWanted,matchChapterEvidence,mergeDiscovery,matchGlossary,glossaryComparison,fetch,window:{setTimeout:fn=>fn()}});
  assert.equal(requests.length,0);
  function key(value,mod=false){const event=new Event('keydown',{cancelable:true});Object.assign(event,{key:value,ctrlKey:mod,metaKey:false});document.dispatchEvent(event);return event;}
  key('k',true);assert.ok(elements['#search-dialog'].open);assert.equal(active,elements['#search-input']);assert.ok('inert' in frame.attributes);
  assert.equal(requests[0].url,'/LLMOpsGuide/api/search-index.json');
  assert.match(elements['#search-count'].textContent,/加载/);
  requests[0].resolve({ok:false});await flush();
  assert.equal(elements['#search-empty'].hidden,true);assert.equal(elements['#search-recovery'].hidden,false);
  elements['#search-retry'].click();assert.equal(requests.length,2);
  elements['#search-input'].value='ｋｖ GPU';elements['#search-input'].dispatchEvent(new Event('input'));
  assert.equal(requests[2].url,'/LLMOpsGuide/api/chapter-search-index.json');
  requests[1].resolve({ok:true,json:async()=>({schemaVersion:1,records:data,terms:[{id:"dim",term:"Dim / Shape",aliases:["dim","维度"],category:"Token 与张量",definition:"张量轴",href:"/LLMOpsGuide/glossary/#dim"}]})});
  requests[2].resolve({ok:true,json:async()=>({schemaVersion:1,records:[{title:'前缀树页表',description:'章',section:'白皮书章节',href:'/LLMOpsGuide/knowledge/book/chapter/',search:'前缀树页表'}]})});await flush();
  assert.equal(requests[3].url,'/LLMOpsGuide/api/chapter-symbol-index.json');
  requests[3].resolve({ok:true,json:async()=>({schemaVersion:1,records:[]})});await flush();
  assert.equal(elements['#search-recovery'].hidden,true);
  assert.equal(elements['#search-results'].children.length,1);
  assert.equal(elements['#search-results'].children[0].querySelector('strong').textContent,'KV Cache <示意>');
  assert.equal(elements['#search-results'].children[0].tabIndex,-1);assert.equal(elements['#search-input'].getAttribute('aria-activedescendant'),'search-option-0');
  assert.equal(elements['#search-browse'].href,'/LLMOpsGuide/library/?query='+encodeURIComponent('ｋｖ GPU'));
  elements['#search-input'].value='维度';elements['#search-input'].dispatchEvent(new Event('input'));
  assert.equal(elements['#search-results'].children[0].href,'/LLMOpsGuide/glossary/#dim');assert.match(elements['#search-count'].textContent,/1 个术语/);
  elements['#search-input'].value='';elements['#search-input'].dispatchEvent(new Event('input'));
  key('ArrowDown');assert.equal(elements['#search-input'].getAttribute('aria-activedescendant'),'search-option-1');key('Enter');assert.equal(openedHref,'/LLMOpsGuide/roadmap/llmops-roadmap/');assert.equal(elements['#search-dialog'].open,false);key('k',true);
  elements['#search-input'].value='none';elements['#search-input'].dispatchEvent(new Event('input'));assert.ok(!elements['#search-empty'].hidden);assert.equal(elements['#search-results'].children.length,0);
  elements['#search-scope-chapters'].click();
  elements['#search-input'].value='前缀树';elements['#search-input'].dispatchEvent(new Event('input'));
  assert.equal(elements['#search-results'].children[0].href,'/LLMOpsGuide/knowledge/book/chapter/');
  assert.equal(elements['#search-browse'].hidden,true);
  key('Escape');assert.equal(elements['#search-dialog'].open,false);assert.equal(active,opener);assert.ok(!('inert' in frame.attributes));
  key('k',true);assert.equal(requests.length,4);key('Escape');
});
