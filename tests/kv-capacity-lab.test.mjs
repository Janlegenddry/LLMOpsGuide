import test from 'node:test';import assert from 'node:assert/strict';
import{defaults,calculateCapacity,renderCapacity,GiB,MiB,phases}from '../src/lib/kv-capacity-lab.ts';
test('exact GQA bytes, retained pages, per-rank, total and concurrency; weight format independent',()=>{
 const m=calculateCapacity(defaults);assert.equal(m.layerBytes,4096n);assert.equal(m.nominalBytes,327680n);assert.equal(m.banks[0].pages,1684);assert.equal(m.banks[0].allocated,215552);assert.equal(m.banks[0].tail,84);assert.equal(m.logical,215468n*327680n);assert.equal(m.paged,215552n*327680n);assert.equal(m.rankKv,215552n*40960n);assert.equal(m.totalKv,m.paged);assert(m.fits);assert.equal(m.maxRequests,2n);assert.deepEqual(calculateCapacity({...defaults,weight:'bf16'}),m);
 const fp8=calculateCapacity({...defaults,kBytes:1,vBytes:1});assert.equal(fp8.rankKv,m.rankKv/2n);
});
test('TP head replicas double aggregate physical storage; invalid layout blocks physical estimate',()=>{
 const shard=calculateCapacity(defaults),group=calculateCapacity({...defaults,tp:16,layout:'group'});assert.equal(group.localHeads,1);assert.equal(group.rankKv,shard.rankKv);assert.equal(group.totalKv,shard.totalKv*2n);
 for(const x of [{...defaults,tp:16,layout:'shard'},{...defaults,tp:3,layout:'group'},{...defaults,arch:'mla',layout:'shard'}]){const z=calculateCapacity(x);assert(z.layoutError);assert.equal(z.rankKv,null);assert.equal(z.maxRequests,null);assert(!z.fits)}
});
test('MLA compressed representation, split full/window retention and fixed independent state',()=>{
 const a=calculateCapacity({...defaults,arch:'mla',layout:'replicate',full:60,latent:512,rope:64,latentBytes:1,ropeBytes:2});assert.equal(a.layerBytes,640n);assert.equal(a.nominalBytes,38400n);assert.equal(a.rankKv,a.paged);assert.equal(a.totalKv,a.paged*8n);
 const b=calculateCapacity({...defaults,seq:129,page:16,full:4,swa:4,window:64,heads:2,dim:8,tp:2,stateMiB:32});assert.equal(b.layerBytes,64n);assert.equal(b.nominalBytes,512n);assert.equal(b.steadyBytes,256n);assert.deepEqual(b.banks.map(z=>[z.retained,z.allocated,z.tail]),[[129,144,15],[64,64,0]]);assert.equal(b.logical,4n*64n*(129n+64n));assert.equal(b.paged,4n*64n*(144n+64n));assert.equal(b.rankKv,b.paged/2n);assert.equal(b.rankReq,b.rankKv+32n*MiB);
 const noState=calculateCapacity({...defaults,seq:129,page:16,full:4,swa:4,window:64,heads:2,dim:8,tp:2,stateMiB:0});assert.equal(b.rankReq-noState.rankReq,32n*MiB);
});
test('capacity boundary, large exact integers and invalid inputs',()=>{
 assert.equal(calculateCapacity({...defaults,budgetGiB:0}).maxRequests,0n);
 assert(!calculateCapacity({...defaults,budgetGiB:8,concurrency:8}).fits);
 const huge=calculateCapacity({...defaults,seq:1048576,full:128,heads:128,dim:1024,kBytes:4,vBytes:4,tp:128,layout:'replicate',concurrency:2048});assert(huge.physical*2048n>BigInt(Number.MAX_SAFE_INTEGER));
 for(const x of [{seq:0},{full:0,swa:0},{swa:129},{heads:0},{page:0},{budgetGiB:NaN},{concurrency:0}])assert.throws(()=>calculateCapacity({...defaults,...x}));
 assert.equal(calculateCapacity({...defaults,latent:NaN}).rankKv,calculateCapacity(defaults).rankKv);
 for(let i=0;i<phases.length;i++)assert(!/undefined|NaN/.test(renderCapacity(defaults,i)));
 assert.match(renderCapacity({...defaults,tp:16,layout:'shard'},4),/data-verdict="layout"/);
 assert.match(renderCapacity({...defaults,budgetGiB:0},4),/data-verdict="over"/);
});

test('SWA ideal packing is a lower bound: absolute 1..128 spans two un-repacked pages',()=>{
 const x={...defaults,seq:129,full:0,swa:1,window:128,page:128};
 const m=calculateCapacity(x);assert.equal(m.banks[1].retained,128);assert.equal(m.banks[1].pages,1);assert.equal(m.banks[1].absolutePages,2);
 assert.equal(m.banks[1].paged,128n*m.layerBytes);
 assert.match(renderCapacity(x,4),/data-absolute-pages="2"/);
 assert.match(renderCapacity(x,4),/理想对齐\/打包下界，非实际物理分配/);
 assert.match(renderCapacity(x,4),/理想对齐打包账（非实际准入）/);
 const y=calculateCapacity({...x,seq:256});assert.equal(y.banks[1].absolutePages,1);
});
