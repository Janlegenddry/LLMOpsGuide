export const lanes=['cuda','ascend','hy4-old','hy4-rfc'];
export function restartFrame(lane='ascend',owner=true,match=true,fallback=false){
 if(!lanes.includes(lane))throw new RangeError('unknown lane');
 const basic=!owner||!match;
 const reason=!owner?'独立owner不可用':!match?'cache key / generation不匹配':'owner及声明匹配';
 if(lane==='hy4-old')return{status:'not-reopen',title:'旧名称不能重开',detail:'原 worker group 已全部退出；当前代码组内attach后unlink名称，不应视为可被新组发现。',reason:'已映射者与新按名打开不同',candidate:false};
 if(basic)return{status:fallback?'fallback':'reject',title:fallback?'回到独立冷加载验证':'严格条件拒绝',detail:lane==='cuda'?'上游loader缺失或key不符时按fallback策略处理。':'RFC教学决策：不能在失配或缺owner时跳过权重物化；实际策略尚待实现。',reason,candidate:false};
 if(lane==='cuda')return{status:'eligible',title:'可尝试导入同一weight storage',detail:'已合并上游CUDA/HIP机制，仍需真实import、view/alias、内存预算、Ready与有效输出；不证明当前镜像支持。',reason,candidate:true};
 if(lane==='ascend')return{status:'unknown',title:'NPU VMM生命周期尚未证明',detail:'新producer退出后是否还能跨context真实导入是RFC核心问题；先做字节、非零offset、最后引用退场测试。',reason,candidate:false};
 return{status:'proposal',title:'完整generation + lease仍待实现和验证',detail:'HY4 RFC要求独立CPU owner、多rank完整同代、TP/shape/dtype/scale匹配及部分失败清理。普通POSIX示例不证明真实数据路径。',reason,candidate:false};
}
