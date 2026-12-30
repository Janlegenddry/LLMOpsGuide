import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyRsi,rsiAtlas,rsiGroups,rsiStages} from '../src/lib/rsi-taxonomy.mjs';
import {priorityMetadata} from '../src/lib/daily-priority.mjs';
const records=JSON.parse(fs.readFileSync(new URL('../src/content/radar.json',import.meta.url),'utf8'));
test('RSI direction and exact project are distinct; every tagged record has one group',()=>{
 const all=rsiAtlas(records);
 assert.equal(all.length,records.filter(r=>r.topics.includes('推理 RSI')).length);
 assert.equal(new Set(all.map(e=>e.record.id)).size,all.length);
 assert.ok(all.filter(e=>e.group==='core').length>=9);
 assert.ok(all.filter(e=>e.group==='project').length>=4);
 assert.ok(all.filter(e=>e.group==='related').length>=6);
 for(const entry of all){assert.ok(rsiGroups.some(g=>g.id===entry.group));if(entry.curated)assert.ok(rsiStages.some(s=>s.id===entry.stage));}
 assert.equal(classifyRsi({id:'inferrsi-unknown',topics:['推理 RSI']}).group,'related');
 assert.equal(classifyRsi({id:'meta-asea-independent-production-validation-rsi',topics:['推理 RSI']}).group,'core');
 assert.equal(classifyRsi({id:'meta-asea-independent-production-validation-rsi',topics:['推理 RSI']}).stage,'verify');
 assert.equal(classifyRsi({id:'fastrsi-generation-rebuild-fresh-certification',topics:['KV Cache']}),null);
});
test('Editorial priority rewards curated RSI method/project only, no automatic priority from broad tags',()=>{
 const sections=[{id:'evidence',blocks:[{type:'table',rows:[{}]}]},{id:'acceptance',blocks:[{type:'table',rows:[{}]}]},{id:'experiments'},{id:'mechanism'}];
 const make=id=>({id,topics:['推理 RSI'],sources:[{}],report:{sections}});
 const meta=priorityMetadata({sota:[],labs:[],radar:[make('fastrsi-generation-rebuild-fresh-certification'),make('inferrsi-v031-frozen-p1-evidence-validity'),make('unreviewed'),make('drex-decision-model-serving-contract'),{...make('assay-inference-rsi-independent-acceptance'),report:{sections:[]}}]});
 assert.deepEqual([...meta.keys()],['radar:fastrsi-generation-rebuild-fresh-certification','radar:inferrsi-v031-frozen-p1-evidence-validity']);
 assert.ok([...meta.values()].every(x=>x.reason.includes('推理 RSI')));
});
