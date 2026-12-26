import raw from './content/harness.json';
import {validateHarness} from './lib/harness-store.mjs';
export const harnessCategories={skills:'Skill 工程',prompt:'Prompt 与上下文',evaluation:'验证与评测',animation:'交互与动画工程',workflow:'交付与自动化'} as const;
export const harnessOrigins={practice:'本站实践',reference:'公开方法',hypothesis:'待验证思路'} as const;
export type HarnessRecord={id:string;title:string;category:keyof typeof harnessCategories;origin:keyof typeof harnessOrigins;summary:string;date:string;updatedAt:string;problem:string;steps:string[];validation:string;counterexample:string;boundary:string;template:string;sources:{label:string;url:string}[]};
export const harness=validateHarness(raw) as {schemaVersion:1;records:HarnessRecord[]};
export const harnessRecords=[...harness.records].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
