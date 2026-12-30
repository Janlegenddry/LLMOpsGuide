import fixture from './mamba-hit-fixture.json' with {type:'json'};
export const summary=fixture.summary,cases=fixture.scenarios,walks=fixture.walks;
export const labels={'author-boundary':'cap224 / Mamba chunk64（局部）','draft-boundary':'cap92 / Mamba chunk16（局部）','attention-partial':'cap92 / Attention chunk16','already-aligned':'已对齐128 / 64','not-enough':'已有local80，剩不足1块','explicit-load-cap':'显式max_load_tokens / Attention','storage-short':'CPU只有2块','local-prefix':'GPU已算128 / cap224'};
export function positions(c,k){const r=c[k],size=c.input.chunk;return Array.from({length:Math.min(c.input.count,6)},(_,i)=>({end:(i+1)*size,selected:r.keys.includes(i),past:(i+1)*size>r.cap}))}
