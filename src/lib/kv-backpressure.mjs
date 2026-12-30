import fixture from './kv-backpressure-fixture.json' with {type:'json'};
export const timing=fixture.timing,sweeps=fixture.sweeps,controls=fixture.controls;
export const timingID=r=>r.step+'-'+r.delay;
export const sweepID=r=>r.step+'-'+r.delay+'-'+r.blockBytes;
export const sweepLabel=r=>r.step+'ms poll / '+r.delay+'ms write / '+(r.blockBytes/1048576)+' MiB';
