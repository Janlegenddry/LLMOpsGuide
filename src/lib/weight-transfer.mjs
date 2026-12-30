// Teaching ordinal ledger, not NCCL or model loading.
export function transferCase({n=4,at=2,failure='prepare',policy='header'}={}){
 const k=at-1;if(!Number.isInteger(n)||n<1||at<1||at>n)throw Error('teaching bounds');
 const rows=[];for(let i=0;i<n;i++){const name='W'+i;let src='data sent',dst='data received',hdr=policy==='header'?'1':'—',tone='ok';
 if(failure!=='none'&&i>=k){if(i>k){src='not sent';dst='not received';hdr='—';tone='idle'}else if(failure==='prepare'){src='prepare failed';dst=policy==='header'?'abort before data':'waiting for data';hdr=policy==='header'?'0':'—';tone=policy==='header'?'abort':'bad'}else if(failure==='payload'){src='data collective failed';dst='unknown / blocked';hdr=policy==='header'?'1':'—';tone='bad'}else if(failure==='post'){src='data sent';dst='post hook failed';hdr=policy==='header'?'1':'—';tone='bad'}}rows.push({name,src,dst,hdr,tone})}
 const safe=failure==='none',delivered=safe?n:k+(failure==='post'?1:0),abort=failure==='prepare'&&policy==='header',operations=safe?(policy==='header'?2*n:n):failure==='prepare'?(policy==='header'?2*k+1:k):null;
 return{rows,delivered,operations,verdict:safe?'ready-check':abort?'coordinated-abort':'independent-abort',allowed:false,reason:safe?'全部参数已到达；仍需实际内容、后处理及服务准出。':abort?'健康header阶段双边停止；部分权重禁止Ready。':'通信或收端已异常；不能假定同通道能发送下一header，须独立有界退出。'}
}
export const verdictText={'ready-check':'进入下一道完整性门','coordinated-abort':'显式中止，禁止 Ready','independent-abort':'需独立 abort / 清理'};
