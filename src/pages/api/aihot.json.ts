import { aihot } from '../../aihot';
export function GET() {return new Response(JSON.stringify(aihot),{headers:{'Content-Type':'application/json; charset=utf-8'}});}
