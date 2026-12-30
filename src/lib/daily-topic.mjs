// Only current editorial Radar tags. No keyword inference or retrospective
// reconstruction; the canonical ledger determines which dates/rows exist.
export const dailyRadarTopics=['故障分析','SGLang','vLLM','NPU/昇腾','KV Cache','PD 分离','投机解码','GPU 通信','服务调度','推理编译','推理 RSI','分布式训练'];
const valid=new Set(dailyRadarTopics);
export function radarTopicMap(records){return new Map(records.map(r=>[r.id,[...new Set((r.topics||[]).filter(t=>valid.has(t)))]]))}
export function rowTopics(row){return typeof row==='string'?row.split('|').filter(t=>valid.has(t)):[]}
export function topicMatches(category,tags,topic){return topic==='all'||(category==='radar'&&valid.has(topic)&&rowTopics(tags).includes(topic))}
export function topicCounts(rows){
 const counts=new Map(dailyRadarTopics.map(t=>[t,0]));let total=0;
 for(const r of rows)if(r.category==='radar'){total++;for(const t of new Set(rowTopics(r.tags)))counts.set(t,counts.get(t)+1)}
 return {total,counts};
}
export function safeTopic(category,topic){return category==='radar'&&valid.has(topic)?topic:'all'}
