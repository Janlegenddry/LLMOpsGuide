import test from 'node:test';import assert from 'node:assert/strict';
import {emptyReadingState,parseReadingState,toggleRead,toggleSaved,isRead,isSaved,refreshSaved,matchesRead,safeReadingHref} from '../src/lib/reading-desk.ts';
const base='/LLMOpsGuide/';
const a={key:'radar:a',day:'2026-12-29',title:'A',href:base+'radar/a/',category:'radar'};
const b={...a,day:'2026-12-30',title:'A revised'};
test('explicit read is per content publication day; saved is content id and later update remains unread',()=>{
 let s=emptyReadingState();s=toggleRead(s,a);s=toggleSaved(s,a,'2026-12-29T18:00:00Z');
 assert.equal(isRead(s,a),true);assert.equal(isRead(s,b),false);assert.equal(isSaved(s,b),true);
 s=refreshSaved(s,[a,b]);assert.deepEqual(s.saved.map(x=>[x.day,x.title]),[[b.day,b.title]]);
 assert.equal(isRead(s,s.saved[0]),false);assert.equal(matchesRead(s,a,'read'),true);assert.equal(matchesRead(s,b,'unread'),true);
 s=toggleRead(s,a);assert.equal(isRead(s,a),false);assert.equal(isSaved(s,a),true);
 s=toggleSaved(s,b,'2026-12-30T00:00:00Z');assert.equal(s.saved.length,0);
});
test('saved item outside seven day feed persists and parser prevents invalid stored links',()=>{
 let s=toggleSaved(emptyReadingState(),a,'2026-12-29T18:00:00Z');
 s=refreshSaved(s,[]);assert.equal(s.saved.length,1);
 assert.deepEqual(parseReadingState(JSON.stringify(s),base),s);
 for(const href of ['javascript:alert(1)','//evil.example','/LLMOpsGuide/../other','/LLMOpsGuide/\\evil','https://other.example'])assert.equal(safeReadingHref(href,base),false,href);
 const corrupted={version:1,read:[a.key+'|'+a.day,a.key+'|'+a.day,'bad'],saved:[s.saved[0],{...s.saved[0],href:'javascript:alert(1)'},s.saved[0]]};
 const clean=parseReadingState(JSON.stringify(corrupted),base);assert.equal(clean.read.length,1);assert.equal(clean.saved.length,1);
 assert.throws(()=>parseReadingState('not json',base));assert.throws(()=>parseReadingState('{"version":2}',base));
});

test('saved drawer return receipts are history-only bounded view data',async()=>{
 const {safeSavedView}=await import('../src/lib/reading-desk.ts');
 assert.deepEqual(safeSavedView(undefined),{open:false,query:'',returnKey:null});
 assert.deepEqual(safeSavedView({open:true,query:'Agent-Venus',returnKey:'sota:agent-venus-open-weights'}),{open:true,query:'Agent-Venus',returnKey:'sota:agent-venus-open-weights'});
 assert.deepEqual(safeSavedView({open:false,query:'x',returnKey:'sota:agent-venus-open-weights'}),{open:false,query:'x',returnKey:null});
 assert.equal(safeSavedView({open:true,query:'x'.repeat(400),returnKey:'\x00bad'}).query.length,160);
 assert.equal(safeSavedView({open:true,returnKey:'x'.repeat(501)}).returnKey,null);
});
