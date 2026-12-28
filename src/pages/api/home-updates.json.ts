import {getHomeUpdates} from '../../lib/home-updates.mjs';
export function GET(){
 return new Response(JSON.stringify(getHomeUpdates()),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
