import fixture from './warm-cache-fixture.json' with {type:'json'};
export const rows=fixture.rows;
export const cases={
 all503:['全部HTTP503','0/2可用','旧版先进入空E2E percentile，候选先报请求失败。无延迟样本。'],
 mixed:['1成功 + 1 HTTP503','1/2完成','结果只包含成功请求的延迟；仍要保留总请求数与失败。'],
 'all-ok':['两条正常SSE','2/2完成','每条只1 token，TPOT/ITL没有样本；0是fallback，不是0ms真实生成时延。'],
 'done-only':['仅[DONE]无文本','无有效输出','候选仍将HTTP200的正常EOF路径标success；2/2但output=0、TTFT=0。'],
 'no-done':['合法文本但未发[DONE]','终态证据缺失','服务端正常关闭HTTP流但没有DONE，client仍标success；不能证明完整终态。'],
 malformed:['无法解析的JSON','0/2可用','client把JSON异常标failure，候选报告全失败；不是延迟值。'],
 warmup503:['warmup HTTP503','业务批次未发','warm_shared_prefix单独失败，尚未开始2条正式benchmark请求。'],
 'warmup-done-only':['warmup仅[DONE]','预热证据不足','warmup凭client success继续送两个正式请求，不代表真实KV预热成功。']
};
export function summarize(x){if(x.result!=='metrics')return {state:x.result,completion:'—',tokens:'—',ttft:'无报告',tpot:'无报告'};return{state:'产生指标',completion:x.completed+'/'+x.total,tokens:String(x.output),ttft:x.ttftZero?'0（无首有效文本）':'非零观测',tpot:x.tpotZero?'0（缺样本）':'非零观测'}}
