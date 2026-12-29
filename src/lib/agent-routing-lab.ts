// Deterministic teaching scheduler. Tick and token budgets are synthetic;
// neither policy implements the actual vLLM-Router scheduler or GPU timing.
export const routingConstants={input:100,pRate:10,p1Hit:50,p1Work:4,transfer:2,first:1,tail:5,bgD:[12,8]} as const;
export type RoutingConfig={workload:'single'|'burst'|'spaced';p0Hit:number;p0Work:number;valid:boolean;dSlots:1|2};
export const defaultRouting:RoutingConfig={workload:'burst',p0Hit:96,p0Work:100,valid:true,dSlots:2};
export type Policy='prefix'|'aware';
type PJob={id:string,start:number,end:number,tokens:number};
type DJob={id:string,worker:number,slot:number,from:number,decode:number,end:number};
export type RequestRun={id:string,arrive:number,admit:number,p:number,d:number,slot:number,hit:number,advertised:number,work:number[],miss:number[],pStart:number,pEnd:number,transferEnd:number,dStart:number,first:number,end:number};
export type PolicyRun={policy:Policy,requests:RequestRun[],pJobs:PJob[][],dJobs:DJob[]};
const c=routingConstants;
const workAt=(jobs:PJob[],t:number)=>jobs.reduce((n,j)=>n+(t>=j.end?0:Math.max(0,j.tokens-Math.max(0,t-j.start)*c.pRate)),0);
const arrivals=(mode:RoutingConfig['workload'])=>mode==='single'?[0]:mode==='burst'?[0,2,4]:[0,14,28];
export function runRouting(config:RoutingConfig,policy:Policy):PolicyRun {
  if(![0,50,96].includes(config.p0Hit)||![0,10,80,100].includes(config.p0Work)||![1,2].includes(config.dSlots)||!['single','burst','spaced'].includes(config.workload))throw Error('Unsupported teaching input');
  const actual=[config.valid?config.p0Hit:0,c.p1Hit], advertised=[config.p0Hit,c.p1Hit];
  const pJobs:PJob[][]=[config.p0Work,c.p1Work].map((tokens,p)=>tokens?[{id:'背景',start:0,end:Math.ceil(tokens/c.pRate),tokens}]:[]);
  const dJobs:DJob[]=c.bgD.map((end,worker)=>({id:'背景',worker,slot:0,from:0,decode:0,end}));
  const dReady=Array.from(c.bgD, t=>Array.from({length:config.dSlots},(_,i)=>i===0?t:0));
  const requests:RequestRun[]=[];
  let previousAdmit=0;
  const available=(all:boolean)=>dReady.flatMap((slots,worker)=>all||worker===0?slots.map((end,slot)=>({worker,slot,end})):[]);
  const choice=(t:number,all:boolean)=>available(all).sort((a,b)=>Math.max(a.end,t)-Math.max(b.end,t)||a.worker-b.worker||a.slot-b.slot)[0];
  for(const [i,arrive] of arrivals(config.workload).entries()){
    const id=String.fromCharCode(65+i);
    let admit=arrive,d=0,slot=0;
    if(policy==='aware'){
      const ready=choice(Math.max(arrive,previousAdmit),true);
      admit=Math.max(arrive,previousAdmit,ready.end);d=ready.worker;slot=ready.slot;previousAdmit=admit;
    }
    const work=pJobs.map(jobs=>workAt(jobs,admit));
    const miss=actual.map(hit=>c.input-hit);
    const p=policy==='prefix'?(advertised[0]>=advertised[1]?0:1):((work[0]+miss[0])<=(work[1]+miss[1])?0:1);
    const pStart=Math.max(admit,pJobs[p].at(-1)?.end||0);
    const pEnd=pStart+Math.ceil(miss[p]/c.pRate);
    pJobs[p].push({id,start:pStart,end:pEnd,tokens:miss[p]});
    const transferEnd=pEnd+c.transfer;
    const r:RequestRun={id,arrive,admit,p,d,slot,hit:actual[p],advertised:advertised[p],work,miss,pStart,pEnd,transferEnd,dStart:transferEnd,first:transferEnd+c.first,end:transferEnd+c.first+c.tail};
    if(policy==='aware'){
      dReady[d][slot]=r.end;dJobs.push({id,worker:d,slot,from:admit,decode:r.dStart,end:r.end});
    }
    requests.push(r);
  }
  if(policy==='prefix'){
    // P dispatch is independent of D; completed transfers queue at a fixed D0.
    for(const r of [...requests].sort((a,b)=>a.transferEnd-b.transferEnd||a.id.localeCompare(b.id))){
      const ready=choice(r.transferEnd,false);r.d=ready.worker;r.slot=ready.slot;r.dStart=Math.max(r.transferEnd,ready.end);r.first=r.dStart+c.first;r.end=r.first+c.tail;
      dReady[r.d][r.slot]=r.end;dJobs.push({id:r.id,worker:r.d,slot:r.slot,from:r.dStart,decode:r.dStart,end:r.end});
    }
  }
  return {policy,requests,pJobs,dJobs};
}
export const routingBreakdown=(r:RequestRun)=>[r.admit-r.arrive,r.pStart-r.admit,r.pEnd-r.pStart,r.transferEnd-r.pEnd,r.dStart-r.transferEnd,r.first-r.dStart];
export const routingStage=(r:RequestRun,t:number)=>t<r.arrive?'not-arrived':t<r.admit?'gateway':t<r.pStart?'p-queue':t<r.pEnd?'prefill':t<r.transferEnd?'transfer':t<r.dStart?'d-queue':t<r.first?'decode':t<r.end?'first-token':'released';
export function routingFrame(run:PolicyRun,config:RoutingConfig,t:number){
  const stages=run.requests.map(r=>({r,stage:routingStage(r,t)}));
  return {
    stages,
    gateway:stages.filter(x=>x.stage==='gateway').map(x=>x.r.id),
    transfer:stages.filter(x=>x.stage==='transfer').map(x=>({id:x.r.id,step:t-x.r.pEnd+1})),
    dqueue:stages.filter(x=>x.stage==='d-queue').map(x=>x.r.id),
    done:stages.filter(x=>x.stage==='released').map(x=>x.r.id),
    p:run.pJobs.map((jobs,index)=>({work:workAt(jobs,t),active:jobs.find(j=>j.start<=t&&t<j.end)?.id||'',waiting:stages.filter(x=>x.r.p===index&&x.stage==='p-queue').map(x=>x.r.id)})),
    d:Array.from({length:2},(_,worker)=>Array.from({length:config.dSlots},(_,slot)=>{
      const job=run.dJobs.find(j=>j.worker===worker&&j.slot===slot&&j.from<=t&&t<j.end);
      return !job?{id:'',state:'free'}:job.id==='背景'?{id:'背景',state:'background'}:t<job.decode?{id:job.id,state:'reserved'}:{id:job.id,state:t<job.decode+c.first?'decoding':'output'};
    }))
  };
}
export function compareRouting(config:RoutingConfig){const prefix=runRouting(config,'prefix'),aware=runRouting(config,'aware');return {prefix,aware,maxTick:Math.max(...prefix.requests.map(r=>r.end),...aware.requests.map(r=>r.end),...c.bgD)};}
