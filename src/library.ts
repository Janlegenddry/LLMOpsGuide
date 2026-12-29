import { entries } from './data';
import infraSites from './content/infra-sites.json';
import { radar, radarHref } from './radar';
import { knowledge } from './knowledge';
import {harnessRecords,harnessCategories} from './harness';
import { sotaRecords, sotaKindNames } from './sota';
import { aihot, categories as hotCategories } from './aihot';
import { creatorRecords, creatorById, domains as creatorDomains, platforms as creatorPlatforms, types as creatorTypes } from './creators';
import { animationReferences } from './animation-references';
import { animationCategories } from './lib/animation-references.mjs';
import { byId as animationScenes } from './lib/harnessworld-scenes.mjs';
import { libraryDomains, libraryTypes } from './lib/library-taxonomy';
import { radarCatalogKeywords } from './lib/library-filter';
export { libraryDomains, libraryTypes, libraryStates } from './lib/library-taxonomy';
export type LibraryItem = {
  id: string; title: string; description: string; href: string; domain: string;
  type: keyof typeof libraryTypes; state: 'organized' | 'unread'; topics: string[];
  keywords: string[]; updated: string | null; dateLabel: string; institution?: string;
};
// Keep previews short; full record summaries remain searchable and the original
// record is the source of truth for status, evidence and caveats.
const preview = (value: string, limit = 240) => Array.from(value).length > limit ? Array.from(value).slice(0, limit).join('') + '…' : value;
const authorAliases: Record<string,string[]> = {'zhang-xiaojun':['张小珺商业访谈','张小郡商业访谈']};
export const library: LibraryItem[] = [
  ...entries.map(entry => ({ id: `article:${entry.href}`, title: entry.title, description: entry.description, href: entry.href, domain: entry.domain || 'ai-infra', type: 'article' as const, state: 'organized' as const, topics: entry.topics || [entry.section], keywords: entry.keywords || [], updated: entry.updated || null, dateLabel: '更新' })),
  ...radar.map(record => ({ id: `radar:${record.id}`, title: record.title, description: record.summary, href: radarHref(record.id), domain: 'ai-infra', type: record.report ? 'report' as const : 'note' as const, state: record.report ? 'organized' as const : 'unread' as const, topics: record.topics, keywords: radarCatalogKeywords(record.id), updated: record.reviewedAt, dateLabel: '核对' })),
  ...harnessRecords.map(r=>({id:'harness:'+r.id,title:r.title,description:r.summary,href:'/harness/#'+r.id,domain:'harness',type:'practice' as const,state:'organized' as const,topics:['Harness 工程',harnessCategories[r.category]],keywords:[r.problem],updated:r.updatedAt,dateLabel:'更新'})),
  ...knowledge.map(record => ({ id: `whitepaper:${record.id}`, title: record.title, description: record.summary, href: record.readUrl, domain: record.domain, type: 'whitepaper' as const, state: (record.readUrl.startsWith('/knowledge/') ? 'organized' : 'unread') as 'organized' | 'unread', topics: record.topics, keywords: record.keywords, updated: record.addedAt, dateLabel: '收录', institution: record.institution })),
  ...sotaRecords.map(r=>({id:'sota:'+r.id,title:r.model+' · '+sotaKindNames[r.kind],description:preview(r.summary),href:'/sota/#'+r.id,domain:'ai-frontier',type:'model' as const,state:'organized' as const,topics:['SOTA 模型监测',sotaKindNames[r.kind]],keywords:[r.model,r.publisher,r.summary,r.access,r.deployment],institution:r.publisher,updated:r.verifiedAt,dateLabel:'核验'})),
  ...aihot.records.map(r=>({id:'aihot:'+r.id,title:r.title,description:preview(r.summary),href:'/aihot/#'+r.id,domain:'ai-frontier',type:'hot' as const,state:'organized' as const,topics:['AIHOT · X 热点',hotCategories[r.category]],keywords:[r.summary,r.why,...r.posts.map(p=>p.account)],updated:r.firstSeen,dateLabel:'发现'})),
  ...creatorRecords.map(r=>{
    const creator=creatorById.get(r.creatorId)!;
    const guests=(r.guests||[]).map(id=>creatorById.get(id)?.name||'');
    return {id:'creator:'+r.id,title:r.title,description:preview(r.summary),href:'/creators/#'+r.id,domain:['infra','train-infer','career','sglang','vllm'].includes(creator.domain)?'ai-infra':'ai-frontier',type:'creator' as const,state:'organized' as const,topics:['AI博主精选',creatorDomains[creator.domain],creator.name,creatorTypes[r.type]],keywords:[r.summary,r.why,creator.name,...(authorAliases[r.creatorId]||[]),...guests,creatorPlatforms[r.platform]],institution:creator.name,updated:r.date,dateLabel:r.dateKind==='revision'?'修订':'原内容'};
  }),
  ...infraSites.map(r=>({id:'resource:'+r.id,title:r.title,description:r.description,href:'/infra-sites/#'+r.id,domain:'ai-infra',type:'resource' as const,state:'organized' as const,topics:['Infra 学习资源',...r.topics],keywords:[r.type,r.maintainer,...(r.recommendedReads||[]).map(link=>link.title)],updated:r.verifiedAt,dateLabel:'核验',institution:r.maintainer})),
  ...animationReferences.records.map(r=>{
    const scene=animationScenes.get(r.id);
    return {id:'animation:'+r.id,title:r.title,description:preview(r.learningPrompt),href:scene?'/labs/harnessworld/'+scene.slug+'/':'/labs/#xhs-'+r.id,domain:'ai-infra',type:'animation' as const,state:(scene?'organized':'unread') as 'organized'|'unread',topics:['推理机制动画',animationCategories[r.category]],keywords:[animationReferences.author.name,scene?.title||'',scene?.question||'',scene?.answer||''],updated:r.publishedAt||r.verifiedAt,dateLabel:r.publishedAt?'原帖':'核验'};
  }),
].sort((a, b) => (b.updated || '').localeCompare(a.updated || '') || a.title.localeCompare(b.title, 'zh-CN'));
for (const item of library) if (!libraryDomains.some(domain => domain.id === item.domain)) throw new Error(`未知知识领域：${item.domain}`);
export const libraryTopics = [...new Set(library.flatMap(item => item.topics))].sort((a,b) => a.localeCompare(b,'zh-CN'));
export const librarySearch = (item: LibraryItem) => `${item.title} ${item.description} ${item.keywords.join(' ')} ${item.topics.join(' ')} ${item.institution || ''} ${libraryDomains.find(d => d.id === item.domain)?.title || ''} ${libraryTypes[item.type]}`;
