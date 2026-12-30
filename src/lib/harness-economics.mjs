// Independent teaching formulas inspired by paper's metric definitions. No model benchmark is run.
export const studies={
 tool:{label:'Tool Search · M4 · 162工具',lower:-.5,upper:10.5,delta:4.5,margin:5,baseline:100,candidate:56.2,unit:'作者估算加权成本指数',complete:true},
 ptc:{label:'PTC · GDPval · M4',lower:-4.6,upper:.7,delta:-1.7,margin:null,baseline:14.92,candidate:8.36,unit:'百万 raw tokens / 完成run',complete:false},
 borderline:{label:'教学：置信区间跨预设边界',lower:-5.1,upper:3,delta:-1,margin:5,baseline:100,candidate:65,unit:'假设成本指数',complete:true},
 inferior:{label:'教学：质量明确退化',lower:-8,upper:-5.5,delta:-6.2,margin:5,baseline:100,candidate:60,unit:'假设成本指数',complete:true},
 superior:{label:'教学：质量提升且成本持平',lower:.1,upper:4,delta:2,margin:5,baseline:100,candidate:100,unit:'假设成本指数',complete:true}
};
export function gateDecision(s){
 if(!s.complete)return{result:'incomplete',reason:'成本覆盖不完整或成功样本分母影响比较；不得判正式优化'};
 if(s.margin===null)return{result:'no-margin',reason:'未预先冻结 non-inferiority margin，不能事后宣称正式通过'};
 if(s.upper<=-s.margin)return{result:'inferior',reason:'置信上界都在劣效边界以下，拒绝'};
 if(s.lower<=-s.margin)return{result:'inconclusive',reason:'置信区间跨过或接触预设下界，证据不足'};
 if(s.lower>0&&s.candidate<=s.baseline)return{result:'valid',reason:'质量优越且成本未增加'};
 if(s.lower>-s.margin&&s.candidate<s.baseline)return{result:'valid',reason:'预设非劣效门通过且成本下降'};
 return{result:'tradeoff',reason:'质量与资源未同时满足优化条件'}
}
export const taskFixtures={base:[{accepted:true,cost:20},{accepted:true,cost:20},{accepted:true,cost:40},{accepted:false,cost:20}],cheap:[{accepted:true,cost:10},{accepted:true,cost:10},{accepted:false,cost:30},{accepted:false,cost:30}],good:[{accepted:true,cost:15},{accepted:true,cost:15},{accepted:true,cost:25},{accepted:false,cost:15}],missing:[{accepted:true,cost:10},{accepted:true,cost:10},{accepted:true,cost:null},{accepted:false,cost:20}]};
export function taskLedger(tasks){const accepted=tasks.filter(t=>t.accepted).length,known=tasks.every(t=>typeof t.cost==='number'&&Number.isFinite(t.cost)&&t.cost>=0);const observed=tasks.reduce((a,b)=>a+(b.cost??0),0);return{accepted,scheduled:tasks.length,known,observed,perTask:known?observed/tasks.length:null,perAccepted:known&&accepted?observed/accepted:null,acceptedFraction:accepted/tasks.length}}
export function leverage({build=60,upkeep=20,saving=10,holding=0,uses=8}={}){if([build,upkeep,saving,holding,uses].some(x=>!Number.isFinite(x)||x<0))throw Error('invalid');const fixed=build+upkeep,netReuse=saving-holding,total=netReuse*uses-fixed;return{fixed,netReuse,total,breakEven:netReuse>0?Math.ceil(fixed/netReuse):null,amortized:uses?fixed/uses+holding:null}}
