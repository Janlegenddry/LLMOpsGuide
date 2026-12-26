# Guanzhi Library · AIHOT / X 热点
本栏目是 Guanzhi Library 的独立公开事件编辑栏目，参考 KKKKhazix/AIHOT 的编辑与聚簇思想，不复制原站的品牌、榜单、运营数据或摘要。只以公开 X 原帖与原始证据独立撰写，不把其他网站的聚合数据批量公开再分发。

## 每日工作流
1. 搜索过去 24–48 小时公开 X 内容与指定作者的公开动态，用其他公开新闻站仅发现线索。公开 X 页面若无法显示正文，使用 X 官方匿名 oEmbed：`https://publish.twitter.com/oembed?url=<URL-encoded-canonical-X-post>&omit_script=true`。验证返回的作者、正文、时间、状态链接；不要将嵌入 HTML 纳入本站内容。原帖不可读的线索暂不进入记录。不能凭第三方索引声称该帖已验证，不能虚构曝光、点赞或转发。
2. 在官方正文、论文、代码或公开模型入口交叉核验。先排除陈旧、重复、营销或缺乏证据，再判断影响、技术价值和读者相关性。选择少量事件而不是照搬信息流。评级用 confirmed（事实核验）或 attributed（有明确作者的观点）；不把观点当事实。
3. 更新 `src/content/aihot.json`：`scans` 按北京时间日期递增，每天同日期复查更新该项；记录 UTC checkedAt、coverage checked/partial/unavailable、真实覆盖说明。没有结果或来源暂不可达仍保留全部旧 records，更新 scan 状态。每事件使用稳定语义 ID、首次收录北京时间 firstSeen；已有同事件追加已核实的新原帖并更新正文与 verifiedAt，不创建重复事件。一项实际后续里程碑（API/正式权重）可以单独收录。post publishedAt 为 X 雪花 ID 的 UTC 时间戳（`(BigInt(id)>>22n)+1288834974657n` 毫秒），与原帖可见日期核对；同帖仅出现一次。保留规范公开 URL（没有查询参数）和交叉证据链接。不要在卡中嵌入原文大段、图片、追踪脚本或私人信息。相关站内页面由 related 指向有效链接，长报告另在 radar/SOTA，不重复撰写。
4. 热度为最近一次核验时刻的观察值，只计 48 小时内每个独立 X 账号最新原帖，24 小时半衰期。官网/媒体证据不计为 X 讨论量。页面按首次收录日归档；访问受限时不重写旧事件，不宣称全网实时。
5. `npm test && npm run build && npm run aihot:verify && npm run library:verify`；按原有站点授权串行预检、提交、上线后回读 /aihot/ 和 /api/aihot.json，确认实际新记录及原帖链接。SOTA 快讯独立即时推送，不能等日报。只公开用户授权的公有研究，不在 X 发帖/登录/购买。
