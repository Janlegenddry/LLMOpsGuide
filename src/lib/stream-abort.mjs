import fixture from './stream-abort-fixture.json' with {type:'json'};
export const cases=fixture.cases,http=fixture.http;
export const label=r=>r.id==='enum-no-ipc'?'503：无IPC（Enum本来存在）':r.id==='reuse-503'?'503：RID已有新请求':r.id==='before-first-503'?'503：首个事件前':r.id==='stop-503'?'stop类型携带503':(r.code===null?'无status':r.code)+' · '+(r.stream?'流式':'非流式');
export const outcome=r=>r.exception?r.exception.type+' / '+(r.exception.code??'400语义'):r.result.chat?.kind==='error_sse'?'显式 SSE error '+r.result.chat.error.code:r.result.chat?'未触发错误分支':'继续普通流程';
