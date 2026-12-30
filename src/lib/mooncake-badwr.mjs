import fixture from './mooncake-badwr-fixture.json' with {type:'json'};
export const {cases,counts}=fixture;
export function owners(c,k){const v=c[k];if(!v)return [];return Array.from({length:c.n},(_,i)=>{const id=c.start+i;return{rank:id,status:v.tracked.includes(id)?'posted':v.failed.includes(id)?'failed':'lost'}})}
