import {readFileSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
const cache=new Map();
const valid=(n)=>Number.isFinite(n)&&n>0&&n<=100000;
const integerPair=(w,h)=>valid(w)&&valid(h)?{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(h))}:null;
export function intrinsicDimensions(bytes,ext){
 if(ext==='.png'){
  if(bytes.length<24||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.subarray(12,16).toString()!=='IHDR')return null;
  return integerPair(bytes.readUInt32BE(16),bytes.readUInt32BE(20));
 }
 if(ext!=='.svg')return null;
 const root=bytes.toString('utf8').match(/^\s*(?:<\?xml[^>]*>\s*)?<svg\b[^>]*>/i)?.[0];
 if(!root)return null;
 const raw=(name)=>root.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(["\'])(.*?)\\1','i'))?.[2];
 const number=(s)=>/^\d+(?:\.\d+)?(?:px)?$/i.test(s||'')?Number.parseFloat(s):NaN;
 const w=number(raw('width')),h=number(raw('height'));
 if(valid(w)&&valid(h))return integerPair(w,h);
 const vb=raw('viewBox')?.trim().split(/[\s,]+/).map(Number);
 if(vb?.length!==4||!vb.every(Number.isFinite)||!valid(vb[2])||!valid(vb[3]))return null;
 return valid(w)?integerPair(w,w*vb[3]/vb[2]):valid(h)?integerPair(h*vb[2]/vb[3],h):integerPair(vb[2],vb[3]);
}
// Only already-sanitized public whitepaper assets; do not inspect external URLs,
// parent paths, symlinks, or unsupported image formats.
export function figureDimensions(src,publicRoot){
 if(!publicRoot||typeof src!=='string'||!/^\/LLMOpsGuide\/knowledge-assets\/(?:[a-z0-9][a-z0-9_-]*\/)+[a-z0-9][a-z0-9._-]*\.(?:svg|png)$/i.test(src)||src.includes('..'))return null;
 const path=resolve(publicRoot,src.replace(/^\/LLMOpsGuide\//,''));
 if(cache.has(path))return cache.get(path);
 let size=null;
 try{
  const root=realpathSync(resolve(publicRoot,'knowledge-assets')),file=realpathSync(path);
  if(file.startsWith(root+sep)&&!lstatSync(path).isSymbolicLink()&&lstatSync(file).isFile())size=intrinsicDimensions(readFileSync(file),extname(file).toLowerCase());
 }catch{/* Asset validation is performed separately; never inspect alternate paths. */}
 cache.set(path,size);return size;
}
