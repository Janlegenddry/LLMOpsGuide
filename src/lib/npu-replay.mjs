// Independent teaching predicates reconstructed from public candidate diff; no NPU.
export function replayCase({bs=4,raw=1,mode='TARGET_VERIFY',draft=2,cpu=false,plain=true,quant=false,multi=true,wrapperNeeds=false,dtype='fp16',dsa=false}={}){
 if(raw<0||raw>bs||bs<1)throw Error('teaching bounds');
 const stride=mode==='TARGET_VERIFY'?draft:1,padding=bs-raw,oldPad=cpu?padding:0;
 const offsets=p=>Array.from({length:bs+1},(_,i)=>Math.min(i,bs-p)*stride);
 const slots=p=>Array.from({length:bs},(_,i)=>i<bs-p?(i+1)*10:0);
 const oldOffsets=offsets(oldPad),newOffsets=offsets(padding);
 const lengths=o=>o.slice(1).map((x,i)=>x-o[i]);
 const oldDispatch=multi&&!cpu?'error':multi||(!quant&&wrapperNeeds&&!dsa)?'host-update':'direct-replay';
 const useDevice=plain||quant,newDispatch=multi&&!cpu&&!useDevice?'error':multi&&!useDevice||!useDevice&&wrapperNeeds&&!dsa?'host-update':'direct-replay';
 return{padding,oldOffsets,newOffsets,oldLengths:lengths(oldOffsets),newLengths:lengths(newOffsets),oldSlots:slots(oldPad),newSlots:slots(padding),oldActive:bs-oldPad,newActive:raw,oldDispatch,newDispatch,oldDtype:!useDevice?'不适用':raw===0?'bf16':quant?'bf16':dtype,newDtype:!useDevice?'不适用':quant?'bf16':dtype,empty:raw===0}
}
