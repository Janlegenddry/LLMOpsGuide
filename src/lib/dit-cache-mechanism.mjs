// Teaching token counts, not production throughput or model quality.
export function simulateDitCache({mode='joint',step=1,matched=6,block=4,identity=true,prefix=8,target=12}={}){
  if(!['joint','isolated','residual','ar'].includes(mode)||![step,matched,block,prefix,target].every(Number.isInteger)||step<1||matched<0||block<1||prefix<1||target<1) throw new RangeError('invalid input');
  const stable=mode==='isolated'||mode==='ar';
  const hit=stable&&identity?Math.floor(Math.min(prefix,matched)/block)*block:0;
  const prefixQuery=mode==='ar'&&step>1?0:stable&&step===1?prefix-hit:prefix;
  const targetQuery=mode==='ar'?1:target;
  return {mode,step,hit,stable,prefixQuery,targetQuery,kvTokens:mode==='ar'?prefix+step:prefix+target,
    dynamicRewritten:mode==='ar'?0:target,exact:mode!=='residual',residualCandidate:mode==='residual'&&step>1};
}
