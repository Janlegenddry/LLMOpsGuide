import{test}from'node:test';import assert from'node:assert/strict';
import{fp8Value,rankOf,orderedBytes,anchorMatch,tokenFixture,deltaCode,encodePageAtWidth,decodePageAtWidth,encodePage,decodePage,pageFixture,pageModes,referenceLedger}from'../src/lib/redline-kv.mjs';
test('8-token anchors only nominate candidates: verify all 16, preserve shifted spans and prefix semantics',()=>{
 const shifted=tokenFixture('shift');assert.equal(shifted.prefix,0);assert.deepEqual(shifted.matches.map(x=>x.reference),[null,12,28,44]);assert.deepEqual(shifted.matches.map(x=>x.kind),['miss','anchor','extend','extend']);
 const bad=tokenFixture('false-anchor');assert.equal(bad.prefix,0);assert.equal(bad.matches[1].reference,null);assert(bad.matches[1].rejected>0);assert.equal(bad.matches[2].reference,32);
 assert.equal(tokenFixture('same').prefix,4);
 const ref=Array.from({length:96},(_,i)=>i+1);for(let shift=0;shift<16;shift++){const incoming=[...Array.from({length:shift},(_,i)=>900+i),...ref].slice(0,96),r=anchorMatch(ref,incoming);for(const m of r.matches)if(m.reference!==null)assert.deepEqual(incoming.slice(m.incoming,m.incoming+16),ref.slice(m.reference,m.reference+16));assert.equal(r.matches[1].reference,16-shift)}
});
test('FP8 E4M3FN raw-byte reversible codec, all 65,536 pairs with 3-bit code/exception',()=>{
 assert.equal(orderedBytes.length,254);assert(Number.isNaN(fp8Value(127)));assert(Number.isNaN(fp8Value(255)));assert(Object.is(fp8Value(128),-0));assert.equal(fp8Value(126),448);assert.notEqual(rankOf(0),rankOf(128));
 for(let i=0;i<256;i++)for(let j=0;j<256;j++){const enc=encodePageAtWidth([i],[j],3);assert.deepEqual(decodePageAtWidth([i],enc),[j]);assert.equal(deltaCode(i,j,3).escape,enc.exceptions.length===1)}
 for(const mode of pageModes)for(const length of [32,128,2048]){const {pred,actual}=pageFixture(mode,length),enc=encodePage(pred,actual);assert.deepEqual(decodePage(pred,enc,'ref-v1'),actual);assert(enc.cost<=enc.rawCost);if(enc.mode==='delta')assert.throws(()=>decodePage(pred,enc,'ref-v2'),/identity/);if(mode==='wide')assert.equal(enc.mode,'raw')}
 const {pred,actual}=pageFixture('special',128),z=encodePageAtWidth(pred,actual,3);assert.throws(()=>decodePageAtWidth(pred,{...z,exceptions:[]}));
});
test('reference is paid once and author n=8 arithmetic is distinct from projections',()=>{
 const a=referenceLedger(8,true),b=referenceLedger(8,false);assert(Math.abs(a.saving-44.84)<.1);assert(Math.abs(b.bytes-8.72)<1e-9);assert(Math.abs(b.saving-32.35)<.1);assert.equal(a.kind,'author-eight-derived');assert.equal(referenceLedger(16).kind,'linear-teaching-projection');assert(referenceLedger(1).saving<0)
});
