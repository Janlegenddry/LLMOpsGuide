// Logical evidence fixture, not an actual NCCL/Mooncake/CNI implementation.
// All switches ("both ends") are assumptions supplied by the reader.
export type Inputs={scope:'same'|'cross';network:'host'|'dual';transport:'tcp'|'rdma';workload:'pp'|'pd';memory:'host'|'gpu';control:boolean;data:boolean;device:boolean;registered:boolean;gdr:boolean;peer:boolean};
export const defaults:Inputs={scope:'cross',network:'dual',transport:'rdma',workload:'pp',memory:'gpu',control:true,data:true,device:true,registered:true,gdr:true,peer:true};
export const phases=['进程与网络命名空间','控制连接与握手','设备 / 路径 / 注册','实际数据路径','证据结论'] as const;
type Gate={id:string;label:string;pass:boolean;reason:string;phase:number};
type PathNode={id:string;label:string;detail:string};
export function simulatePath(x:Inputs){
 if(!['same','cross'].includes(x.scope)||!['host','dual'].includes(x.network)||!['tcp','rdma'].includes(x.transport)||!['pp','pd'].includes(x.workload)||!['host','gpu'].includes(x.memory)||!['control','data','device','registered','gdr','peer'].every(k=>typeof x[k as keyof Inputs]==='boolean'))throw Error('invalid fixture');
 const same=x.scope==='same',rdma=x.transport==='rdma',host=x.network==='host',gpu=x.memory==='gpu',pp=x.workload==='pp',payload=pp?'PP hidden activation':'P/D KV 状态',a=pp?'Stage 0':'Prefill worker',b=pp?'Stage 1':'Decode worker';
 const n=(id:string,label:string,detail:string):PathNode=>({id,label,detail});
 const gates:Gate[]=same?(pp?[{id:'peer',label:'同机 GPU peer access 与所选后端支持 P2P',pass:x.peer,reason:'未证实同机 GPU 直连；实际后端可能走共享内存或其它路径，不能从 PP 推断',phase:2}]:[{id:'local-pd',label:'同机 P/D transfer backend',pass:false,reason:'本实验不模拟同机 P/D 后端；同机不等于必然走 GPU P2P，请检查实际 transfer engine',phase:2}]):[
  {id:'control',label:'双端管理地址 / rendezvous 可达',pass:x.control,reason:'控制地址、端口或解析未满足；不能只凭 NIC 可用宣布 Rank 已建立',phase:1},
  ...(rdma?[{id:'device',label:'双端 RDMA 设备、VF/PF 权限与后端选中',pass:x.device,reason:'RDMA 资源未给到进程、权限或设备选择未证实；hostNetwork 不能代替 device plugin',phase:2}]:[]),
  {id:'data',label:rdma?'选中 RDMA 端口 / fabric 与 QP 条件可达':'实际 TCP 数据端点可达',pass:x.data,reason:rdma?'数据端口、对端路径或 QP 条件未满足；管理 TCP 成功不代表 RDMA 可达':'TCP 数据端点不可达；控制连接成功不代表数据 socket 成功',phase:2},
  ...(rdma&&gpu?[{id:'gdr',label:'双端 GPUDirect RDMA 拓扑、驱动和后端支持',pass:x.gdr,reason:'缺少 GDR 条件，不能宣布 NIC 可直接访问 GPU；仅在后端明确支持时另选 host staging',phase:2}]:[]),
  ...(rdma?[{id:'registered',label:gpu?'GPU memory 合法注册 / MR 权限与同步':'Host memory 合法注册 / MR 权限与同步',pass:x.registered,reason:'内存注册、访问权限或完成同步未满足；RDMA 不能访问任意地址',phase:2}]:[])
 ];
 const blocked=gates.find(g=>!g.pass),possible=!blocked;
 const controlPath=same?[n('local','同节点进程协调','本实验不建模本机协调机制；不适用跨节点 TCP 握手')]:[n('proc-a',a+' 进程','控制握手'),n('mgmt-a',host?'节点 A 管理 IP':'Pod A eth0','管理 TCP'),n('management','可路由管理网络','路由/解析/端口'),n('mgmt-b',host?'节点 B 管理 IP':'Pod B eth0','管理 TCP'),n('proc-b',b+' 进程','控制握手')];
 const dataPath=same?(pp?[n('gpu-a','GPU A','stage 0 activation'),n('local-p2p','同机 GPU 互连','条件化 P2P；NVLink/PCIe 需实测'),n('gpu-b','GPU B','stage 1 activation')]:[]):rdma?[
  n('gpu-a','GPU A',payload),...(!gpu?[n('ram-a','宿主 RAM A','GPU→host staging；需合法 MR')]:[]),
  n('rdma-a',host?'RNIC A · 可见设备':'net1 / VF A · RNIC','需选中 RDMA 设备、建立 QP；DMA 访问合法 MR'),
  n('fabric','物理端口 A ↔ fabric ↔ 物理端口 B','RDMA 数据传输'),
  n('rdma-b',host?'RNIC B · 可见设备':'net1 / VF B · RNIC','需合法目标 MR；RNIC DMA'),
  ...(!gpu?[n('ram-b','宿主 RAM B','需合法 MR；host→GPU staging')]:[]),n('gpu-b','GPU B',payload)
 ]:[n('gpu-a','GPU A',payload),n('ram-a','宿主 RAM A','教学中的 host staging'),n('tcp-a',host?'节点 A socket / 内核栈':'Pod A eth0 / socket','TCP 数据面'),n('fabric','物理 NIC A ↔ 网络 ↔ 物理 NIC B','TCP 数据'),n('tcp-b',host?'节点 B socket / 内核栈':'Pod B eth0 / socket','TCP 数据面'),n('ram-b','宿主 RAM B','教学中的 host staging'),n('gpu-b','GPU B',payload)];
 const pathLabel=same?(pp?(possible?'同机 PP · 条件 P2P':'同机 PP · P2P 未证实'):'同机 P/D · 后端未建模'):rdma?gpu?'RDMA · GPU MR / GDR':'RDMA · Host MR / staging':'TCP · socket / host staging';
 return {same,rdma,host,gpu,pp,payload,a,b,gates,blocked,possible,controlPath,dataPath,pathLabel,usesExternalNic:possible&&!same,usesGdr:possible&&!same&&rdma&&gpu,usesHostStaging:possible&&!same&&(!rdma||!gpu)};
}
// Presentation only below.
const mark=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderPath(x:Inputs,phase:number){
 if(!Number.isInteger(phase)||phase<0||phase>=phases.length)throw Error('invalid phase');
 const m=simulatePath(x),controlOk=!m.same&&x.control,controlled=phase>=1&&controlOk,ready=phase>=3&&m.possible;
 const failureReached=!!m.blocked&&phase>=m.blocked.phase;
 const use=(key:string)=>ready&&m.dataPath.some(n=>n.id===key)?'data-on':controlled&&m.controlPath.some(n=>n.id===key)?'ctrl-on':'';
 const box=(id:string,label:string,note:string)=>`<div data-device="${id}" class="rp-object ${use(id)}"><b>${mark(label)}</b><small>${mark(note)}</small></div>`;
 const hostSide=(side:'a'|'b')=>{
  const node=side==='a'?'A':'B',role=side==='a'?m.a:m.b;
  return `<section class="rp-host"><header><span>物理节点 ${node}</span><b>${role}</b></header>
  <div class="rp-netns ${phase===0?'focus':''}"><small>${m.host?'Pod 进程共享节点 netns':'Pod 独立 netns'}</small>${box('proc-'+side,role+' 进程','CPU · rendezvous / 描述符')}${box('mgmt-'+side,m.host?'节点管理 IP':'eth0 · CNI primary','管理 TCP')}${m.rdma?box('rdma-'+side,m.host?'RDMA 设备可见':'net1 · Multus / SR-IOV VF',x.device?'设备/权限/后端已选（假设）':'设备/权限/后端未证实'):box('tcp-'+side,m.host?'节点 socket / 内核栈':'eth0 · TCP socket','数据 socket；不是 RDMA')}</div>
  <div class="rp-device-link">${m.rdma?(m.host?'↓ 进程可见的 RDMA 设备仍需权限':'↓ VF / PCI 映射至物理 NIC PF'):'↓ CNI / socket 路径映射至物理出口'}</div>
  <div class="rp-hardware"><small>宿主物理资源 · 不由 hostNetwork 创造</small>${box('fabric','NIC PF / 物理端口','TCP primary 口与 RDMA 口可能不同')}${box('ram-'+side,'Host RAM',m.rdma&&!m.gpu?'注册 MR · host staging':'宿主内存')}${box('gpu-'+side,'GPU memory',m.rdma&&m.gpu?'需 GDR 与 GPU MR':'计算 / 数据缓冲')}</div></section>`;
 };
 const local=`<section class="rp-local"><header><b>同一个物理节点</b><span>${m.pp?'两个 PP stage':'P/D 后端未建模'}</span></header><div class="rp-local-grid">${box('gpu-a','GPU A',m.a)}${m.pp?box('local-p2p','GPU P2P 候选','需 peer access + backend'):box('local-unknown','未建模的本地后端','不能推断 P2P 或 NIC 路径')}${box('gpu-b','GPU B',m.b)}</div><p>没有跨节点传输；仅在本例 P2P 条件满足时选择局部 GPU 互连。若后端未证实，不能排除同节点共享内存或网络路径。</p></section>`;
 const path=(nodes:PathNode[],state:string,kind:string)=>'<div class="rp-flow '+kind+' '+state+'">'+nodes.map((n,i)=>`<div class="rp-hop" data-hop="${n.id}"><b>${mark(n.label)}</b><small>${mark(n.detail)}</small></div>${i<nodes.length-1?'<span class="rp-arrow" aria-hidden="true">→</span>':''}`).join('')+'</div>';
 const gateState=(g:Gate,i:number)=>phase<g.phase?'待核对':m.gates.slice(0,i).some(v=>!v.pass)?'未执行':g.pass?'条件满足':'阻断';
 const narrative=phase===0?m.same?'同节点没有跨节点传输；本机协调未建模，先单独确认后端路径。':m.host?'hostNetwork=true：Pod 共享节点 netns，管理地址较直接；仍须设备、权限、数据端口和内存条件。':(m.rdma?'hostNetwork=false：管理 eth0 与 RDMA net1 在 Pod netns 内；VF 仍属于物理 NIC，数据可独立于 primary CNI。':'hostNetwork=false：独立 Pod netns；本例 TCP socket 使用 primary 接口，VF 并非 TCP 必要条件。'):phase===1?m.same?'本机协调未建模；不适用跨节点 TCP 握手。':controlOk?'控制路径按条件成立；不能据此宣称数据路径就绪。':m.blocked!.reason:phase===2?(failureReached?m.blocked!.reason:'此教学实例的对应前提均已给定；不是实际运行时路径证明。'):phase===3?(ready?'高亮的是满足给定条件的候选数据路径；不代表已抓取真实流量。':m.blocked!.reason):m.possible?'条件推导可行：还需核对日志、接口/设备映射、完成事件与用户有效生成。':'未能证明路径：'+m.blocked!.reason;
 return `<div class="rp-answer ${failureReached?'blocked':'conditional'}"><b data-verdict="${m.possible?'conditional':'blocked'}">${failureReached?'阻断 · '+m.blocked!.label:phase===4?'条件推导可行':'第 '+(phase+1)+' 阶段 · '+phases[phase]}</b><p>${mark(narrative)}</p><div class="rp-badges"><span>${m.payload}</span><span>${m.pathLabel}</span><span>${m.same?(m.possible?'本例局部 P2P · 不跨节点':'NIC 路径：未证明'):m.host?'共享节点 netns':'独立 Pod netns'}</span></div></div>
 <div class="rp-diagram" aria-label="物理节点及命名空间对照">${m.same?local:`<div class="rp-host-pair">${hostSide('a')}<aside class="rp-fabric ${ready?'data-on':''}"><b>↔</b><span>物理网络 / fabric</span><small>${m.rdma?'RDMA 端口':'TCP 数据口'}</small></aside>${hostSide('b')}</div>`}</div>
 <section class="rp-lane"><header><b>控制面 · ${m.same?'本机协调':'管理 TCP / rendezvous'}</b><span>${m.same?'本机协调未建模':phase<1?'待握手':controlOk?'条件满足':'阻断'}</span></header>${path(m.controlPath,controlled?'ctrl-on':phase>=1&&!m.same&&!controlOk?'blocked':'waiting','control')}</section>
 <section class="rp-lane"><header><b>数据面 · ${m.payload}</b><span>${ready?'条件路径':failureReached?'未建立':'待核对'}</span></header>${m.dataPath.length?path(m.dataPath,ready?'data-on':'waiting','data'):'<p>此后端未建模，不推断数据路径。</p>'}<p>${m.same?(m.pp?'本例局部 P2P 仅在条件满足时成立；否则不推断其它后端。':'本机 P/D 后端未建模，不推断其传输方式。'):m.rdma?(m.gpu?'CPU 仍负责 QP/MR、提交与同步；NIC 可直接访问 GPU memory 的结论只在 GDR 条件满足时成立。':'数据经 Host MR；RNIC DMA 不等于 GPU Direct，GPU/Host staging 是本实验明确假设。'):'CPU socket / 内核栈为本实验传统 TCP 路径，真实后端可能优化复制或使用其它机制。'}</p></section>
 <section class="rp-lane"><header><b>证据条件账本 · 两端均须满足</b><span>未核对不可当作通过</span></header><div class="rp-gates">${m.gates.map((g,i)=>`<div data-gate="${g.id}" data-gate-state="${gateState(g,i)}"><b>${mark(g.label)}</b><span>${gateState(g,i)}</span>${gateState(g,i)==='阻断'?'<small>'+mark(g.reason)+'</small>':''}</div>`).join('')}</div></section>
 <div class="rp-result"><span>跨节点物理 NIC <b>${phase<4?'待确认':m.possible?(m.usesExternalNic?'条件使用':'本地路径'):'未证明'}</b></span><span>Host staging <b>${phase<4?'待确认':m.possible?(m.usesHostStaging?'本例有':'本例不要求'):'未证明'}</b></span><span>GPU Direct RDMA <b>${phase<4?'待确认':m.possible?(m.usesGdr?'条件可行':'本路径不使用'):'未证明'}</b></span></div>`;
}
