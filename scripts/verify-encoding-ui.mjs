// Browser-level regression for user-visible dropdowns, SVG labels, narration and original diagram images.
// Optional book IDs restrict a local run; no IDs checks every whitepaper with mechanism animations/SVGs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { findEncodingDefect } from '../src/lib/text-encoding.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const ids=new Set(process.argv.slice(2));
const dist=path.resolve('dist'),prefix='/LLMOpsGuide/',origin='https://guanzhi-library.invalid';
const books=fs.readdirSync('src/content/whitepapers').filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync('src/content/whitepapers/'+f,'utf8'))).filter(b=>!ids.size||ids.has(b.id));
assert.equal(ids.size?books.length:0,ids.size);
const entries=books.flatMap(b=>[{url:'knowledge/'+b.id+'/',diagram:!!b.diagram,images:0},...b.chapters.map(c=>({url:'knowledge/'+b.id+'/'+c.id+'/',diagram:!!c.diagram,images:(c.html.match(/<img\s[^>]*src="[^"]+\.svg"/g)||[]).length}))]).filter(e=>e.diagram||e.images);
const mime={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml; charset=utf-8','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
let checked=0,scenes=0,images=0;const errors=[];
try{
 await Promise.all(Array.from({length:5},async(_,worker)=>{
  const context=await browser.newContext({viewport:{width:1440,height:900},locale:'zh-CN',reducedMotion:'reduce',offline:true,serviceWorkers:'block'});
  await context.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||!u.pathname.startsWith(prefix))return r.abort();
   let f=path.resolve(dist,decodeURIComponent(u.pathname.slice(prefix.length)));if(!f.startsWith(dist+path.sep))return r.abort();
   if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
   if(!fs.existsSync(f))return r.fulfill({status:404,body:'not found'});
   return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  const page=await context.newPage();
  for(let i=worker;i<entries.length;i+=5){const e=entries[i];try{
    const r=await page.goto(origin+prefix+e.url,{waitUntil:'load'});assert.equal(r.status(),200);
    const visible=await page.evaluate(async()=>{
     const imgs=[...document.querySelectorAll('.whitepaper-prose img[src$=".svg"]')];for(const img of imgs){img.loading='eager';await img.decode();}
     return {images:imgs.length,graph:[...document.querySelectorAll('[data-mechanism-replay] .animation-graph text,[data-mechanism-replay] .animation-graph title,[data-replay-select] option,[data-relation]')].map(n=>n.textContent)};
    });assert.equal(visible.images,e.images);
    for(const s of visible.graph)assert.equal(findEncodingDefect(s),null,e.url+' '+s);
    if(e.diagram){
     const graph=page.locator('[data-mechanism-replay]');assert.equal(await graph.count(),1);await graph.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('[data-mechanism-replay]')?.hasAttribute('data-ready'));
     const select=graph.locator('[data-replay-select]');const count=await select.locator('option').count();assert(count>0);
     for(let j=0;j<count;j++){
      await select.selectOption(String(j));
      const texts=await graph.locator('[data-replay-transfer],[data-replay-detail],[data-replay-scenario]').allTextContents();
      assert(texts.some(t=>t.trim()));for(const s of texts)assert.equal(findEncodingDefect(s),null,e.url+' '+s);scenes++;
     }
     if(e.url==='knowledge/study-mini-sglang-profile/'){
      await select.selectOption('0');
      assert.match(await select.locator('option:checked').textContent(),/HTTP 客户端 → Tokenizer/);
      assert.match((await graph.locator('.animation-node-label').allTextContents()).join('|'),/HTTP 客户端/);
      if(process.env.ENCODING_SCREENSHOT)await graph.screenshot({path:process.env.ENCODING_SCREENSHOT});
     }
    }
    checked++;images+=visible.images;
   }catch(err){errors.push({url:e.url,error:err.message});}}
  await context.close();
 }));
}finally{await browser.close();}
console.log(JSON.stringify({checked,expected:entries.length,scenes,images,errors},null,2));if(errors.length)process.exitCode=1;
