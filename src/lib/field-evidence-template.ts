import type { FieldPath } from './field-guide';
/** Generate a public, blank recording template from the route's actual evidence and decisions.
 * Do not seed it with sample quiz measurements, author claims or production data. */
export function fieldEvidenceTemplate(path:FieldPath):string {
  const lines=[
    `# 排障证据记录｜${path.symptom}`,
    '',
    `路线：${path.id}｜${path.question}`,
    '（公共学习模板；仅在授权环境填写。以下内容不是已验证的生产结果或执行 SOP。）',
    '',
    '## 1. 现场范围（均待填写）',
    '- 脱敏请求 ID / attempt / 关联 Trace（如适用）：____',
    '- 记录时间窗 + 时区、时钟口径：____',
    '- 模型 / 权重修订、引擎版本 / 镜像摘要、配置世代：____',
    '- 硬件类型 / 卡数、节点 / rank、TP / PP / DP（如适用）：____',
    '- 流量形态 / 并发 / 输入输出长度 / 暖冷状态：____',
    '- 终态（成功 / 正常长度终止 / 错误 / 超时 / EOF / 未确认；按协议判定）：____',
    '- 对照样本 / 基线版本 / 可比条件：____',
    '',
    '## 2. 证据记录',
    `首要观察：${path.first}`,
    '',
  ];
  for(const [index,e] of path.evidence.entries())lines.push(
    `### E${index+1} · ${e.name}`,
    `核对项：${e.look}`,
    '- 实际观察（值 / 时间 / 单位 / 原始记录定位）：____',
    '- 来源与采集口径 / 样本数 / 对照条件：____',
    '- 状态（已证实 / 相矛盾 / 待验证）：____',
    '- 缺失或待验证、如何补证：____',
    '',
  );
  lines.push('## 3. 分支判断（候选条件，不代表已经发生）','');
  for(const [index,branch] of path.branches.entries())lines.push(
    `### B${index+1} · ${branch.condition}`,
    `若证据匹配时的下一步：${branch.next}`,
    '- 是否匹配（是 / 否 / 证据不足）：____',
    '- 支持 / 反驳证据编号及仍待验证的假设：____',
    '',
  );
  lines.push(
    '## 4. 当前判断与后续（先证据，再行动）',
    '- 当前确认的事实 / 尚不能确认的根因：____',
    '- 下一步最小验证（匹配基线、负控、验收口径）：____',
    '- 拟议动作 / 影响范围 / 负责人和必要审批：____',
    '- 停止 / 撤回触发条件与回退基线：____',
    '- 验证结果 / 回撤后复核 / 未完成后续：____',
    '',
    `证据边界：${path.boundary}`,
    '请勿在模板或共享记录中粘贴密钥、原始用户内容等敏感数据；仅保留授权范围内的脱敏关联信息。',
    '',
  );
  return lines.join('\n');
}
