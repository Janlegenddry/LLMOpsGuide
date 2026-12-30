// Symbolic teaching key inputs only. No real UUID, media bytes, hashing, network or cache access.
export const uuidModes=['same','distinct','omitted'];
export const mediaModes=['same','different','absent'];
export const factorModes=['same','relevant','irrelevant'];
export function mmIdentity({frontend='python',binding='off',uuid='same',media='same',factor='same'}={}){
 if(!['python','rust'].includes(frontend)||!['default','off','on'].includes(binding)||!uuidModes.includes(uuid)||!mediaModes.includes(media)||!factorModes.includes(factor))throw Error('invalid teaching inputs');
 if(frontend==='rust'&&binding!=='default')return{result:'unsupported',first:null,second:null,reason:'候选 Rust frontend 不实现显式 flag，启动拒绝'};
 if(frontend==='rust')return{result:'unknown',first:null,second:null,reason:'Rust 默认路径不在 Python 控制流复验范围'};
 if(uuid==='omitted'&&media==='absent')return{result:'insufficient',first:null,second:null,reason:'无媒体也无身份，非本教学的合法输入'};
 function key(second){
  const uid=uuid==='omitted'?null:second&&uuid==='distinct'?'ID-B':'ID-A';
  const item=second?(media==='absent'?null:media==='different'?'媒体 B':'媒体 A'):'媒体 A';
  const opt=second&&factor==='relevant'?'相关参数 B':'无相关变化';
  const has=opt!=='无相关变化';
  if(binding==='on'&&uid!==null){if(item===null)return{kind:'reject',parts:[],item,uid,opt};return{kind:'bound',parts:['uuid: digest','model',uid,item,...(has?[opt]:[])],item,uid,opt};}
  if(uid===null||has)return{kind:'content',parts:['content: digest','model',uid??item,...(has?[opt]:[])],item,uid,opt};
  return{kind:'uuid',parts:['uuid: ID',uid],item,uid,opt};
 }
 const first=key(false),second=key(true);
 if(second.kind==='reject')return{result:'reject',first,second,reason:'候选内容绑定要求提供媒体对象，方法级验证拒绝'};
 const same=JSON.stringify(first.parts)===JSON.stringify(second.parts);
 return{first,second,result:same?'same-key':'distinct-key',reason:same?'符号身份相同，不证明缓存命中、内容归属或授权':'符号身份不同，仍需独立检查缓存、媒体归属和完整输出'};
}
