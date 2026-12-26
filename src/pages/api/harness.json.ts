import {harness} from '../../harness';
export function GET(){return new Response(JSON.stringify(harness),{headers:{'Content-Type':'application/json; charset=utf-8'}});}
