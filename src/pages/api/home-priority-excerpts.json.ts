import {sotaRecords} from '../../sota';
import {radar} from '../../radar';
import labRegistry from '../../content/interactive-labs.json';
import {priorityExcerptIndex} from '../../lib/daily-priority.mjs';
export function GET(){
 return new Response(JSON.stringify(priorityExcerptIndex({sota:sotaRecords,radar,labs:labRegistry.records})),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
