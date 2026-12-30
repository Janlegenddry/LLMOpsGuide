import {radar} from '../../radar';
import {makeSourceIndex} from '../../lib/radar-filter';
export function GET(){
 return new Response(JSON.stringify(makeSourceIndex(radar)),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
