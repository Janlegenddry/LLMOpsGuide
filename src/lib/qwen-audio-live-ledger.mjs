// Local teaching fixture, not an implementation of the provider.
export const scenarios=[
 {id:'rounds',title:'两轮后端推理 ≠ 播放完成',events:[['session.updated','ready'],['session.delegation.created','D1'],['response.completed','D1'],['response.completed','D1'],['task.updated:completed','D1'],['audio.delta','A1'],['local.playback.done','A1'],['session.closed','final']]},
 {id:'standby',title:'待机时任务完成，语音才唤醒',events:[['session.updated','ready'],['session.delegation.created','D1'],['session.paused',''],['response.completed','D1'],['task.updated:completed','D1'],['client.commentary.pending','R1'],['session.resumed','speech'],['commentary.appended','R1'],['audio.delta','A1'],['local.playback.done','A1']]},
 {id:'close',title:'待机断开，不等于后端撤销',events:[['session.updated','ready'],['session.delegation.created','D1'],['session.paused',''],['task.updated:completed','D1'],['client.commentary.pending','R1'],['session.closed','final']]},
 {id:'dedup',title:'双通道字幕与重复函数',events:[['session.updated','ready'],['subtitle','E1'],['subtitle','E1'],['subtitle','E2'],['frontend.call','C1'],['frontend.call','C1'],['frontend.call','C2']]},
 {id:'cancel',title:'取消未确认不能报成功',events:[['session.updated','ready'],['session.delegation.created','D1'],['cancel.request','K1'],['cancel.result:unknown','K1'],['cancel.request','K2'],['cancel.result:stopped','K2']]},
 {id:'wrong-cancel',title:'反例：文字说失败却漏 error',events:[['session.updated','ready'],['session.delegation.created','D1'],['cancel.request','K1'],['cancel.result:missing-error','K1']]},
 {id:'transport',title:'控制面 Ready 而媒体仍未就绪',events:[['session.updated','ready'],['local.media.ready','rtc'],['audio.delta','A1'],['local.playback.done','A1']]}
];
export function replay(events,step=events.length) {
 const s={session:'connecting',task:'未开始',rounds:0,playback:'未播放',captions:0,functions:0,pending:0,cancel:'未请求',audioReady:false,closed:false};const captions=new Set(),calls=new Set(),pending=new Set();
 for(const [e,id] of events.slice(0,step)){
  if(s.closed)continue;
  switch(e){
   case 'session.updated':s.session='active';break;
   case 'session.delegation.created':s.task='执行中';break;
   case 'response.completed':s.rounds++;break;
   case 'task.updated:completed':s.task='业务任务完成';break;
   case 'session.paused':s.session='standby';break;
   case 'session.resumed':s.session='active';break;
   case 'client.commentary.pending':pending.add(id);break;
   case 'commentary.appended':pending.delete(id);break;
   case 'audio.delta':s.playback='播放中';break;
   case 'local.playback.done':s.playback='本地播放完成';break;
   case 'subtitle':captions.add(id);break;
   case 'frontend.call':calls.add(id);break;
   case 'cancel.request':s.cancel='等待取消证据';break;
   case 'cancel.result:unknown':s.cancel='未知/失败（应带 error）';break;
   case 'cancel.result:stopped':s.cancel='全部确认停止';break;
   case 'cancel.result:missing-error':s.cancel='错误：漏 error 可能被判全取消';break;
   case 'local.media.ready':s.audioReady=true;break;
   case 'session.closed':s.session='closed';s.closed=true;pending.clear();break;
  }
 }
 s.captions=captions.size;s.functions=calls.size;s.pending=pending.size;return s;
}
export function voiceCost(active,paused,region='beijing'){
 if(![active,paused].every(n=>Number.isFinite(n)&&n>=0)||!['beijing','singapore'].includes(region))return null;
 const r=region==='beijing'?0.000424:0.000650;
 return {total:active*r+paused*r/2,allActive:(active+paused)*r,active,paused};
}
