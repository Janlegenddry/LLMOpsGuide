// Editorial shortcuts, not importance/risk rankings. Only candidates already
// present in the day's canonical update ledger are eligible. Metadata reflects
// the current public detail page, not a reconstructed historic edition.
import {classifyRsi} from './rsi-taxonomy.mjs';
const preferenceTopics=['NPU/昇腾','SGLang','vLLM','KV Cache','PD 分离','GPU 通信','服务调度','投机解码','推理编译'];
const strongTopics=new Set(['SGLang','vLLM','NPU/昇腾','KV Cache','PD 分离','GPU 通信','故障分析','服务调度']);
const publicSummary=(r)=>typeof r.summary==='string'&&r.summary.trim()?r.summary.trim():null;
const hasRows=(section)=>section?.blocks?.some(b=>b.type==='table'&&Array.isArray(b.rows)&&b.rows.length>0);
export function priorityMetadata({sota,radar,labs}){
 const result=new Map();
 for(const r of sota){
  if(r.kind==='open-weights'&&r.sources?.length)result.set('sota:'+r.id,{kind:'weights',score:100,reason:'本站权重开放事件 · 权重与许可见原记录',summary:publicSummary(r)});
 }
 for(const r of radar){
  const topics=r.topics||[],sections=new Map((r.report?.sections||[]).map(s=>[s.id,s]));
  const rsi=classifyRsi(r),rsiFocused=rsi?.group==='core'||rsi?.group==='project';
  if(!r.report||!r.sources?.length||!rsiFocused&&!topics.some(t=>strongTopics.has(t))||!hasRows(sections.get('evidence'))||!hasRows(sections.get('acceptance'))||!sections.has('experiments')||!sections.has('mechanism'))continue;
  const focus=[...(rsiFocused?['推理 RSI']:[]),...preferenceTopics.filter(t=>topics.includes(t))],fault=topics.includes('故障分析');
  // Reusable stability report first: engine + fault analysis, then
  // hardware/platform and P/D/KV. No source-count or title-word heuristics.
  const score=20+(rsiFocused?5:0)+(fault?12:0)+(topics.includes('SGLang')||topics.includes('vLLM')?6:0)+(topics.includes('NPU/昇腾')?4:0)+(topics.includes('KV Cache')||topics.includes('PD 分离')?2:0);
  result.set('radar:'+r.id,{kind:'report',score,reason:`${[...(fault?['故障分析']:[]),...focus].slice(0,3).join(' · ')}｜含证据与验收表`,summary:publicSummary(r)});
 }
 for(const l of labs){
  result.set('animations:lab-'+l.id,{kind:'lab',score:10,reason:'原创机制实验 · 可切换条件、动手复算',summary:null});
 }
 return result;
}
export function candidatesForDay(rows,metadata){
 return rows.flatMap((r,index)=>{
  const meta=metadata.get(r.key);
  // A later update to an already open model isn't a new weight event.
  if(!meta||(meta.kind==='weights'&&r.change!=='new'))return [];
  const reason=meta.kind==='weights'&&r.sourceDate&&r.day&&r.sourceDate<r.day?`权重开放补录 · 原始日期 ${r.sourceDate} · 许可见原记录`:meta.reason;
  return [{key:r.key,kind:meta.kind,score:meta.score,reason,summary:meta.summary,index}];
 });
}
// Round-robin type selection: at most one of each type first, then
// additional new weights followed by reports and labs. Newest ledger order
// breaks tied scores; no fabricated release date or content quality ranking.
export function chooseDailyPriority(candidates,visibleCount){
 if(visibleCount<4)return [];
 const sort=(a,b)=>b.score-a.score||a.index-b.index;
 const groups=['weights','report','lab'].map(kind=>candidates.filter(c=>c.kind===kind).sort(sort));
 const selected=groups.flatMap(g=>g.length?[g.shift()]:[]);
 return selected.concat(groups.flat().sort(sort)).slice(0,3);
}

export function priorityExcerptIndex(data){
 return {version:1,entries:[...priorityMetadata(data)].flatMap(([key,value])=>value.summary?[[key,value.summary]]:[])};
}
