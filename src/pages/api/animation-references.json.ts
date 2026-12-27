import { animationReferences } from '../../animation-references';
export function GET(){return new Response(JSON.stringify(animationReferences),{headers:{'Content-Type':'application/json; charset=utf-8'}});}
