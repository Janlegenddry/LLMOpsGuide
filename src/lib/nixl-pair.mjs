import fixture from './nixl-pair-fixture.json' with {type:'json'};
export const cases=fixture.cases, counts=fixture.counts;
export function ranks(row,version){const v=row[version];return Array.from({length:row.pTP},(_,i)=>({rank:i,allowed:v.handshake.includes(i),selected:v.ranks.includes(i),wrong:!row.sharded&&row.pTP===row.dTP&&v.ranks.includes(i)&&i!==row.rank}))}
export const mapping = v => v.error?'拒绝建立映射':v.ranks.map(x=>'P'+x).join(' + ');
