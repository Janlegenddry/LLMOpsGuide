export const populationCases=[
 {id:'tagged',title:'有标签流量被稀释',replicas:[{name:'新版本 A',total:1000,evaluated:100,violations:10}],note:'900 条未评估请求不能当作达标。'},
 {id:'mixed',title:'滚动升级：旧副本缺分母',replicas:[{name:'新版本 A',total:100,evaluated:100,violations:10},{name:'旧版本 B',total:400,evaluated:null,violations:30}],note:'旧版本 30 次违规不可进入新版本 100 次评估的分母。只覆盖新副本。'},
 {id:'weighted',title:'副本流量不均衡',replicas:[{name:'新版本 A',total:60,evaluated:60,violations:60},{name:'新版本 B',total:540,evaluated:540,violations:0}],note:'按评估数加权，60/600=10%，不是两副本比率(100%+0%)/2。'},
 {id:'zero',title:'真零：有评估且无违规',replicas:[{name:'新版本 A',total:100,evaluated:100,violations:0}],note:'两条counter均存在，评估正增长，分子为0。'},
 {id:'idle',title:'无评估流量',replicas:[{name:'新版本 A',total:100,evaluated:0,violations:0}],note:'分母为0，规则不返回比率；不能证明健康。'},
 {id:'missing',title:'缺失评估指标',replicas:[{name:'旧版本 A',total:100,evaluated:null,violations:15}],note:'旧镜像或采集不完整；无比率信号。'},
 {id:'missing-numerator',title:'配对异常：分子缺失',replicas:[{name:'新版本 A',total:100,evaluated:100,violations:10},{name:'新版本 B',total:100,evaluated:100,violations:null}],note:'反例：规则只匹配分子侧，B的分母仍进入sum，结果5%不可信。正常producer应创建配对零值series，需排查采集完整性。'}
];
export function population(rows){
 const sum=(f)=>rows.reduce((n,r)=>n+(f(r)??0),0),routed=sum(r=>r.total),denom=sum(r=>r.evaluated),allViolations=sum(r=>r.violations),paired=rows.filter(r=>r.evaluated!==null&&r.violations!==null),pairedViolations=paired.reduce((n,r)=>n+r.violations,0);
 return {routed,denom,allViolations,pairedViolations,ratio:denom>0&&paired.length?pairedViolations/denom:null,naive:routed&&rows.some(r=>r.violations!==null)?allViolations/routed:null,unmatched:rows.filter(r=>(r.evaluated===null)!==(r.violations===null)).length,coverage:rows.filter(r=>r.evaluated!==null&&r.violations!==null).length+'/'+rows.length}
}
export const alertCases=[
 {id:'fast',title:'持续快速烧预算',m5:.20,m30:.20,h1:.20,h6:.20,minutes:20},
 {id:'slow',title:'慢性超标',m5:.08,m30:.08,h1:.08,h6:.08,minutes:20},
 {id:'short',title:'只短窗尖峰',m5:.20,m30:.02,h1:.02,h6:.02,minutes:3},
 {id:'recover',title:'短窗已恢复',m5:.01,m30:.01,h1:.20,h6:.20,minutes:20},
 {id:'threshold',title:'刚好等于快速阈值',m5:14.4*.01,m30:0,h1:14.4*.01,h6:0,minutes:20},
 {id:'pending',title:'快速超标持续1分钟',m5:.20,m30:.01,h1:.20,h6:.01,minutes:1},
 {id:'missing',title:'短窗口数据缺失',m5:null,m30:.20,h1:.20,h6:.20,minutes:20},
 {id:'low',title:'低样本量也可触发',m5:1,m30:1,h1:1,h6:1,minutes:20}
];
export function alerts(c){
 const gt=(x,t)=>x!==null&&x>t;
 const f=gt(c.h1,14.4*.01)&&gt(c.m5,14.4*.01),s=gt(c.h6,6*.01)&&gt(c.m30,6*.01),h=gt(c.m5,.05);
 const state=(condition,d)=>condition?(c.minutes>=d?'firing':'pending'):'inactive';
 return {fast:state(f,2),slow:state(s,15),high:state(h,10)}
}
