import fixture from './evodp-fixture.json' with {type:'json'};
export const sweeps=fixture.sweeps,ledger=fixture.ledger;
export const pct=x=>(100*x).toFixed(1)+'%';
export const ms=x=>(x/1e6).toFixed(1)+' ms';
export const label=r=>r.ID.startsWith('mix-')?'seed '+r.Seed+' · '+r.Arrival+' req/s · Zipf '+r.Zipf:r.ID.startsWith('telemetry')?'遥测周期 '+r.TelemetryMs+'ms':r.ID.startsWith('k-')?'偏好 rank K='+r.K:'spill + head protection '+r.SpillMs+'ms';
export const ledgerLabels={'no-ack':'未确认、未过期','ack':'A确认实际用量80','expire':'10s租约过期但前请求仍假定存活','stale-block':'过期且陈旧快照阻断','completion':'真实完成并释放','foreign-ack':'B错误声明计入A请求'};
