import rawRecords from './content/sota.json';
import { validateSotaRecords, type SotaRecord } from './lib/sota-records';

export { sotaKindNames } from './lib/sota-records';
export const sotaRecords = validateSotaRecords(rawRecords as SotaRecord[]);
