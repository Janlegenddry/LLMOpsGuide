import { creatorsData } from '../../creators';
export function GET(){return new Response(JSON.stringify(creatorsData),{headers:{'Content-Type':'application/json; charset=utf-8'}});}
