export const libraryDomains = [
  { id: 'ai-infra', title: 'AI Infra', description: '从模型生命周期到推理系统、硬件通信与生产诊断。' },
  { id: 'harness', title: 'Harness 工程', description: '面向可靠 Agent 交付的 Skill、Prompt、评测与工程实践。' },
] as const;
export const libraryTypes = { article: '文章', report: '完整报告', whitepaper: '白皮书', note: '来源摘记', practice: '实践' };
export const libraryStates = { organized: '已整理', unread: '待解读' };
export function knowledgeHref(url: string, base: string): string {
  return url.startsWith('/') ? `${base.replace(/\/$/, '')}${url}` : url;
}
