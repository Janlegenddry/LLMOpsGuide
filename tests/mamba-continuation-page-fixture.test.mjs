import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const f=JSON.parse(fs.readFileSync(new URL('../src/lib/mamba-continuation-page-fixture.json',import.meta.url)));
test('fixed-source continuation preserves final chunks and bounds, positive truncated ends on absolute page',()=>{
 assert.equal(f.lengths.length,3888);assert.equal(f.assertions,10838);let off=0,zero=0,residual=0,truncated=0;const keys=new Set();
 for(const c of f.lengths){const [page,prefix,grid,policy,alignment,limit,remaining,base,head,oldAligned,newAligned,final]=c;const k=c.slice(0,7).join(':');assert(!keys.has(k));keys.add(k);assert(base>=0&&base<=Math.min(limit,remaining));assert(head>=0&&head<=Math.min(limit,remaining));if(final){assert.equal(base,remaining);assert.equal(head,remaining)}else{truncated++;if(base>0&&!oldAligned)off++;if(base>0&&head===0)zero++;if(head>0){assert.equal((prefix+head)%page,0);assert(newAligned);if(alignment!==null&&head%alignment!==0)residual++}}}
 assert.deepEqual([truncated,off,zero,residual],[2916,1566,996,343]);
 const x=f.lengths.find(c=>c[0]===8&&c[1]===11&&c[2]===1&&c[3]==='PREFERRED'&&c[4]===4&&c[5]===12&&c[6]===32);assert.deepEqual(x.slice(7,9),[12,5]);
});
test('fixed-source gate, fit wrapper and QSA LCM remain distinct controls',()=>{
 assert.equal(f.flags.length,64);assert.equal(f.fits.length,40);assert.equal(f.qsa.length,30);
 for(const x of f.flags)assert.equal(x.enabled,x.extra&&!x.dcp&&!x.disable&&x.supports&&x.parallelPublished&&x.page>1);
 for(const x of f.fits){const n=x.budget===null?0:x.ver==='head'&&!x.block&&x.budget<24?Math.max(0,Math.floor((x.prefix+Math.floor(x.budget/4)*4)/8)*8-x.prefix):Math.min(x.budget,24);assert.deepEqual(x.result,n?[n,x.budget]:null)}
 const gcd=(a,b)=>b?gcd(b,a%b):a;for(const x of f.qsa)assert.equal(x.result,x.ratio===null?x.prior:x.prior===null?x.ratio:x.prior*x.ratio/gcd(x.prior,x.ratio));
});
