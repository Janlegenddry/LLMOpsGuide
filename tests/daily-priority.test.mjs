import test from 'node:test';import assert from 'node:assert/strict';
import {priorityMetadata,candidatesForDay,chooseDailyPriority} from '../src/lib/daily-priority.mjs';
const evidence={id:'evidence',blocks:[{type:'table',rows:[{}]}]},acceptance={id:'acceptance',blocks:[{type:'table',rows:[{}]}]};
const r={id:'report',topics:['SGLang','故障分析','KV Cache'],sources:[{}],report:{sections:[evidence,acceptance,{id:'mechanism'},{id:'experiments'}]}};
const data={sota:[{id:'api',kind:'api',sources:[{}]},{id:'release',kind:'release',sources:[{}]},{id:'weights',kind:'open-weights',sources:[{}]},{id:'updated',kind:'open-weights',sources:[{}]}],radar:[r,{...r,id:'no-evidence',report:{sections:[acceptance]}},{...r,id:'unrelated',topics:['其他']}],labs:[{id:'one'}]};
const row=(key,change='new')=>({key,change});
test('Only structured new weight events, complete direct reports and original labs qualify; no API, release, historical updated weights or links',()=>{
 const meta=priorityMetadata(data);
 const rows=[row('sota:api'),row('sota:release'),row('sota:weights'),row('sota:updated','updated'),row('radar:no-evidence'),row('radar:unrelated'),row('radar:report'),row('animations:lab-one'),row('sites:ordinary')];
 const candidates=candidatesForDay(rows,meta);
 assert.deepEqual(candidates.map(c=>c.key),['sota:weights','radar:report','animations:lab-one']);
 assert.equal(chooseDailyPriority(candidates,3).length,0);
 assert.match(candidatesForDay([{...row('sota:weights'),sourceDate:'2026-12-23',day:'2026-12-28'}],meta)[0].reason,/补录.*2026-12-23/);
 assert.deepEqual(chooseDailyPriority(candidates,9).map(c=>c.key),['sota:weights','radar:report','animations:lab-one']);
});
test('Each type receives a slot before filling remaining by stable metadata; empty/low volume stays quiet',()=>{
 const c=[{key:'low',kind:'report',score:20,index:0},{key:'high',kind:'report',score:40,index:1},{key:'first',kind:'lab',score:10,index:2},{key:'second',kind:'lab',score:10,index:3}];
 assert.deepEqual(chooseDailyPriority(c,10).map(c=>c.key),['high','first','low']);
 assert.deepEqual(chooseDailyPriority(c.filter(x=>x.key!=='high'),10).map(c=>c.key),['low','first','second']);
 assert.equal(chooseDailyPriority([],12).length,0);
});
