import raw from './content/aihot.json';
import { validateAIHot, rankAIHot, observedHeat, categories, statuses } from './lib/aihot-store.mjs';
export { observedHeat, categories, statuses };
export const aihot = validateAIHot(raw);
export const latestScan = aihot.scans.at(-1);
export const rankedHot = latestScan ? rankAIHot(aihot.records,latestScan.checkedAt) : [];
