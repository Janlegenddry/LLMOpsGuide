export function view({capacity=96,rate=90,weight=48,other=8,compare=144}={}){
 const calc=total=>{const reserved=total*(100-rate)/100,budget=total-reserved,used=weight+other,raw=budget-used;return{total,reserved,budget,weight,other,raw,kv:Math.max(0,raw),ok:raw>=0}};
 return{a:calc(capacity),b:calc(compare),rate,delta:calc(compare).kv-calc(capacity).kv}
}
