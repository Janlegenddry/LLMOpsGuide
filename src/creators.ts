import raw from './content/creators.json';
import { validateCreators, orderedCreatorsRecords, domains, platforms, states, types, evidences } from './lib/creators-store.mjs';
export { domains, platforms, states, types, evidences };
export const creatorsData=validateCreators(raw);
export const creatorRecords=orderedCreatorsRecords(creatorsData);
export const creatorById=new Map(creatorsData.creators.map(c=>[c.id,c]));
export const creatorLatestScan=creatorsData.scans.at(-1);
