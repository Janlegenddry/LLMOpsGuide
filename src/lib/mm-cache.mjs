// Teaching decisions, not an implementation of the proposed RFC.
export function embeddingCase({kv=false,match=true,mode='buffer',layer='L3',readMs=60,overlapMs=50,encoderMs=80,timeout=false}={}){
 const host=mode==='cache'?'持久驻留 + 中转':mode==='buffer'?'仅临时中转':'直接设备路径（假设具备能力）';
 if(kv)return{path:'KV覆盖',host,wait:0,encoder:0,remote:0,reason:'前缀已覆盖该媒体，无需查embedding'};
 if(!match)return{path:'本地重算',host,wait:encoderMs,encoder:1,remote:0,reason:'身份不匹配，禁止复用'};
 if(layer==='L1')return{path:'L1命中',host,wait:0,encoder:0,remote:0,reason:'设备侧合法 embedding'};
 if(layer==='L2'&&mode==='cache')return{path:'L2命中',host,wait:Math.max(0,10-overlapMs),encoder:0,remote:0,reason:'教学Host读10ms'};
 if(layer==='miss')return{path:'本地重算',host,wait:encoderMs,encoder:1,remote:0,reason:'已知没有合法缓存'};
 if(timeout)return{path:'超时→重算',host,wait:Math.max(0,readMs-overlapMs)+encoderMs,encoder:1,remote:1,reason:'保守教学串行回退；无真实排队模型'};
 return{path:'L3命中',host,wait:Math.max(0,readMs-overlapMs),encoder:0,remote:1,reason:'教学读取完成；实际还需身份、字节与分布式状态验收'};
}
export function sameIdentity(a,b){return ['media','processor','model','dtype','layout','modality'].every(k=>a[k]===b[k])}
