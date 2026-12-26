import { readFileSync, readdirSync, existsSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { validateKnowledge } from '../src/lib/knowledge-store.mjs';
import {verifyAuthoredEdition} from '../src/lib/edition-verifier.mjs';
import { validateWhitepaperBook,verifyWhitepaperAsset } from '../src/lib/whitepaper-store.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),publicRoot=resolve(root,'public'),booksRoot=resolve(root,'src/content/whitepapers');
const records=validateKnowledge(JSON.parse(readFileSync(`${root}src/content/knowledge.json`,'utf8')),{publicRoot});
const noticesFile=resolve(root,'src/content/whitepaper-notices.json');const notices=existsSync(noticesFile)?JSON.parse(readFileSync(noticesFile,'utf8')).books:[];
const files=existsSync(booksRoot)?readdirSync(booksRoot).filter(f=>f.endsWith('.json')):[];const ids=new Set(),assets=new Set();let chapters=0,animated=0;const editions=[];for(const f of files){const book=validateWhitepaperBook(JSON.parse(readFileSync(resolve(booksRoot,f),'utf8')),{publicRoot});if(ids.has(book.id))throw Error('白皮书 ID 重复');ids.add(book.id);const edition=verifyAuthoredEdition(book,publicRoot);if(edition)editions.push(edition);const notice=notices.find(n=>n.id===book.id);if(book.kind==='model-study'||book.kind==='component-review'){const u=new URL(book.source.url);if(!book.scope||!book.license||book.licenseUrl!==book.source.url||(book.kind==='model-study'&&u.hostname!=='huggingface.co')||(book.kind==='component-review'&&!(u.hostname==='github.com'&&/^\/deepseek-ai\/DeepEP-Ascend\/tree\/[a-f0-9]{40}$/.test(u.pathname))))throw Error(`公开解读来源或许可边界无效：${book.id}`);if(notice)throw Error(`公开解读不得虚构上游许可文件：${book.id}`);}else if(!notice||notice.commit!==book.commit||notice.license!==book.license||!Array.isArray(notice.files)||!notice.files.some(f=>f.name==='LICENSE'&&f.text.trim()&&f.url===book.licenseUrl))throw Error(`缺固定上游 LICENSE：${book.id}`);const record=records.find(r=>r.id===book.id);if(!record||record.readUrl!==`/knowledge/${book.id}/`||record.source.url!==book.source.url||record.title!==book.title)throw Error(`未登记的白皮书 ${book.id}`);chapters+=book.chapters.length;animated+=Number(!!book.diagram)+book.chapters.filter(c=>c.diagram).length;for(const a of book.assets){const p=resolve(publicRoot,a.replace(/^\/LLMOpsGuide\//,''));verifyWhitepaperAsset(p);assets.add(p);}}
// Previously published source snapshots remain reachable at legacy chapter URLs.
const archiveRoot=resolve(root,'src/content/whitepaper-archives');let archivedChapters=0;
if(existsSync(archiveRoot))for(const f of readdirSync(archiveRoot).filter(x=>x.endsWith('.json'))){
 const book=validateWhitepaperBook(JSON.parse(readFileSync(resolve(archiveRoot,f),'utf8')),{publicRoot});
 if(!ids.has(book.id)||!['vllm','sglang'].includes(book.id))throw Error('Unexpected archived whitepaper');
 const current=JSON.parse(readFileSync(resolve(booksRoot,book.id+'.json'),'utf8'));
 if(book.commit!==current.commit){const keys=new Set(current.chapters.map(c=>c.id));if(book.chapters.some(c=>keys.has(c.id)))throw Error('Legacy chapter overlaps updated edition: '+book.id);archivedChapters+=book.chapters.length;}
 for(const a of book.assets){const p=resolve(publicRoot,a.replace(/^\/LLMOpsGuide\//,''));verifyWhitepaperAsset(p);assets.add(p);}
}
for(const r of records)if(r.readUrl.startsWith('/knowledge/')&&!ids.has(r.id))throw Error(`站内白皮书缺正文：${r.id}`);
const inspect=dir=>{for(const n of readdirSync(dir,{withFileTypes:true})){const p=resolve(dir,n.name);if(n.isSymbolicLink()||lstatSync(p).isSymbolicLink())throw Error('白皮书资源不得使用符号链接');if(n.isDirectory())inspect(p);else if(!assets.has(p))throw Error(`未登记白皮书资源：${p}`);}};const assetsRoot=resolve(publicRoot,'knowledge-assets');if(existsSync(assetsRoot))inspect(assetsRoot);
console.log(JSON.stringify({whitepapers:records.length,converted:ids.size,chapters,archivedChapters,animated,assets:assets.size,editions,hostedFiles:'validated',publicScope:'explicit'}));
