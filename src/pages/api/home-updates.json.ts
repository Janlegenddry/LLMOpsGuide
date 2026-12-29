import {getBuildHomeUpdates} from '../../lib/home-updates.mjs';
export function GET(){
 return new Response(JSON.stringify(getBuildHomeUpdates()),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
