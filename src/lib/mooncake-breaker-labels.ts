/** Chinese event labels for fixed, independently executed source trace. */
export const breakerLabel=(label:string):string=>({
  'master lookup healthy':'Master 查询正常',
  'session setup healthy':'会话建立正常',
  'peer transfer fails':'Peer KV 字节传输失败',
  'master timeout':'Master 查询超时',
  'cooldown: lookup fast-fail':'冷却期：快速跳过远端查询',
  'metadata recovery probe fails':'元数据恢复探针失败',
  'cooldown elapsed: metadata probe':'冷却结束：元数据恢复探针',
  'failed probe re-arms cooldown':'探针失败：重新冷却',
  'retry metadata after cooldown':'冷却结束后重试元数据',
  'session setup only':'只完成会话建立',
  'duplicate session probe blocked':'重复会话探针被拦截',
  'actual byte transfer probe':'实际 KV 字节传输探针',
  'subsequent healthy request':'后续健康请求',
} as Record<string,string>)[label]??label;
