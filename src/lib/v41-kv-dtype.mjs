// Narrow teaching model of two pinned config guards, not support matrix.
export const v41Devices=['A2','A3','A5','other'];
export const v41Dtypes=['auto','bfloat16','int8','fp8','int8_swa_bf16','turboquant_4bit_nc'];
export function v41Gate(v41,device,dtype,pp,dcp,transfer){
 if(typeof v41!=='boolean'||!v41Devices.includes(device)||!v41Dtypes.includes(dtype)||![1,2].includes(pp)||![1,2].includes(dcp)||typeof transfer!=='boolean')throw new TypeError('invalid guard inputs');
 const mixed=dtype==='int8_swa_bf16',global=['int8','fp8'].includes(dtype),cap=['A3','A5'].includes(device);
 let status='passes-two',reason='未触发这两个静态拒绝；其他validator及真实运行仍需验证。';
 if(mixed&&(!v41||!['A2','A3'].includes(device)||pp!==1||dcp!==1||transfer)){status='mixed-reject';reason=!v41?'混合格式要求DeepSeek-V4.1。':!['A2','A3'].includes(device)?'混合格式要求A2或A3。':'混合格式要求PP=1、DCP=1且关闭KV传输。';}
 else if(v41&&global&&!cap){status='global-reject';reason='无对应量化能力的DSA路径仍有FP16/BF16-only算子，候选拒绝global '+dtype+'。'}
 else if(v41&&global&&cap){status='bypass';reason='对应hardware capability绕过新增guard；其专用路径、算子及后续验证仍未知。'}
 return {status,reason,planes:mixed?['INT8 + FP32 scale / 64','BF16','BF16','需核验实际NoPE路径']:global?[dtype.toUpperCase()+' 请求',dtype.toUpperCase()+' 请求',dtype.toUpperCase()+' 请求',dtype.toUpperCase()+' 请求']:['按实际模型/后端','按实际模型/后端','按实际模型/后端','按实际模型/后端'],mixed,verified:false};
}
