// Logical physical bytes from fixed public DeepInfer KVCacheFormat fields.
export const formatRows=[
 {id:'main8',label:'主 / SWA MXFP8',data:512,scale:16,values:512,group:32,sf:'ue8m0',interleaved:true},
 {id:'main4',label:'主 KV FP4',data:256,scale:32,values:512,group:16,sf:'e4m3',interleaved:true},
 {id:'index4',label:'Index K MXFP4',data:64,scale:4,values:128,group:32,sf:'ue8m0',interleaved:false},
 {id:'index8-fp32',label:'Index FP8 + FP32',data:128,scale:4,values:128,group:128,sf:'fp32',interleaved:false},
 {id:'index8-mx',label:'Index MXFP8',data:128,scale:4,values:128,group:32,sf:'ue8m0',interleaved:false}
];
const gcd=(a,b)=>b?gcd(b,a%b):a;
export function kvLayout(id,n){
 const f=formatRows.find(r=>r.id===id);if(!f||!Number.isInteger(n)||n<=0||n>1024)throw new TypeError('invalid logical block');
 const token=f.data+f.scale,alignment=f.interleaved?32*token/gcd(32,token):32,block=n*token,stride=Math.ceil(block/alignment)*alignment;
 return {...f,token,n,alignment,block,stride,pad:stride-block,scaleCount:Math.ceil(f.values/f.group),dataTotal:n*f.data,scaleTotal:n*f.scale};
}
export function inferFormat(bytes,npu,sf){
 if(typeof npu!=='boolean'||!['any','ue8m0','e4m3','fp32'].includes(sf))throw new TypeError('invalid format query');
 const matches=formatRows.filter(r=>r.data+r.scale===bytes&&(!npu||r.id!=='index8-fp32')&&(sf==='any'||sf===r.sf));
 return {status:matches.length===1?'unique':matches.length>1?'ambiguous':'unsupported',matches:matches.map(r=>r.id)};
}
