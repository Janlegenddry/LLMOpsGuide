import fixture from './inline-system-fixture.json' with {type:'json'};
export const rows=fixture.rows;
export const labels={kimi:'Kimi K3',ernie:'ERNIE 5.5',ergo:'Ergo',dsv32:'DeepSeek V3.2 native',dsv4:'DeepSeek V4 native',dsv41:'DeepSeek V4.1 native',inkling:'Inkling',inkling2:'Inkling2',named:'V4.1 + explicit chatml', 'named-kimi':'Kimi + explicit chatml', 'jinja-inline':'默认Jinja按顺序渲染','jinja-drops':'默认Jinja仅渲染头消息','jinja-hoists':'默认Jinja先汇总system','python-template':'Python template标记支持','qwen4':'Qwen4 Python encoder'};
export function state(r){return r.inline?'保留位置':'归并到头部'}
