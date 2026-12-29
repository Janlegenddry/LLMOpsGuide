export const libraryDomains = [
  { id: 'ai-infra', title: 'AI Infra', description: '从模型生命周期到推理系统、硬件通信与生产诊断。' },
  { id: 'ai-frontier', title: 'AI 前沿与社区', description: '已核验的模型发布、AI 热点与博主精选；进入对应栏目查看完整来源与边界。' },
  { id: 'harness', title: 'Harness 工程', description: '面向可靠 Agent 交付的 Skill、Prompt、评测与工程实践。' },
] as const;
export const libraryTypes = { article: '文章', report: '完整报告', whitepaper: '白皮书', note: '来源摘记', practice: '实践', model: '模型快讯', hot: 'AI 热点', creator: '博主精选', animation: '机制动画', resource: '学习资源' };
export const libraryStates = { organized: '已整理', unread: '待解读' };
export function knowledgeHref(url: string, base: string): string {
  return url.startsWith('/') ? `${base.replace(/\/$/, '')}${url}` : url;
}
