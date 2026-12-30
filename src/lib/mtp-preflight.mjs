import{metadata}from'./mtp-preflight-data.mjs';
export const layouts=Object.keys(metadata);
export function gate({layout='indexed_without',method='mtp',modelType='qwen3_5_mtp',format='auto'}={}){
 if(!layouts.includes(layout)||!['mtp','qwen3_5_mtp','dspark','draft_model'].includes(method)||!['qwen3_5_mtp','qwen3_5_text','deepseek_mtp'].includes(modelType)||!['auto','dummy'].includes(format))throw new RangeError('bad config');
 const matched=format!=='dummy'&&(method==='qwen3_5_mtp'||(method==='mtp'&&modelType==='qwen3_5_mtp'));
 const raw=metadata[layout],result=matched?raw.value:null,decision=!matched?'skip':result===false?'reject':result===true?'continue':'defer';
 return {matched,result,decision,headerOpens:matched?raw.headerOpens:0,indexOnly:matched&&layout.startsWith('index'),falseConfidence:matched&&['indexed_with','index_false_with_actual_mtp','index_bad_but_actual_mtp','bad_first_then_mtp','mtp_first_then_bad'].includes(layout),fullArtifactVerified:false};
}
