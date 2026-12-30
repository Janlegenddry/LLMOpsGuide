export const decisionMetrics=[
 {id:'micro',scope:'构造混合负载 · 仅短请求',label:'p99 TTFT',before:155,after:85,unit:'ms',bad:false},
 {id:'replay-ttft',scope:'真实形态回放 · 全部请求',label:'p99 TTFT',before:371,after:443,unit:'ms',bad:true},
 {id:'replay-tpot',scope:'真实形态回放 · 全部请求',label:'p99 TPOT',before:9.22,after:11.23,unit:'ms',bad:true},
 {id:'replay-tps',scope:'真实形态回放 · 全部请求',label:'输出吞吐',before:5842,after:5634,unit:'tok/s',bad:true}
];
export function replayToy(policy,serviceTime){
 if(!['fixed','closed'].includes(policy)||![1,2].includes(serviceTime))throw new Error('invalid input');
 let finish=0;return Array.from({length:3},(_,i)=>{const due=policy==='fixed'?i:finish;const start=Math.max(due,finish);finish=start+serviceTime;return {id:i+1,due,start,finish,latency:finish-due,wait:start-due}});
}
export function pct(before,after){return (after-before)/before*100}
