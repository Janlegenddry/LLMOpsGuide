import test from 'node:test';import assert from 'node:assert/strict';
import{intrinsicDimensions,figureDimensions}from '../src/lib/figure-dimensions.mjs';
import{readingTables}from '../src/lib/reading-tables.mjs';
import{resolve}from 'node:path';
test('static SVG and PNG intrinsic sizes reserve exact lazy-image layout; malformed files ignored',()=>{
 assert.deepEqual(intrinsicDimensions(Buffer.from('<svg width="960" height="1160" viewBox="0 0 960 1160">'),'.svg'),{width:960,height:1160});
 assert.deepEqual(intrinsicDimensions(Buffer.from('<svg viewBox="0 0 1200 600">'),'.svg'),{width:1200,height:600});
 assert.deepEqual(intrinsicDimensions(Buffer.from('<svg width="300px" viewBox="0 0 1200 600">'),'.svg'),{width:300,height:150});
 assert.equal(intrinsicDimensions(Buffer.from('<svg width="0" height="0">'),'.svg'),null);
 const png=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(png);png.write('IHDR',12);png.writeUInt32BE(800,16);png.writeUInt32BE(400,20);assert.deepEqual(intrinsicDimensions(png,'.png'),{width:800,height:400});
 assert.equal(intrinsicDimensions(Buffer.alloc(10),'.png'),null);
});
test('presentation sizing accepts only verified public local figure paths, retains lazy and ext links untouched',()=>{
 const publicRoot=resolve('public'),src='/LLMOpsGuide/knowledge-assets/sglang/figures/figure-0120.svg';
 assert.deepEqual(figureDimensions(src,publicRoot),{width:960,height:1160});
 for(const s of ['https://example.org/figure.svg','/LLMOpsGuide/knowledge-assets/../figure.svg','/LLMOpsGuide/other/figure.svg'])assert.equal(figureDimensions(s,publicRoot),null);
 const h=readingTables('<figure><img src="'+src+'" alt="diagram" loading="lazy"><figcaption id="keep">Fig</figcaption></figure>',{publicRoot});
 assert.match(h,/loading="lazy" width="960" height="1160"/);assert.match(h,/id="keep"/);
 assert.equal(readingTables('<img src="https://example.org/test.svg">',{publicRoot}),'<img src="https://example.org/test.svg">');
});
