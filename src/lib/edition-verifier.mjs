// A narrowly scoped, authored interactive edition is permitted only after explicit review.
// Ordinary whitepaper chapter fragments still pass the inert-content sanitizer.
import {parse} from 'parse5';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
export function verifyAuthoredEdition(book,publicRoot){
 if(!book.editionUrl)return null;
 if(!['sglang','vllm'].includes(book.id)||book.editionUrl!=='/LLMOpsGuide/editions/'+book.id+'/index.html')throw Error('Unrecognized authored edition');
 const file=resolve(publicRoot,book.editionUrl.slice('/LLMOpsGuide/'.length));
 const raw=readFileSync(file,'utf8');
 if(raw.length>12*1024*1024)throw Error('Authored edition unexpectedly large');
 const nodes=[];const walk=n=>{nodes.push(n);n.childNodes?.forEach(walk);};walk(parse(raw));
 const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
 const csp=nodes.find(n=>n.tagName==='meta'&&attr(n,'http-equiv')?.toLowerCase()==='content-security-policy');
 if(!csp)throw Error('Authored edition missing CSP');
 const policy=attr(csp,'content').split(';').map(x=>x.trim()).filter(Boolean);
 const directive=k=>policy.find(x=>x.startsWith(k+' '))?.slice(k.length+1).trim();
 for(const k of ['default-src','connect-src','object-src','form-action'])if(directive(k)!=="'none'")throw Error('Unsafe authored edition policy '+k);
 const hashes=(directive('script-src')||'').split(/\s+/);
 if(!hashes.length||hashes.some(h=>!/^'sha256-[A-Za-z0-9+/]+=+'$/.test(h)))throw Error('Edition scripts need exact SHA-256 CSP hashes');
 const ids=new Set();let scripts=0;
 for(const n of nodes){const id=attr(n,'id');if(id){if(ids.has(id))throw Error('Duplicate edition anchor '+id);ids.add(id);}
  if(['iframe','object','embed','base'].includes(n.tagName))throw Error('Unreviewed embedded element in edition');
  if(n.tagName==='script'){
   if(attr(n,'src'))throw Error('External edition script not allowed');
   const type=attr(n,'type')||'';if(type&&!['text/javascript','application/javascript','module'].includes(type))continue;
   const text=(n.childNodes||[]).map(c=>c.value||'').join('');
   const hash="'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
   if(!hashes.includes(hash))throw Error('Edition executable script not hash-pinned');
   scripts++;
  }
 }
 if(!scripts||!nodes.some(n=>n.tagName==='a'&&attr(n,'href')==='/LLMOpsGuide/knowledge/'+book.id+'/'))throw Error('Edition missing scripts or return link');
 for(const c of book.chapters){if(!c.editionAnchor||!ids.has(c.editionAnchor.replace(/^#/,'')))throw Error('Native chapter missing original edition anchor '+book.id+'/'+c.id);}
 return {id:book.id,bytes:Buffer.byteLength(raw),scripts,chapterAnchors:book.chapters.length,sha256:createHash('sha256').update(raw).digest('hex')};
}
