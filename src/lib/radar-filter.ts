type SearchRecord = { search: string; kind: string; month: string; topics: string[] };
type Filter = { query: string; kind: string; month: string; topic: string };
export type RadarSource = { title: string; url: string };
type Reference = { repo: string; number?: string; kind?: 'pull'|'issue'|'discussion'; sha?: string };
type PaperReference = {id:string;version?:string};
export type SearchSource = RadarSource & { ref?: Reference };
export type SourceIndex = { version: 1; records: { id: string; sources: SearchSource[] }[] };
type Query = { type: 'text'; text: string } | { type: 'number'; number: string; repo?: string; kind?: Reference['kind'] } | { type:'sha'; sha:string; repo?:string } | { type:'url'; url:string; ref?:Reference } | {type:'paper';paper:PaperReference} | {type:'short-number'};
const normalize = (s:string) => s.toLocaleLowerCase().replace(/\s+/g,'');
const repoPart='[a-z0-9._-]+';
const repoExpr=repoPart+'(?:/'+repoPart+')?';
const shaPattern=/^[0-9a-f]{7,40}$/i;
const validSha=(s:string)=>shaPattern.test(s)&&(/[a-f]/i.test(s)||s.length===40);
const kindMap=(s:string|undefined): Reference['kind']=>s&&/^pr|^pull/i.test(s)?'pull':s&&/^issue/i.test(s)?'issue':s?'discussion':undefined;
/** Derive identity only from reviewed, public URL path segments, not numbers in prose. */
export function githubReference(raw:string):Reference|undefined{
 try{
  const u=new URL(raw),host=u.hostname.toLowerCase();let path=u.pathname.split('/').filter(Boolean);
  if(host==='api.github.com'){if(path[0]!=='repos')return;path=path.slice(1);}
  if(!['github.com','api.github.com','raw.githubusercontent.com'].includes(host)||path.length<2)return;
  const repo=path.slice(0,2).join('/').toLowerCase(),kind=path[2]?.toLowerCase(),value=path[3]||'';
  if(host==='raw.githubusercontent.com')return validSha(path[2]||'')?{repo,sha:path[2].toLowerCase()}:undefined;
  if(['pull','pulls','issues','discussions'].includes(kind||'')&&/^\d+$/.test(value)){
   const ref:Reference={repo,number:value,kind:kindMap(kind)};
   if(path[4]==='commits'&&validSha(path[5]||''))ref.sha=path[5].toLowerCase();
   return ref;
  }
  if(['commit','commits','blob','tree'].includes(kind||'')&&validSha(value))return {repo,sha:value.toLowerCase()};
 }catch{/* malformed source never gains a reference */}
}
// An arXiv identifier with a month and serial is unambiguous. Preserve the
// version: an explicit v2 must never be matched to a v1 or unversioned citation.
function arxivId(raw:string):PaperReference|undefined{
 const m=raw.match(/^(\d{2}(?:0[1-9]|1[0-2])\.\d{4,5})(?:v([1-9]\d*))?$/i);
 return m?{id:m[1],version:m[2]}:undefined;
}
export function arxivReference(raw:string):PaperReference|undefined{
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!['arxiv.org','export.arxiv.org'].includes(u.hostname.toLowerCase()))return;
  const m=u.pathname.match(/^\/(?:abs|pdf|html)\/([^/]+?)(?:\.pdf)?\/?$/i);
  return m?arxivId(m[1]):undefined;
 }catch{return;}
}
export function makeSourceIndex(records:readonly {id:string;sources:readonly RadarSource[]}[]):SourceIndex{
 return {version:1,records:records.map(record=>({id:record.id,sources:record.sources.map(source=>({title:source.title,url:source.url,ref:githubReference(source.url)}))}))};
}
const canonicalURL=(url:string)=>{try{const u=new URL(url);if(u.protocol!=='https:')return '';u.hash='';u.pathname=u.pathname.replace(/\/+$/,'');return u.href;}catch{return ''}};
/** Short bare digits are intentionally not fuzzy search. #number is exact, and repo
 * is scoped to that same source's GitHub owner/name; SHA only matches fixed refs. */
export function parseRadarQuery(raw:string):Query{
 const q=raw.trim(),lower=q.toLowerCase();
 const explicitPaper=arxivId(q.replace(/^arxiv\s*:\s*/i,''));
 if(explicitPaper)return {type:'paper',paper:explicitPaper};
 const paperURL=arxivReference(/^(?:export\.)?arxiv\.org\//i.test(q)?'https://'+q:q);
 if(paperURL)return {type:'paper',paper:paperURL};
 if(/^(?:https:\/\/|(?:github\.com|api\.github\.com|raw\.githubusercontent\.com)\/)/i.test(q)){
  const url=/^https:\/\//i.test(q)?q:'https://'+q;
  return{type:'url',url:canonicalURL(url),ref:githubReference(url)};
 }
 const explicitSha=lower.match(new RegExp('^(?:('+repoExpr+')\\s+)?commit[:\\s]+([0-9a-f]{7,40})$','i'));
 if(explicitSha)return {type:'sha',sha:explicitSha[2],repo:explicitSha[1]};
 if(/^\d{1,3}$/.test(q))return {type:'short-number'};
 // #123, pull #123, repo#123, repo PR 123, owner/repo 12345.
 const number=lower.match(new RegExp('^(?:('+repoExpr+')(?:\\s+|(?=#)))?(?:(pr|pulls?|issues?|discussions?)(?:\\s+|/|(?=#)))?(#?)([0-9]+)$','i'));
 if(number){
  let repo:string|undefined=number[1],kind:string|undefined=number[2];const hash=number[3],digits=number[4];
  // A standalone "PR 123" may be greedily recognized as a repo; it is a known ref-kind keyword instead.
  if(repo&&/^(pr|pulls?|issues?|discussions?)$/i.test(repo)&&!kind){kind=repo;repo=undefined;}
  if(hash||kind||(!repo&&digits.length>=4)||repo&&digits.length>=4)return{type:'number',number:digits,repo:repo||undefined,kind:kindMap(kind)};
 }
 const sha=lower.match(new RegExp('^(?:('+repoExpr+')\\s+)?(?:commit\\s+)?([0-9a-f]{7,40})$','i'));
 if(sha&&validSha(sha[2]))return{type:'sha',sha:sha[2],repo:sha[1]==='commit'?undefined:sha[1]};
 return {type:'text',text:normalize(q)};
}
const repoMatch=(ref:Reference,repo:string|undefined)=>!repo||ref.repo===repo||(!repo.includes('/')&&ref.repo.split('/').at(-1)===repo);
export function sourceMatches(source:SearchSource,query:Query):boolean{
 const ref=source.ref;
 if(query.type==='text')return !!query.text&&normalize(source.title).includes(query.text);
 if(query.type==='short-number')return false;
 if(query.type==='paper'){const paper=arxivReference(source.url);return Boolean(paper&&paper.id===query.paper.id&&(!query.paper.version||paper.version===query.paper.version));}
 if(query.type==='number')return Boolean(ref&&repoMatch(ref,query.repo)&&ref.number===query.number&&(!query.kind||ref.kind===query.kind));
 if(query.type==='sha')return Boolean(ref&&repoMatch(ref,query.repo)&&ref.sha?.startsWith(query.sha));
 if(query.type==='url'){
  if(query.url&&canonicalURL(source.url)===query.url)return true;
  // For an explicit GitHub PR/issue URL, equivalent GitHub API/extra tabs are the same source identity,
  // never another repo or another issue/pull. A commit URL joins fixed paths only by exact commit SHA.
  const target=query.ref;
  if(!ref||!target||ref.repo!==target.repo)return false;
  if(target.sha)return Boolean(ref.sha?.startsWith(target.sha))&&(!target.number||ref.number===target.number&&ref.kind===target.kind);
  return Boolean(target.number&&ref.number===target.number&&ref.kind===target.kind);
 }
 return false;
}
export function radarSourceMatches(sources:readonly SearchSource[],q:Query):SearchSource[]{return sources.filter(source=>sourceMatches(source,q))}
export function matchesRadar(record:SearchRecord,filter:Filter,sources:readonly SearchSource[]=[],parsed:Query=parseRadarQuery(filter.query)):boolean{
 const queryMatch=parsed.type==='text'?(!parsed.text||normalize(record.search).includes(parsed.text)||sources.some(s=>sourceMatches(s,parsed))):sources.some(s=>sourceMatches(s,parsed));
 return queryMatch&&(filter.kind==='all'||record.kind===filter.kind)&&(filter.month==='all'||record.month===filter.month)&&(filter.topic==='all'||record.topics.includes(filter.topic));
}
export type RadarSort='published'|'reviewed';
export function sortRadar<T extends {reviewed:string;original:number}>(items:readonly T[],sort:RadarSort):T[]{
 return [...items].sort((a,b)=>sort==='reviewed'?b.reviewed.localeCompare(a.reviewed)||a.original-b.original:a.original-b.original);
}
