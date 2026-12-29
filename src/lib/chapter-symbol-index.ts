import {parseFragment} from 'parse5';
import {chapterReading} from './handbook-evidence.mjs';
import {knowledgeHref} from './library-taxonomy.ts';
type Chapter={id:string;title:string;html:string};
type Book={id:string;chapters:Chapter[]};
export type EvidenceGroup={anchor:string;label:string;terms:string[]};
export type ChapterEvidenceRecord={href:string;groups:EvidenceGroup[]};
const MAX_TERMS=256,MAX_HEADINGS=64,MAX_TERM_LENGTH=96,MAX_HEADING_LENGTH=160;
const blocked=new Set(['script','style','template','head','noscript','svg','math','iframe','object']);
const stop=new Set(['true','false','none','null','int','str','float','bool','list','dict','tuple','class','return','import','from','self','torch','python','tensor','default','value','type','data','name','input','output']);
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const text=(node:any):string=>node.nodeName==='#text'?node.value:blocked.has(node.tagName)||node.attrs?.some((a:any)=>a.name==='hidden'||a.name==='aria-hidden'&&a.value==='true')?'':(node.childNodes||[]).map(text).join('');
const attr=(n:any,k:string)=>n.attrs?.find((v:any)=>v.name===k)?.value;
const strong=(word:string)=>word.length>=4&&(/[_]/.test(word)||/[a-z][A-Z]/.test(word)||/\.[A-Za-z_]/.test(word));
// A lexical source index is a *new exported artifact*, not a verbatim
// manuscript. Do not export opaque credential-shaped strings even if they
// appeared in an authorized public chapter. No values are logged. A long
// unbroken identifier can be read in its original chapter, not in this index.
const opaqueAlnum=/[A-Za-z0-9]{32,}/;
const opaqueHex=/[A-Fa-f0-9]{24,}/;
const providerToken=/(?:^|[^A-Za-z0-9])(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{12,}|hf_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{12,}|xox[baprs]-[A-Za-z0-9-]{12,}|AIza[A-Za-z0-9_-]{16,}|(?:AKIA|ASIA)[A-Z0-9]{16})/;
export function isSafeSourceIndexText(value:string){
 if(opaqueAlnum.test(value)||opaqueHex.test(value)||providerToken.test(value))return false;
 // Treat long mixed-case+digit Base64/base64url-like runs conservatively,
 // including embedded dotted/path members. Ordinary snake_case and
 // CamelCase identifiers remain eligible; suspicious values are never split
 // into smaller searchable fragments to escape this guard.
 for(const run of value.match(/[A-Za-z0-9+/_-]{32,}={0,2}/g)||[]){
  if(/[a-z]/.test(run)&&/[A-Z]/.test(run)&&/[0-9]/.test(run))return false;
 }
 return true;
}
export const isSafeSourceIndexHref=(href:string)=>href.split('/').every(isSafeSourceIndexText);
const safeLabel=(value:string)=>isSafeSourceIndexText(value)?value.slice(0,MAX_HEADING_LENGTH):'小节（长标识未导出）';
const safeAnchor=(value:string)=>isSafeSourceIndexText(value)?value:'chapter-text';
function safeSourceText(value:string){
 // Remove the ENTIRE lexical run, not just its forbidden 32-char segment.
 // This also prevents known hyphen-prefixed credentials from being indexed
 // as a separate plausible-looking member name.
 return value.replace(/[A-Za-z0-9_./+\-]+={0,2}/g,run=>isSafeSourceIndexText(run)?run:' ');
}
function identifiers(value:string,context:boolean){
 const cleaned=safeSourceText(value);
 const matches=cleaned.match(/\b[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*\b/g)||[];
 const terms:string[]=[];
 for(const w of matches){
  if(w.length>MAX_TERM_LENGTH||!isSafeSourceIndexText(w))continue;
  if(strong(w))terms.push(w);
  // A dotted source reference is searchable by the member symbol too.
  if(w.includes('.'))for(const part of w.split('.'))if(strong(part)&&isSafeSourceIndexText(part))terms.push(part);
 }
 // Plain lower-case source words only when the inline code/link is exactly
 // that word; never index the general body as an artificial keyword bag.
 const whole=clean(cleaned);
 if(context&&/^[A-Za-z][A-Za-z0-9]{3,47}$/.test(whole)&&!stop.has(whole.toLowerCase())&&isSafeSourceIndexText(whole))terms.push(whole);
 return terms;
}
/** Extract only visible identifiers and published section headings, never href,
 * image alt, hidden script or arbitrary prose. Anchors are produced by the same
 * chapterReading function as the real rendered page. */
export function extractChapterEvidence(html:string){
 const adapted=chapterReading(html),root=parseFragment(adapted.html);
 const sections:EvidenceGroup[]=[{anchor:'chapter-text',label:'章节正文',terms:[]}];
 let current=0,ordinal=0,headingCount=0,detailCount=0;
 const candidates=new Map<string,{term:string;section:number;quality:number;order:number}>();
 function take(value:string,quality:number,exactInline=false){
  for(const term of identifiers(value,exactInline)){
   const key=term.toLowerCase(),prev=candidates.get(key);
   if(!prev||quality>prev.quality)candidates.set(key,{term,section:current,quality,order:prev?.order??ordinal++});
  }
 }
 function walk(n:any,quality=1,inline=false){
  if(blocked.has(n.tagName)||attr(n,'hidden')!==undefined||attr(n,'aria-hidden')==='true')return;
  if(['h2','h3','h4'].includes(n.tagName)){
   const label=clean(text(n)),anchor=attr(n,'id');
   if(label&&anchor&&headingCount+detailCount<MAX_HEADINGS){current=sections.length;headingCount++;sections.push({anchor:safeAnchor(anchor),label:safeLabel(label),terms:[]});}
   else current=0; // do not attach later omitted headings to a wrong earlier anchor
   take(label,3);return;
  }
  if(n.tagName==='details'){
   const before=current,summary=(n.childNodes||[]).find((child:any)=>child.tagName==='summary');
   const label=summary&&clean(text(summary)),anchor=summary&&attr(summary,'id');
   if(label&&anchor&&headingCount+detailCount<MAX_HEADINGS){
    current=sections.length;detailCount++;sections.push({anchor:safeAnchor(anchor),label:safeLabel(label),terms:[]});take(label,3);
   }else current=0;
   for(const child of n.childNodes||[])if(child!==summary)walk(child,quality,inline);
   current=before;return;
  }
  if(n.tagName==='code'||n.tagName==='a'){
   take(text(n),2,true); // source identifier in visible inline code or link
   return;
  }
  if(n.nodeName==='#text'){take(n.value,quality,inline);return}
  for(const child of n.childNodes||[])walk(child,quality,inline);
 }
 walk(root);
 const ranked=[...candidates.values()].sort((a,b)=>b.quality-a.quality||a.order-b.order);
 for(const c of ranked.slice(0,MAX_TERMS))sections[c.section].terms.push(c.term);
 return {groups:sections.filter((g,i)=>i!==0||g.terms.length),omittedTerms:Math.max(0,ranked.length-MAX_TERMS),terms:Math.min(ranked.length,MAX_TERMS),headings:headingCount,details:detailCount,omittedHeadings:Math.max(0,adapted.headings.length-headingCount),omittedDetails:Math.max(0,adapted.details.length-detailCount)};
}
export function chapterEvidenceRecords(books:Book[],base:string){
 let terms=0,headings=0,details=0,omittedTerms=0,omittedHeadings=0,omittedDetails=0;
 const records=books.flatMap(book=>book.chapters.map(ch=>{
  const r=extractChapterEvidence(ch.html);terms+=r.terms;headings+=r.headings;details+=r.details;omittedDetails+=r.omittedDetails;omittedTerms+=r.omittedTerms;omittedHeadings+=r.omittedHeadings;
  const href=knowledgeHref('/knowledge/'+book.id+'/'+ch.id+'/',base);
  if(!isSafeSourceIndexHref(href)||r.groups.some(g=>!isSafeSourceIndexText(g.anchor)||!isSafeSourceIndexText(g.label)||g.terms.some(t=>!isSafeSourceIndexText(t))))throw Error('Unsafe lexical source index value (redacted)');
  return {href,groups:r.groups};
 }));
 return {records,stats:{chapters:records.length,terms,headings,details,omittedTerms,omittedHeadings,omittedDetails,maxTermsPerChapter:MAX_TERMS,maxHeadingsPerChapter:MAX_HEADINGS}};
}
