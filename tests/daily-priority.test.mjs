import test from 'node:test';import assert from 'node:assert/strict';
import {priorityExcerptIndex,priorityMetadata,candidatesForDay,chooseDailyPriority} from '../src/lib/daily-priority.mjs';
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

test('priority excerpt preserves the entire published summary including its evidence boundary',()=>{
 const summary='固定CPU复验通过；尚未执行H20/NPU或真实生产。';
 const meta=priorityMetadata({sota:[{id:'weight',kind:'open-weights',sources:[{}],summary:'已开放权重；许可证限制需核对。'}],radar:[{...r,summary}],labs:[{id:'one'}]});
 const rows=[row('radar:report'),row('sota:weight'),row('animations:lab-one')], candidates=candidatesForDay(rows,meta);
 assert.equal(candidates.find(x=>x.key==='radar:report').summary,summary);
 assert.equal(candidates.find(x=>x.key==='sota:weight').summary,'已开放权重；许可证限制需核对。');
 assert.equal(candidates.find(x=>x.key==='animations:lab-one').summary,null);
 assert.equal(chooseDailyPriority(candidates,5).length,3);
});

test('lazy excerpt index only includes actual qualified summaries; no labs or ineligible records',()=>{
 const x=priorityExcerptIndex({sota:[{id:'weight',kind:'open-weights',sources:[{}],summary:'权重许可见来源。'},{id:'api',kind:'api',sources:[{}],summary:'不列入'}],radar:[{...r,summary:'完整边界。'},{...r,id:'bad',topics:['其他'],summary:'不列入'}],labs:[{id:'one'}]});
 assert.deepEqual(x,{version:1,entries:[['sota:weight','权重许可见来源。'],['radar:report','完整边界。']]});
});
