// Original finite-state teaching comparison, not execution of proxy servers.
export const proxyCases=[
 {id:'idle',label:'已移除，旧成功晚到（idle）',action:'remove',result:'success',busy:false},
 {id:'busy',label:'已移除，旧成功晚到（busy）',action:'remove',result:'success',busy:true},
 {id:'readd-success',label:'同地址重新注册：旧成功',action:'readd',result:'success',busy:false},
 {id:'readd-retry',label:'同地址重新注册：旧失败重试',action:'readd',result:'retry',busy:false},
 {id:'readd-drop',label:'同地址重新注册：旧失败耗尽',action:'readd',result:'drop',busy:false},
 {id:'wrong-role',label:'错误角色移除：保留真实pending',action:'wrong-role',result:'retry',busy:false},
 {id:'current-retry',label:'当前注册的真实失败重试',action:'keep',result:'retry',busy:false}
];
const mk=(pending='A',live='—',retries=0,taint=false,note='')=>({pending,live,retries,taint,note});
export function proxyFrame(id,step){
 const c=proxyCases.find(x=>x.id===id);if(!c||!Number.isInteger(step)||step<0||step>4)throw Error('invalid teaching state');
 if(step<2)return{c,step,old:mk('A','—',0,false,step===0?'注册 A':'锁外探针 A'),fixed:mk('A','—',0,false,step===0?'注册 A':'锁外探针 A')};
 let o,f;
 if(c.action==='remove'){o=c.busy?mk('A','—',0,true,'错误把 pending 标成 draining'):mk('—','—',0,false,'等待项删除');f=mk('—','—',0,false,'按 role 取消 pending');}
 else if(c.action==='readd'){o=mk('B','—',0,false,'重新注册同地址 B');f=mk('B','—',0,false,'新注册对象 B');}
 else if(c.action==='wrong-role'){o=mk('—','—',0,false,'原 idle 路径按 key 误删');f=mk('A','—',0,false,'role 不匹配，保留 A');}
 else{o=mk('A','—',0,false,'当前 A 保持');f=mk('A','—',0,false,'当前 A 保持');}
 if(step>=3){
  if(c.action==='remove'){o=c.busy?mk('—','—',0,false,'KeyError：试图 push 不存在的 live key'):mk('—','A（过期）',0,false,'旧成功重新激活');f=mk('—','—',0,false,'忽略旧 A 回执');}
  else if(c.action==='readd'){o=c.result==='success'?mk('—','B（旧证据）',0,false,'以 A 的成功推进 B 地址'):c.result==='retry'?mk('B','—',1,false,'旧失败消耗 B retry'):mk('—','—',0,false,'旧失败删除 B');f=mk('B','—',0,false,'忽略旧 A 回执');}
  else if(c.action==='wrong-role'){o=mk('—','—',0,false,'A 已被误删，无法重试');f=mk('A','—',1,false,'A 仍是当前，真实失败递增');}
  else{o=mk('A','—',1,false,'真实失败递增');f=mk('A','—',1,false,'真实失败递增并更新 snapshot');}
 }
 if(step===4&&c.action==='readd'){f=mk('—','B',0,false,'B 自己的成功回执才激活');o={...o,note:o.note+'；旧路径已污染状态，后续不作恢复推断'};}
 if(step===4&&['wrong-role','keep'].includes(c.action)){f=mk('—','—',0,false,'当前 A 新探针达到真实失败上限后移除');if(c.action==='keep')o=mk('—','—',0,false,'当前 A 真实失败上限后移除');}
 return{c,step,old:o,fixed:f};
}
