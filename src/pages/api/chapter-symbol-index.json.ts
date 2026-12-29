import {whitepapers} from '../../whitepapers';
import {chapterEvidenceRecords} from '../../lib/chapter-symbol-index';
export function GET(){
 return new Response(JSON.stringify({schemaVersion:1,...chapterEvidenceRecords(whitepapers,import.meta.env.BASE_URL)}),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
