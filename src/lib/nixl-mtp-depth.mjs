export const depthCases={cold322:{n:322,p:2,d:3,warm:0,pull:true},cold642:{n:642,p:2,d:3,warm:0,pull:true},warm322:{n:322,p:2,d:3,warm:128,pull:true},control330:{n:330,p:2,d:3,warm:0,pull:true},residual321:{n:321,p:1,d:3,warm:0,pull:true},sameDepth:{n:322,p:2,d:2,warm:0,pull:true},push322:{n:322,p:2,d:3,warm:0,pull:false}};
export function nixlDepth(mode,scenario){
 if(!['base','candidate'].includes(mode)||!Object.hasOwn(depthCases,scenario))throw new TypeError('invalid example');
 const c=depthCases[scenario],block=64,pc=c.n-Math.max(0,c.p-1),expected=c.n-Math.max(0,c.d-1),dc=c.pull?(pc===expected?expected:Math.min(pc,mode==='base'?expected:c.n-1)):expected,np=Math.ceil(pc/block),nd=Math.ceil(dc/block),warm=c.warm/block,need=nd-warm,starts=np-need;
 const pairs=Array.from({length:need},(_,i)=>({d:warm+i,p:starts+i,expected:warm+i,correct:warm+i===starts+i}));
 return {...c,block,pc,dc,expected,np,nd,warmBlocks:warm,pairs,correct:pairs.every(x=>x.correct),targetVerified:false,acceptance:null};
}
