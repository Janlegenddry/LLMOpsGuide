import {glossaryLookup} from '../../glossary';
// Library filtering already has its catalogue in HTML. It needs only the
// compact glossary preview, not the complete global-search catalogue.
export function GET(){
 return new Response(JSON.stringify({schemaVersion:1,terms:glossaryLookup(import.meta.env.BASE_URL)}),{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
