/** Synthetic pages and author-attributed aggregates; no filesystem or service operations. */
export const tieredScenes=[
{id:'read',title:'① 三层连续前缀：目录与实际读回',phases:['请求前缀与身份','host / 外部目录','两rank必要分片','首缺块与查询错误','实际GET与host pin','仅已验证连续前缀']},
{id:'publish',title:'② 单文件发布与跨rank事务边界',phases:['逻辑页与两个rank','临时对象未发布','close成功/失败','单文件rename可见','全rank存在与身份','可见不等于持久或已读']},
{id:'queue',title:'③ Cache收益、活跃槽和独立实验分母',phases:['双replica 16 DP','c64未满槽对照','c128 活跃槽饱和','排队与Prefill时间','互斥tier分母','作者独立观测']}
] as const;
export const readCases=[
{id:'all',label:'全分片存在且实际读回一致',dir:[[1,1],[1,1],[1,1]],bytes:[[1,1],[1,1],[1,1]],identity:true,error:false},
{id:'missing',label:'中间块缺rank1，后续块存在',dir:[[1,1],[1,0],[1,1]],bytes:[[1,1],[1,0],[1,1]],identity:true,error:false},
{id:'first',label:'首块缺失，不能跳到后续完整块',dir:[[0,0],[1,1],[1,1]],bytes:[[0,0],[1,1],[1,1]],identity:true,error:false},
{id:'stale',label:'目录命中，但实际GET未读回rank1',dir:[[1,1],[1,1],[1,1]],bytes:[[1,1],[1,0],[1,1]],identity:true,error:false},
{id:'identity',label:'分片都在，但版本身份不一致',dir:[[1,1],[1,1],[1,1]],bytes:[[1,1],[1,1],[1,1]],identity:false,error:false},
{id:'error',label:'先pin一块，随后查询非NotFound错误',dir:[[1,1],[0,0],[1,1]],bytes:[[1,1],[0,0],[1,1]],identity:true,error:true}
] as const;
type ReadCase=typeof readCases[number];
export function prefix(rows:readonly (readonly number[])[]){let n=0;for(const row of rows){if(!row.every(Boolean))break;n++}return n}
export function read(c:ReadCase){const dir=prefix(c.dir),actual=prefix(c.bytes),valid=!c.identity||c.error?0:Math.min(dir,actual);return{dir,actual,valid,released:c.error,subset:c.dir.filter(r=>r.every(Boolean)).length}}
export const publishCases=[
{id:'single',label:'rank0已rename，rank1仍未发布',r1:false,close:true,identity:true},
{id:'both',label:'两rank可见，仍须身份和实际GET',r1:true,close:true,identity:true},
{id:'bad-close',label:'rank0 close失败，临时对象清除',r1:true,close:false,identity:true},
{id:'mismatch',label:'两rank可见但身份不一致',r1:true,close:true,identity:false}
] as const;
type PubCase=typeof publishCases[number];
export function published(c:PubCase){const visible=[c.close,c.r1];return{visible,all:visible.every(Boolean),identity:visible.every(Boolean)&&c.identity,readVerified:false,durable:false}}
export const queueCases=[{id:'c64',label:'c64：作者三层和仅路由对照'},{id:'c128',label:'c128：活跃槽已饱和，TTFT收益收窄'}] as const;
export function queue(id:string){const high=id==='c128',active=high?128:64;return{active,slots:128,old:1000,next:905,hbm:[81.8-7.3,86.7-21.1]}}
const cell=(title:string,txt:string,tone='pending')=>`<div class="tk-cell ${tone}"><small>${title}</small><b>${txt}</b></div>`;
const result=(title:string,txt:string,tone='blue')=>`<div class="tk-result ${tone}"><b>${title}</b><p>${txt}</p></div>`;
const pill=(txt:string,tone='pending')=>`<span class="tk-badge ${tone}">${txt}</span>`;
function renderRead(c:ReadCase,p:number){
 const a=read(c),objects=(rows:readonly (readonly number[])[],known:boolean)=>rows.map((row,i)=>`<div class="tk-page"><b>B${i}</b><div class="tk-pods">${row.map((v,j)=>pill('r'+j+' '+(known?v?'✓':'缺':'?'),known?v?'teal':'red':'pending')).join('')}</div></div>`).join('');
 return `<div data-case="${c.id}" data-directory="${a.dir}" data-actual="${a.actual}" data-valid="${a.valid}" data-released="${a.released}">
 <h4>01 · 请求 Q1 · 教学身份 vA / B0→B1→B2 · 每块需 r0 与 r1</h4>
 <div class="tk-tiers"><div class="tk-pool"><header><b>HBM</b>${pill('活跃paged KV槽','blue')}</header><div class="tk-pods">${pill('Q旧 / slot','blue')}${pill('Q1 / 待召回','pending')}</div></div><div class="tk-pool"><header><b>Host pinned pool</b>${pill('共享DMA / IO池','teal')}</header><div class="tk-pods">${c.dir[0].map((v,j)=>pill('B0.r'+j+' '+(p>=1?v?'✓':'缺':'?'),p>=1?v?'teal':'red':'pending')).join('')}${pill('后缀缓冲','pending')}</div></div><div class="tk-pool"><header><b>外部存储</b>${pill('每rank shard文件','amber')}</header><div class="tk-pods">${c.dir.slice(1).flatMap((row,i)=>row.map((v,j)=>pill('B'+(i+1)+'.r'+j+' '+(p>=1?v?'✓':'缺':'?'),p>=1?v?'teal':'red':'pending'))).join('')}</div></div></div>
 <p>层示意：先host连续命中，再查尚未命中的外部后缀；host池同时承接DMA/I/O，不增加一份独立同容量buffer。不是实际TPU配置或传输时序。</p>
 <h4>02 · 目录 / TTL结果 与实际read对象（各自独立）</h4><div class="tk-two"><div class="tk-pool"><header><b>目录声称</b>${pill(p>=2?'prefix '+a.dir:'待查','blue')}</header><div class="tk-pagegrid">${objects(c.dir,p>=2)}</div></div><div class="tk-pool"><header><b>实际读收据</b>${pill(p>=4?'连续 '+a.actual:'待读','amber')}</header><div class="tk-pagegrid">${objects(c.bytes,p>=4)}</div></div></div>
 ${result(p>=3?'kPrefix = '+a.dir+'；任意完整块数 '+a.subset:'先查必要rank覆盖','kPrefix首缺即停，subset才可合并任意未解hash，二者不可混。目录fresh TTL命中不证明实际GET或数据身份。',p>=3?'blue':'pending')}
 <h4>03 · 数据完成和pin收据</h4><div class="tk-two">${cell('版本身份（教学独立比较）',p>=4?c.identity?'vA / vA':'vA / vB 不符':'待核对',p>=4?c.identity?'green':'red':'pending')}${cell('pin处理',p>=4?c.error?'释放此前已pin结果':'仅按实际完成证据使用':'尚未结算',p>=4&&c.error?'red':'pending')}</div>
 ${result(p>=5?c.error?'非NotFound错误：明确失败':!c.identity?'身份不一致：拒绝全部复用':'已验证连续 prefix = '+a.valid:'等待完成门',c.error?'固定 KVCacheStore Lookup 非NotFound错误可返回并释放先前pin；并非一律静默重算。':'实际GET缺失/短读不算完整；是否重算或失败要独立策略和收据，不从目录或文件存在推断。',p>=5?c.error||!c.identity||a.valid!==3?'red':'green':'pending')}
 </div>`;
}
function renderPublish(c:PubCase,p:number){const a=published(c);
 return `<div data-case="${c.id}" data-all="${a.all}" data-identity="${a.identity}" data-durable="${a.durable}"><h4>01 · 逻辑B1的两个独立文件对象（无真实路径）</h4><div class="tk-two">${a.visible.map((v,i)=>`<div class="tk-pool"><header><b>B1.r${i} · v${i===1&&!c.identity?'B':'A'}</b>${pill(p>=3?v?'单文件可见':'未发布':'未发布',p>=3&&v?'green':'pending')}</header><div class="tk-pods">${pill('temp object',p>=1&&p<3?'amber':'pending')}${pill(p>=2&&i===0&&!c.close?'close失败':'close收据',p>=2&&i===0&&!c.close?'red':'pending')}${pill(p>=3&&v?'final object':'无final',p>=3&&v?'green':'pending')}</div><p>${p>=3&&i===0&&!c.close?'失败清理临时对象，不publish。':p>=3&&v?'仅此文件原子可见；不证明跨rank事务。':'尚未获得这个rank发布收据。'}</p></div>`).join('')}</div>
 <div class="tk-flow"><div class="amber"><b>临时对象</b><small>未可见final</small></div><span>→</span><div class="${p>=2&&!c.close?'red':'blue'}"><b>close收据</b><small>${p>=2?c.close?'成功':'失败':'待检查'}</small></div><span>→</span><div class="${p>=3&&c.close?'green':'pending'}"><b>rename</b><small>${p>=3&&c.close?'r0单文件可见':'无r0发布'}</small></div></div>
 <h4>02 · 三种不同合同</h4><div class="tk-two">${cell('all-rank文件存在',p>=4?a.all?'2/2':'不足2':'待核对',p>=4&&a.all?'green':'red')}${cell('身份一致',p>=4?a.identity?'教学匹配':'不满足':'待核对',p>=4&&a.identity?'green':'red')}${cell('实际GET完成','未验证','amber')}${cell('断电后持久化','未验证','amber')}</div>
 ${result(p>=5?a.identity?'仅存在与身份门通过':'不得视为完整页':'单文件成功≠整页成功','固定PosixKVBackend静态路径 temp/close/rename只保证单文件可见；未见fsync/fdatasync。不是跨rank原子事务、持久化、内容完整或实际读完成。无任何真实文件操作。','amber')}</div>`;
}
function renderQueue(id:string,p:number){const q=queue(id),hi=id==='c128';return `<div data-case="${id}" data-active="${q.active}" data-slots="${q.slots}"><h4>01 · 双replica各8 DP，每DP 8活跃slot（容量上界，不是真实逐rank调度）</h4><div class="tk-two">${[0,1].map(rep=>`<div class="tk-pool"><header><b>replica ${rep}</b>${pill(p>=1?hi?'64 / 64 示意':'32 / 64 示意':'待填充',hi?'amber':'blue')}</header><div class="tk-dps">${Array.from({length:8},(_,i)=>`<div><b>DP${rep*8+i}</b><div class="tk-slots">${Array.from({length:8},(_,j)=>`<span class="${p>=1&&j<(hi?8:4)?'teal':'pending'}" title="slot ${j+1}"></span>`).join('')}</div></div>`).join('')}</div></div>`).join('')}</div>
 ${result('16 × 8 = 128 活跃slot上界',hi?'满槽示意，即使缓存命中增加，也不会创建新活跃slot；实际排队由作者实验观察。':'均匀填充仅教学：不代表c64每worker真实活跃分配。','blue')}
 <h4>02 · 等待占主导的教学分解（非作者实测）</h4><div class="tk-time">${[100,5].map((v,i)=>`<div><b>${i?'缓存后':'缓存前'} · ${900+v}ms</b><div class="tk-timeline"><span class="amber" style="width:${p>=3?90:0}%"></span><span class="teal" style="width:${p>=3?v/10:0}%"></span></div><small>排队900ms + Prefill ${v}ms</small></div>`).join('')}</div>
 ${result('1000→905ms，合成改善9.5%','相同排队假设下即使Prefill大幅下降，整体TTFT仍受等待限制；不将该数字套入真实TPU或用户环境。','amber')}
 <h4>03 · 作者c128同分母互斥层（条件性算术）</h4><div class="tk-time">${[[74.5,7.3,18.2],[65.6,21.1,13.3]].map((r,i)=>`<div><b>${i?'路由+Lustre':'仅路由'}</b><div class="tk-timeline">${r.map((x,j)=>`<span class="${['blue','teal','pending'][j]}" style="width:${p>=4?x:0}%"></span>`).join('')}</div><small>HBM ${r[0]}% · beyond-HBM ${r[1]}% · miss ${r[2]}%</small></div>`).join('')}</div><p>若互斥层与总prompt分母相同，则总81.8→86.7%；beyond-HBM7.3→21.1%，HBM74.5→65.6%。不能把13.8pp直接加到总命中。不是层间因果估计。</p>
 <h4>04 · 作者测量分别列示</h4><div class="tk-two">${cell('双replica c64 · P50 TTFT','较RR −91.4%；较仅路由1.9×快','teal')}${cell('双replica c128 · input吞吐','三层1.66×RR；仅路由1.49×RR','blue')}${cell('双replica c128 · P50 TTFT','较RR改善29–33%区间','amber')}${cell('独立单replica c32 / 60min','1520/1520，86.4% prefix hit','pending')}</div>
 <p>Google TPU v7、256k AgentX作者受控实验，不是H20/910或生产SLO。单replica #3229与双组不混；12/28 TPU Sync源码静态快照不等于文章12/22实验制品。</p></div>`;}
export function renderTiered(scene:string,id:string,p:number){return scene==='publish'?renderPublish(publishCases.find(c=>c.id===id)??publishCases[0],p):scene==='queue'?renderQueue(id,p):renderRead(readCases.find(c=>c.id===id)??readCases[0],p)}
