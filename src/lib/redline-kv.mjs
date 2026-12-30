// Independent teaching codec; not the proprietary redlineKV implementation.
// Byte-level E4M3FN finite ordering per ONNX. Preserve signed zero identities, NaN escape.
export function fp8Value(byte){const s=byte&128?-1:1,e=(byte>>3)&15,m=byte&7;if(e===15&&m===7)return NaN;return s*(e===0?2**-6*m/8:2**(e-7)*(1+m/8));}
export const orderedBytes=Array.from({length:256},(_,i)=>i).filter(i=>!Number.isNaN(fp8Value(i))).sort((a,b)=>fp8Value(a)-fp8Value(b)||(b-a));
const rank=new Map(orderedBytes.map((v,i)=>[v,i]));
export const rankOf=x=>rank.get(x)??null;
export function prefixBlocks(ref,incoming){let n=0;while((n+1)*16<=Math.min(ref.length,incoming.length)&&ref.slice(n*16,n*16+16).every((v,i)=>v===incoming[n*16+i]))n++;return n}
export function anchorMatch(ref,incoming){
 const map=new Map;for(let i=0;i+8<=ref.length;i+=8){const key=ref.slice(i,i+8).join(',');if(!map.has(key))map.set(key,[]);map.get(key).push(i)}
 const matches=[];let prev=null;
 for(let p=0;p+16<=incoming.length;p+=16){
  let match=null,rejected=0,attempts=0;
  function verify(start,offset,kind){attempts++;if(start<0||start+16>ref.length||!incoming.slice(p,p+16).every((v,i)=>v===ref[start+i])){rejected++;return false}match={incoming:p,reference:start,offset,kind,shift:p-start};return true}
  if(prev!==null)verify(prev+16,null,'extend');
  if(!match)for(let o=0;o<=8&&!match;o++)for(const a of map.get(incoming.slice(p+o,p+o+8).join(','))??[]){if(verify(a-o,o,'anchor'))break}
  matches.push({...match,incoming:p,rejected,attempts,kind:match?.kind??'miss',reference:match?.reference??null,offset:match?.offset??null,shift:match?.shift??null});
  prev=match?.reference??null
 }
 return {matches,prefix:prefixBlocks(ref,incoming)};
}
export function deltaCode(pred,actual,width){
 if(!Number.isInteger(width)||width<2||width>7)throw Error('width');
 const limit=2**(width-1)-1,escape=2**width-1,p=rankOf(pred),a=rankOf(actual),delta=p===null||a===null?null:a-p;
 return delta!==null&&Math.abs(delta)<=limit?{code:delta+limit,escape:false,delta}:{code:escape,escape:true,delta};
}
export function encodePageAtWidth(pred,actual,width){
 if(pred.length!==actual.length||!pred.length)throw Error('length');
 const packed=new Uint8Array(Math.ceil(actual.length*width/8)),exceptions=[],codes=[];
 for(let i=0;i<actual.length;i++){const z=deltaCode(pred[i],actual[i],width);codes.push(z);if(z.escape)exceptions.push(actual[i]);for(let bit=0;bit<width;bit++)if(z.code&(1<<bit)){const j=i*width+bit;packed[j>>3]|=1<<(j&7)}}
 return{width,packed:[...packed],exceptions,codes};
}
export function decodePageAtWidth(pred,enc){
 const {width,packed,exceptions}=enc,limit=2**(width-1)-1,escape=2**width-1;let pos=0;const out=[];
 if(!Number.isInteger(width)||width<2||width>7||packed.length!==Math.ceil(pred.length*width/8))throw Error('packed length');
 for(let i=0;i<pred.length;i++){let code=0;for(let bit=0;bit<width;bit++){const j=i*width+bit;if(packed[j>>3]&(1<<(j&7)))code|=1<<bit}if(code===escape){if(pos>=exceptions.length)throw Error('missing escape');out.push(exceptions[pos++]);}else{const r=rankOf(pred[i]);if(r===null||r+code-limit<0||r+code-limit>=orderedBytes.length)throw Error('invalid delta rank');out.push(orderedBytes[r+code-limit])}}
 if(pos!==exceptions.length)throw Error('unused escape');return out;
}
export function encodePage(pred,actual,{header=12,alignment=16,refKey='ref-v1'}={}){
 if(pred.length!==actual.length||!actual.length||!Number.isInteger(header)||header<0||!Number.isInteger(alignment)||alignment<1)throw Error('invalid fixture');
 const align=n=>Math.ceil(n/alignment)*alignment;
 const rawCost=align(actual.length);let result={mode:'raw',cost:rawCost,rawCost,payload:actual.length,raw:[...actual],header:0,padding:rawCost-actual.length,refKey:null};
 for(const width of [2,3,4,5,6,7]){const x=encodePageAtWidth(pred,actual,width),payload=x.packed.length+x.exceptions.length,cost=align(header+payload);if(cost<result.cost)result={...x,mode:'delta',cost,rawCost,payload,header,padding:cost-header-payload,refKey};}
 return result;
}
export function decodePage(pred,enc,refKey){if(enc.mode==='raw')return [...enc.raw];if(enc.refKey!==refKey)throw Error('reference identity mismatch');return decodePageAtWidth(pred,enc)}
const reference=Array.from({length:64},(_,i)=>100+i);
export const editModes=['same','shift','false-anchor'];
export function tokenFixture(mode){
 let incoming;if(mode==='same')incoming=[...reference];else if(mode==='shift')incoming=[901,902,903,904,...reference.slice(0,60)];else if(mode==='false-anchor'){incoming=[...reference];incoming[0]=777;incoming[24]=778;}else throw Error('unknown token mode');
 return {reference,incoming,...anchorMatch(reference,incoming)};
}
export const pageModes=['small','mixed','wide','special'];
export function pageFixture(mode='small',length=32){
 if(!pageModes.includes(mode)||![32,128,2048].includes(length))throw Error('invalid page');
 const pred=Array.from({length},(_,i)=>orderedBytes[64+i%100]),actual=pred.map((p,i)=>mode==='wide'?orderedBytes[(rankOf(p)+125)%254]:mode==='mixed'&&i%5===0?orderedBytes[(rankOf(p)+80)%254]:orderedBytes[rankOf(p)+(i%5-2)]);
 if(mode==='special'){pred[0]=0;actual[0]=128;pred[1]=127;actual[1]=255;pred[2]=255;actual[2]=0;pred[3]=128;actual[3]=0;}
 return{pred,actual};
}
export const storageExample={rawGB:12.89,compressedGB:7.11,referenceGB:1.61};
export function referenceLedger(n,referencePresent=false){if(!Number.isInteger(n)||n<1||n>16)throw Error('count');const {rawGB,compressedGB,referenceGB}=storageExample;const base=rawGB/8*n,bytes=compressedGB/8*n+(referencePresent?0:referenceGB);return {n,base,bytes,saving:(1-bytes/base)*100,kind:n===8?'author-eight-derived':'linear-teaching-projection'};}
