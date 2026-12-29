import test from 'node:test';import assert from 'node:assert/strict';
import{defaults,phases,simulatePath,renderPath}from '../src/lib/rdma-path-lab.ts';
test('independent namespaces can support same RDMA/GDR path; hostNetwork is not a resource grant',()=>{
 const dual=simulatePath(defaults),host=simulatePath({...defaults,network:'host'});assert(dual.possible&&host.possible&&dual.usesGdr&&host.usesGdr);assert(dual.dataPath.some(n=>n.label.includes('VF')));assert(host.dataPath.some(n=>n.label.includes('RNIC')));assert(dual.controlPath.some(n=>n.label.includes('eth0')));assert(!dual.usesHostStaging);
 const blocked=simulatePath({...defaults,network:'host',device:false});assert.equal(blocked.blocked.id,'device');assert(!blocked.possible&&!blocked.usesGdr);
});
test('RDMA host MR is not GDR; explicit GPU request with unavailable GDR blocks, no automatic fallback',()=>{
 const blocked=simulatePath({...defaults,gdr:false});assert.equal(blocked.blocked.id,'gdr');assert(!blocked.usesHostStaging);
 const staged=simulatePath({...defaults,gdr:false,memory:'host'});assert(staged.possible&&staged.usesHostStaging&&!staged.usesGdr);assert.deepEqual(staged.dataPath.map(n=>n.id),['gpu-a','ram-a','rdma-a','fabric','rdma-b','ram-b','gpu-b']);
 const denied=simulatePath({...defaults,memory:'host',registered:false});assert.equal(denied.blocked.id,'registered');
});
test('management handshake does not prove data; local peer and cross TCP separate',()=>{
 assert.equal(simulatePath({...defaults,control:false}).blocked.id,'control');assert.equal(simulatePath({...defaults,data:false}).blocked.id,'data');
 const local=simulatePath({...defaults,scope:'same',control:false,device:false,data:false,gdr:false,registered:false});assert(local.possible&&!local.usesExternalNic&&!local.usesGdr);assert.equal(simulatePath({...defaults,scope:'same',peer:false}).blocked.id,'peer');
 assert.equal(simulatePath({...defaults,scope:'same',workload:'pd'}).blocked.id,'local-pd');
 const tcp=simulatePath({...defaults,transport:'tcp',device:false,gdr:false,registered:false});assert(tcp.possible&&tcp.usesHostStaging&&!tcp.usesGdr);assert(!tcp.dataPath.some(n=>n.id.startsWith('rdma')));
 const pd=simulatePath({...defaults,workload:'pd'});assert.equal(pd.payload,'P/D KV 状态');assert.match(renderPath({...defaults,workload:'pd'},4),/Prefill worker/);
});
test('all 2048 input combinations: only applicable prerequisites count; no blocked path declares data or GDR',()=>{
 for(const scope of ['same','cross'])for(const network of ['host','dual'])for(const transport of ['tcp','rdma'])for(const workload of ['pp','pd'])for(const memory of ['host','gpu'])for(let bits=0;bits<64;bits++){
 const x={scope,network,transport,workload,memory,...Object.fromEntries(['control','data','device','registered','gdr','peer'].map((k,i)=>[k,!!(bits&(1<<i))]))};
 const m=simulatePath(x);assert.equal(m.possible,m.gates.every(g=>g.pass));if(!m.possible)assert(!m.usesExternalNic&&!m.usesGdr&&!m.usesHostStaging);if(m.usesGdr)assert(scope==='cross'&&transport==='rdma'&&memory==='gpu'&&x.gdr&&x.registered&&x.device);
 const html=renderPath(x,4);assert(!/undefined|NaN/.test(html));if(!m.possible){assert(!/class="rp-flow data data-on"/.test(html));assert.match(html,/阻断/)}}
 for(let phase=0;phase<phases.length;phase++)assert(!/undefined/.test(renderPath(defaults,phase)));
 assert.throws(()=>simulatePath({...defaults,scope:'bogus'}));
});

test('same-node unmodeled/blocked paths never assert P2P or NIC absence, TCP primary needs no VF',()=>{
 const pd={...defaults,scope:'same',workload:'pd'};
 const a=renderPath(pd,4);
 assert.match(a,/同机 P\/D · 后端未建模/);
 assert.match(a,/NIC 路径：未证明/);
 assert.match(a,/本机协调未建模/);
 assert.doesNotMatch(a,/外部 NIC：未使用|data-device="local-p2p"/);
 const b=renderPath({...defaults,scope:'same',workload:'pp',peer:false},4);
 assert.match(b,/P2P 未证实/);assert.match(b,/NIC 路径：未证明/);
 const c=renderPath({...defaults,network:'dual',transport:'tcp',device:false},0);
 assert.match(c,/VF 并非 TCP 必要条件/);assert.doesNotMatch(c,/管理 eth0 与 RDMA net1/);
});
