import { readFileSync,readdirSync,existsSync } from 'node:fs';
import { resolve,extname,relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findEncodingDefect } from '../src/lib/text-encoding.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const output=process.argv.includes('--dist');
const dirs=output?['dist']:['src','public','handbook-src'];
const textExt=new Set(['.json','.svg','.html','.md','.mdx','.astro','.ts','.mjs','.js','.css','.xml','.txt']);
const utf8=new TextDecoder('utf-8',{fatal:true});
let files=0,strings=0;const findings=[];
function check(s,name){
  strings++;
  // JSON string escapes and numeric HTML entities must not conceal corruption.
  // Keep literal tokenizer illustrations untouched; decoded JSON checks them with the same rules.
  const hit=findEncodingDefect(s);
  if(hit)findings.push({file:name,...hit});
}
function checkJson(value,name){
  if(typeof value==='string')check(value,name);
  else if(Array.isArray(value))value.forEach((v,i)=>checkJson(v,name+'['+i+']'));
  else if(value&&typeof value==='object')Object.entries(value).forEach(([k,v])=>{check(k,name+' (key)');checkJson(v,name+'.'+k);});
}
function visit(dir){
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    const file=resolve(dir,entry.name);
    if(entry.isDirectory())visit(file);
    else if(entry.isFile()&&textExt.has(extname(file))){
      const name=relative(root,file);if(name==='src/lib/text-encoding.mjs')continue;files++;
      let s;try{s=utf8.decode(readFileSync(file));}catch{findings.push({file:name,kind:'invalid-utf8'});continue;}
      if(extname(file)==='.json'){try{checkJson(JSON.parse(s),name);}catch{findings.push({file:name,kind:'invalid-json'});}}
      else {
        check(s,name);
        // Decode numeric references for C1/replacement bytes, even when browser normalizes them.
        if(/&#(?:x[0-9a-f]+|[0-9]+);/i.test(s)){
          const decoded=s.replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(m,n)=>{const cp=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return cp>0&&cp<=0x10ffff?String.fromCodePoint(cp):m;});
          if(decoded!==s)check(decoded,name+' (numeric references)');
        }
      }
    }
  }
}
for(const d of dirs){const dir=resolve(root,d);if(existsSync(dir))visit(dir);else if(output)throw Error('Build dist before checking encoding');}
if(findings.length){console.error(JSON.stringify({files,strings,defects:findings.slice(0,30),total:findings.length},null,2));process.exitCode=1;}
else console.log(JSON.stringify({encoding:output?'built output':'source',files,strings,defects:0}));
