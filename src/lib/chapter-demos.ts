import type {WhitepaperDiagram} from '../whitepapers';
type Demo={diagram?:WhitepaperDiagram;format?:'deepinfer-kv'|'deepinfer-rank';budget?:'ling'|'hy';gate?:'omni-end'|'sglang-omni-end'|'pd-commit'};
type N=[string,string,string,number,number];
type E=[string,string,string];
const graph=(title:string,n:N[],e:E[]):WhitepaperDiagram=>({title,nodes:n.map(([id,label,detail,column,row])=>({id,label,detail,column,row})),edges:e.map(([from,to,label])=>({from,to,label}))});
const demos:Record<string,Demo>={
 'deepinfer/chapter-15':{format:'deepinfer-kv'},
 'study-ling-33-flash/chapter-03':{budget:'ling'},
 'study-hy-41-flash/chapter-05':{budget:'hy'},
 'nano-vllm/chapter-5':{diagram:graph('已采样 token 与已计算 KV 相差一步',[
 ['known','已知 N token','正常未完成 Decode 的两轮间，N=cached+1。',0,0],['allocate','保留 / 新增物理页','本轮才为新 token 预留页并构建映射。',1,0],['run','模型前向','cached += scheduled；KV 只为已计算位置落账。',2,0],['sample','追加新样本','append_token 更新 token_ids 和 N，不写 KV；恢复一步差距。',3,0],['finish','结束 / 抢占','释放映射，cached 归零，正常 Decode 不变量不再适用。',3,1]
 ],[['known','allocate','准备尚未计算的 token'],['allocate','run','当前页供本轮执行'],['run','sample','执行后采样，新样本未写 KV'],['sample','known','未结束：进入下一轮'],['run','finish','若请求终止或被抢占，换用释放路径']])},
 'mini-sglang/ch11':{diagram:graph('中间 chunk 写了 KV，为何没有用户 token？',[
 ['request','PendingReq','完整 prompt 保留，预算限制单轮新增 token。',0,0],['chunk','ChunkedReq','沿用 table_idx / cache_handle，从 cached_len 续算。',1,0],['compute','前向 + sampler','当轮只新增本块有效 KV。',2,0],['again','未完成块','采样结果被忽略，回待调度队列前部。',3,0],['final','最后一块 Req','完整 Prefill 完成，采样 token 才送给用户并进入 Decode。',3,1]
 ],[['request','chunk','超过单轮新增预算时切块'],['chunk','compute','本轮有效位置'],['compute','again','未完整 Prefill：不要发采样结果'],['again','chunk','从已缓存长度接续'],['compute','final','最后一块完成：正常输出']])},
 'mini-sglang/ch15':{diagram:graph('前缀匹配为何会拆开 Radix 节点？',[
 ['old','旧节点 A B C D E','例 S=1；值为 GPU KV token 槽索引。',0,0],['compare','CPU 前缀比较','新请求到 A B C 后分叉；不是语义相似度。',1,0],['parent','公共父节点 A B C','匹配可改变树形与访问时间。',2,0],['suffix','旧后缀 D E','保留原对象的旧后缀；既有 handle 仍可沿 parent 回溯。',3,0],['new','新请求后缀','未命中部分继续计算；prompt 最后一 token 至少留作计算。',3,1]
 ],[['old','compare','按 token ID 比较'],['compare','parent','公共前缀处分裂'],['parent','suffix','旧后缀形成子节点'],['parent','new','新的后缀计算路径']])},
 'mini-sglang/ch16':{diagram:graph('匹配、加锁与淘汰不是一回事',[
 ['match','匹配 handle','匹配本身不自动持锁。',0,0],['lock','活动引用 +1','祖先路径受保护；共享节点任一引用存活就不可淘汰。',1,0],['finish','请求结束','解除活动引用和私有尾部，前缀仍可能留在缓存。',2,0],['keep','仍有其他引用','仍为 protected；不能回收。',3,0],['evict','无锁叶候选','最后一引用释放后才可淘汰；按访问时间选无锁叶。',3,1]
 ],[['match','lock','长期使用槽位前锁住'],['lock','finish','请求结束或释放 handle'],['finish','keep','其他引用仍存在'],['finish','evict','引用归零且符合叶约束']])},
 'deepinfer/chapter-10':{diagram:graph('队首暂时放不下，还是永远放不下？',[
 ['queue','Waiting 队首','先清理 abort / VE / SO 失败，再核对 schedulable。',0,0],['check','校验资源与预算','长度、block/state 容量、并发 prompt 和 sum-K。',1,0],['later','LATER','资源暂时不够，留在等待；队头阻断后续。',2,0],['never','NEVER','永远装不下，ignored 并返回结束原因。',2,1],['chunk','提交有效 q','对齐并裁剪；检查多模态范围与本批预算。',2,2],['run','最后一块 RUNNING','未完成 chunk 留 WAITING，最后一块才转 RUNNING。',3,2]
 ],[['queue','check','队首检查'],['check','later','暂时资源不足'],['check','never','永久不可满足'],['check','chunk','满足预算及边界'],['chunk','run','最后一个 chunk']])},
 'deepinfer/chapter-11':{diagram:graph('Decode：候选和抢占方向为何相反？',[
 ['running','running 输出长度降序','左端输出更多，右端输出更少。',0,0],['candidate','右端 candidate','先考虑输出较少请求，先 append_slot。',1,0],['victim','左端 victim','资源不够且还有其他请求时考虑输出较多者。',1,1],['execute','scheduled 执行','选完后按总序列长度降序，为 MTPVarlen 分配 q。',2,0],['finish','FINISHED_PREEMPTED','stop_preempted_request 或 SO 状态不为0时结束。',2,1],['recompute','WAITING 重算','否则 reset_for_recompute；不能保证 YOCO 截断路径严格一致。',2,2]
 ],[['running','candidate','右端优先考虑'],['candidate','execute','资源预留后重新排序'],['running','victim','空间不足时选左端'],['victim','finish','停止或 SO 条件满足'],['victim','recompute','允许重算时回队首']])},
 'study-llmd-deep-dive/chapter-06':{diagram:graph('先排队再晚绑定：流控在哪一步拒绝？',[
 ['arrival','请求抵达 EPP','flowControl 默认关闭；仅启用且请求到达 EPP 时成立。',0,0],['queue','Priority / Fairness / Ordering','带间严格优先；带内按 FlowKey；流内按 FCFS/EDF 等策略。',1,0],['sat','分派前饱和检测','并发或利用率检测；遥测有边界。',2,0],['route','晚绑定 Pod','健康且满足分派条件时挑选实际目标。',3,0],['reject','容量 / TTL / 取消','容量超限 429；TTL 到期或取消 503。',3,1]
 ],[['arrival','queue','进入中心队列'],['queue','sat','按三层策略选候选'],['sat','route','满足分派条件'],['queue','reject','超限 / 到期 / 取消']])},
 'study-glm-53/chapter-05':{diagram:graph('MLA 压宽度，DSA 选位置，IndexShare 复用索引',[
 ['latent','共享 KV latent','KV latent 512 维；单 token 的缓存主体宽度。',1,1],['query','当前查询','分别走索引打分和后续精算；索引并非从 MLA latent 直接推导。',0,0],['index','Full indexer','32 个索引头、每头 128 维，对历史位置轻量打分。',1,0],['top','top-2048 indices','挑选需要精算的历史位置；不是只保存 2048 个位置。',2,0],['mla','MLA gather + 精确注意力','只精算选中位置；索引和缓存读写仍有成本。',3,0],['shared','Shared 层','复用前一 full indexer 的 indices，不重新计算本层索引。',2,1]
 ],[['query','index','查询与索引键轻量打分'],['latent','mla','为选中位置保留 KV latent'],['index','top','选择 top-k'],['top','mla','根据索引 gather KV'],['top','shared','IndexShare 复用 indices'],['shared','mla','shared 层按复用位置执行精算']])}
};
Object.assign(demos,{
 'vllm-omni/chapter-11':{diagram:graph('副本数与可服务副本数为什么不同？',[
 ['pool','StagePool','一个逻辑阶段可有多个 local/remote client。',0,0],['select','live_replica_ids','失效槽变 None，不压缩已有 ID；只挑 live 副本。',1,0],['affinity','request affinity','后续 update、interaction、abort 回原副本。',2,0],['no','StageUnavailableError','无可用副本，路由容量条件可能恢复，有等待上界。',2,1],['dead','EngineDeadError','计算进程死亡，单独故障与清理逻辑。',2,2]
 ],[['pool','select','动态副本集合'],['select','affinity','保留状态所有者'],['select','no','没有可服务副本'],['pool','dead','计算进程死亡另行处理']])},
 'vllm-omni/chapter-17':{diagram:graph('上游结束，为什么 terminal chunk 不能马上清掉？',[
 ['thinker','Thinker','逐步产生语义条件，无需等完整结束。',0,0],['adapter','Async Chunk adapter','pending load/save，编号、terminal 与 ready 信号。',1,0],['connector','Connector put/get','后台传输，调度主路径不阻塞等待远端 chunk。',2,0],['talker','Talker / Code2Wav','累积 codec frames 并交给解码，逐步输出。',3,0],['fence','terminal_pending / cleanup','末片待发需协调 cleanup；提前丢弃可能让下游永久等待。',2,1],['failure','发送失败记录','后台失败写入 scheduler 可 drain 的记录，主动失败。',3,1]
 ],[['thinker','adapter','上游可用片段'],['adapter','connector','后台发送'],['connector','talker','下游消费片段'],['adapter','fence','结束与 in-flight 协议'],['connector','failure','不可恢复错误']])},
 'vllm-omni/chapter-20':{diagram:graph('KV 到了，AR→DiT 为什么还不能只看一条 Ready？',[
 ['ar','AR 生产者','KV trigger 输出 ready 信息；触发不等于完成。',0,0],['bridge','Orchestrator','保存 opaque kv_transfer_params，不解释物理 block ID。',1,0],['decode','P/D Decode','同一 AR 请求交接 prompt KV。',2,0],['dit','AR→DiT 消费者','可能还需 hidden states、条件张量、CFG 与位置布局。',2,1],['release','Producer 页释放','完成接收与允许释放生产者页是独立事件。',3,0]
 ],[['ar','bridge','触发交接与参数'],['bridge','decode','构造 decode sampling params'],['bridge','dit','传 sender 与模型条件'],['decode','release','根据协议核对释放资格'],['dit','release','根据协议核对释放资格']])},
 'vllm-omni/chapter-24':{diagram:graph('两个独立 Diffusion 请求，何时能合在一个 forward？',[
 ['arrive','独立 request IDs','每条请求保留 seed、输出和错误。',0,0],['key','Tensor 兼容性键','shape、guidance、输出数量、LoRA 等及 condition key。',1,0],['fifo','FIFO wave','队首不兼容可能阻止后面的兼容请求。',2,0],['forward','RequestBatch forward','还须模型声明 supports_request_batch。',3,0],['mapping','逐请求回填','ID、数量、异常、async_output_id 对回逻辑请求。',4,0],['wait','等待下一组','当前 wave 不兼容，不强行合批。',3,1]
 ],[['arrive','key','计算契约'],['key','fifo','按队首组织 wave'],['fifo','forward','兼容且模型声明支持'],['forward','mapping','按原 request ID 回填'],['fifo','wait','不兼容时保守等待']])},
 'nano-vllm/chapter-6':{diagram:graph('Prefill batch 非空，Decode 何时有执行机会？',[
 ['waiting','waiting 队首','先检查新增 token 预算与物理 KV。',0,0],['prefill','构造 Prefill batch','首条可截断；续块留 waiting，完整历史转 RUNNING。',1,0],['result','Prefill 非空','立即返回，不与 decode 混排。',2,0],['decode','Prefill 为空','才进入 running decode，can_append 不足时抢占。',2,1],['post','postprocess','发布已算满块 hash，cached 增量，末块/Decode 再 append 样本。',3,0]
 ],[['waiting','prefill','尝试 Prefill'],['prefill','result','至少有一条可执行'],['prefill','decode','本轮 Prefill 无可选项'],['result','post','提交有效 Prefill 结果'],['decode','post','提交本轮 Decode 结果']])},
 'nano-vllm/chapter-8':{diagram:graph('逻辑 token 位置怎样定位到物理 KV 槽？',[
 ['pos','逻辑位置 p','当前请求历史中的 token 位置。',0,0],['split','块号与偏移','floor(p/B) 和 p%B。',1,0],['map','block_table','查逻辑块对应的物理 block 编号，非数据复制。',2,0],['slot','物理 slot','physical_block×B+offset；同编号各 rank 的 head 分片不同。',3,0],['address','每层实际张量','slot 还须结合本卡 KV 宽度 D；层共用逻辑块号，实际数据按层独立。',4,0]
 ],[['pos','split','按页分解地址'],['split','map','逻辑到物理映射'],['map','slot','物理块与块内偏移'],['slot','address','结合本卡张量布局定位']])},
 'sglang/chapter-9':{diagram:graph('GPU 采样结束，HTTP 终态和 KV 回收为何不同？',[
 ['gpu','GPU 产生 token','一轮 speculative 可确认多个 token。',0,0],['cpu','CPU 提交 output_ids','追加确认结果；GPU 产生与 CPU 提交不等同。',1,0],['stop','update_finish_state','核对非法 token、stop string、EOS、长度与 grammar；finished_len 裁切。',2,0],['http','输出终态','finished_output 防止重复终态；HTTP 发出为独立时点。',3,0],['kv','release_kv_cache','转交可复用前缀，释放超额尾部、请求行及适用状态。',3,1]
 ],[['gpu','cpu','本轮结果处理'],['cpu','stop','确认结束位置'],['stop','http','按终态输出'],['stop','kv','释放使用权；缓存页可能驻留']])},
 'deepinfer/chapter-16':{format:'deepinfer-rank',diagram:graph('显存预算为什么不能只有模型权重和空闲显存？',[
 ['total','总显存 × utilization','预算上界不等于实际可用容量。',0,0],['profile','profile_run','PyTorch 峰值 + max(非 PyTorch 占用,0)。',1,0],['state','两份固定 state','扣除固定状态储存，与分页 KV 非同一个池。',2,0],['block','候选分页 KV block 数','剩余空间 / block_bytes，向下取整不小于0。',3,0],['ranks','跨 Rank 候选聚合','当前固定源码采用 SUM/world size 并向下取偶数，不是 MIN；不等于异构可用性已证明。',4,0]
 ],[['total','profile','从预算扣除峰值'],['profile','state','再扣固定状态'],['state','block','算候选分页块'],['block','ranks','按当前实现聚合']])}
});
// These mechanisms require BOTH evidence lanes, so use a true condition gate rather than an independent graph-path replay.
demos['vllm-omni/chapter-10']={gate:'omni-end'};
demos['sglang-omni/ch-06']={gate:'sglang-omni-end'};
demos['sglang/chapter-25']={gate:'pd-commit'};
export function chapterDemo(book:string,chapter:string):Demo|undefined{return demos[book+'/'+chapter];}
export const chapterDemos=demos;
