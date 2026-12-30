// Educational, decimal TB/s and TFLOP/s. H20 BF16 dense reported; 910B FP16 Cube reported.
export const profiles=[{id:'h20',label:'H20 96GB（BF16 Tensor）',peak:148,bw:4,capacity:96},{id:'npu',label:'论文 910B 64GB（FP16 Cube）',peak:294.9,bw:1.6,capacity:64}];
export function bound({intensity=64,compute=100,memory=100}={}){
 if(![1,8,16,32,37,64,92.5,128,184,256,512].includes(intensity)||![50,70,85,100].includes(compute)||![50,70,85,100].includes(memory))throw Error('invalid setting');
 return profiles.map(x=>{const peak=x.peak*compute/100,bw=x.bw*memory/100,ridge=peak/bw,bandwidthBound=bw*intensity;return {...x,peak,bw,ridge,bandwidthBound,rate:Math.min(peak,bandwidthBound),limited:bandwidthBound<peak?'memory':bandwidthBound>peak?'compute':'balanced'}})
}
export function cost({rate=4,quantity=1,qualified=1000,success=90}={}){
 if(![1,2,4,8].includes(rate)||![1,2,4,8].includes(quantity)||![100,500,1000,2000].includes(qualified)||![50,75,90,100].includes(success))throw Error('invalid teaching case');
 const total=rate*quantity,goodput=qualified*success/100;
 return {total,goodput,perMillion:total*1e6/(goodput*3600)}
}
// Logarithmic horizontal axis, linear vertical axis: a bandwidth line must be
// sampled in log space rather than connecting the endpoints by a straight line.
export function curvePoints(profile,intensity=64){
 const points=[...Array.from({length:145},(_,i)=>2**(9*i/144)),profile.ridge,intensity].filter(i=>i>=1&&i<=512);
 return [...new Set(points)].sort((a,b)=>a-b).map(i=>({i,rate:Math.min(profile.peak,profile.bw*i)}));
}
export function curvePath(profile,intensity=64){
 return curvePoints(profile,intensity).map((v,i)=>(i?'L':'M')+(42+Math.log2(v.i)/9*282).toFixed(3)+' '+(153-v.rate/320*120).toFixed(3)).join(' ');
}
