export function scoreGate({score='nan',stream=false,ask=true,batch=false,strict=false}={}){
 if(!['finite','positive','zero','nan','posinf','neginf','none','absent'].includes(score))throw new RangeError('score');
 const bad=['nan','posinf','neginf','none'].includes(score),absent=score==='absent';
 const reject=ask&&(strict?(bad||absent||score==='positive'):(!stream&&bad));
 const observed=!strict&&((!stream&&!absent)||(absent&&!stream&&ask&&!batch)||(stream&&ask&&bad&&!batch));
 const serialized=reject?'error':bad?'null':absent?'missing':score==='finite'?'-0.5':score==='positive'?'0.4':'0';
 return {reject,status:reject?(stream?'SSE error (teaching)':'500'):'200',serialized,observed,strict,trainingUsable:ask&&!bad&&!absent&&score!=='positive'&&!reject,wholeBatch:batch&&reject};
}
