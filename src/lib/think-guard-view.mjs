export function budget(maxNew=2048,explicit=-1,hard=-1){
 const reserve=maxNew<=16?Math.max(1,Math.floor(maxNew/2)):Math.max(Math.floor(maxNew*.25),Math.min(512,Math.floor(maxNew/2)));
 const dynamic=Math.max(1,maxNew-reserve);return {dynamic,effective:Math.min(explicit>=0?explicit:dynamic,hard>=0?hard:Infinity),reserve};
}
export function remaining(pattern,committed,overlap){
 let seen=pattern.slice(0,committed);for(const token of overlap){seen.push(token);if(seen.length>=pattern.length&&pattern.every((v,i)=>seen[seen.length-pattern.length+i]===v))return[]}
 for(let n=Math.min(seen.length,pattern.length-1);n>0;n--)if(pattern.slice(0,n).every((v,i)=>seen[seen.length-n+i]===v))return pattern.slice(n);
 return [...pattern];
}
export function view({maxNew=2048,explicit=-1,hard=-1,mode='budget',eligibility='supported',overlap='partial',step=4}={}){
 const x=budget(maxNew,explicit,hard);const committed=mode==='normal'?Math.max(0,x.effective-64):mode==='budget'?x.effective:Math.min(64,x.effective);
 const armed=eligibility==='supported'&&mode!=='normal';const pattern=[10,10,20],prefix=1,uncommitted=overlap==='natural'?[10,20]:overlap==='partial'?[10]:overlap==='mismatch'?[0]:[];
 const rem=armed?remaining(pattern,prefix,uncommitted):[];
 return {...x,maxNew,committed,remainingBudget:Math.max(0,maxNew-x.effective),armed,pattern,prefix,uncommitted,rem,step,mode,eligibility,action:!armed?'bypass':step<2?'armed':rem.length===0?'natural':step<4?'force':'answer-opportunity'};
}
