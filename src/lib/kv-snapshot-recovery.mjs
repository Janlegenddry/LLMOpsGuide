// Original set-based model; no actual Rust/ZMQ or timings. Simulate one rank.
export const snapshotCases=[
 {id:'full',label:'Replay 覆盖全部缺批',replay:'full',snapshot:'unused',later:true},
 {id:'partial',label:'Replay 部分恢复，snapshot OK',replay:'partial',snapshot:'ok',later:true},
 {id:'none',label:'无 Replay，snapshot OK',replay:'none',snapshot:'ok',later:true},
 {id:'failed',label:'无 Replay，snapshot FAILED',replay:'none',snapshot:'failed',later:true},
 {id:'tail',label:'末尾丢失，没有后续 seq',replay:'none',snapshot:'unused',later:false}
];
const sorted=s=>[...s].sort();
export function coveredBySnapshot({publisher,cursor},{publisher:origin,seq}){return publisher===origin&&seq<=cursor}
export function snapshotFrame(id,step){
 const c=snapshotCases.find(c=>c.id===id);if(!c||!Number.isInteger(step)||step<0||step>4)throw Error('invalid teaching state');
 const engine=new Set(['X','Z']),router=new Set(engine);let cursor=7,seen=7,gap=false,snapshot='未请求',snapshotCursor=null;
 // Lost batch 8 removes X; batch 9 stores Y. At step2 batch10 stores W and exposes gap.
 if(step>=1){engine.delete('X');engine.add('Y');}
 if(step>=2&&c.later){engine.add('W');router.add('W');seen=10;gap=true;
  if(c.replay==='full'){router.delete('X');router.add('Y');gap=false;cursor=10;}
  else if(c.replay==='partial'){router.add('Y');cursor=10;}
  else cursor=10;
 }
 if(step>=3&&gap){snapshot=c.snapshot==='ok'?'OK · 替换rank':'FAILED · 保留旧树';if(c.snapshot==='ok'){router.clear();for(const x of engine)router.add(x);gap=false;cursor=10;snapshotCursor=10;}}
 if(step>=4&&c.later){engine.add('V');router.add('V');seen=11;cursor=11;}
 const falseHit=sorted([...router].filter(x=>!engine.has(x))),miss=sorted([...engine].filter(x=>!router.has(x)));
 return{c,step,engine:sorted(engine),router:sorted(router),falseHit,miss,seen,cursor,snapshotCursor,gap,snapshot,match:falseHit.length===0&&miss.length===0,equalCount:engine.size===router.size};
}
