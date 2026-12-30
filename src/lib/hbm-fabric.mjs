// Original teaching arithmetic, not an H20/Ascend board design or compatibility claim.
export const stages=[
 {label:'提交访存',title:'片上计算提出访问',detail:'Kernel 的 tile 未命中片上 buffer，需要逻辑 die 发出地址与读请求；实际数据未抵达。'},
 {label:'控制器映射',title:'控制器将请求映射到兼容端口',detail:'控制器和 PHY 必须预先设计足够的通道、时序、地址映射与信号接口。新增栈不自动形成新端口。'},
 {label:'物理回传',title:'数据经封装内通路回到逻辑 die',detail:'DRAM 层的 TSV 与底层接口连到 interposer/RDL，数据通过设计匹配的宽总线回传。'},
 {label:'片上复用',title:'Buffer / SRAM 喂给计算单元',detail:'访存完成并满足同步后，片上 tile 可以被多个操作重用。到达 HBM 带宽上限并不证明计算单元已满载。'}
];
export function model({stacks=4,ports=4,eff=80,stage=2}={}){
 if(![2,4,6].includes(stacks)||![2,4,6].includes(ports)||![50,80,100].includes(eff)||!Number.isInteger(stage)||stage<0||stage>3)throw Error('invalid teaching case');
 const compatible=stacks<=ports,single=1024*9.2/8/1000;
 return {stacks,ports,eff,stage,compatible,single,capacity:compatible?stacks*24:null,theoretical:compatible?stacks*single:null,illustrativeEffective:compatible?stacks*single*eff/100:null,unmapped:Math.max(0,stacks-ports),showLinks:compatible,phase:compatible?stages[stage]:{label:'不成立',title:'栈数超过设计端口，不能完成这套配置',detail:'需要重新设计控制器、PHY、封装和电气校验。示意不宣称部分栈仍可正常工作，不能把新增栈容量或带宽计入可用系统。'}};
}
