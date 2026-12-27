# AI博主精选：每日巡检与发布
数据源 `src/content/creators.json`；页面 `/creators/`，机器可读 `/api/creators.json`。每天北京时间 11:00 随 AI Infra 巡检更新。新增博主追加 creators 中的稳定 ID、领域与渠道（每个渠道 identity=verified/unverified；verified 必须含公开 accountId、url，身份核验与最新发布列表覆盖分别记录）；修改现有渠道状态和核验证据，不覆盖历史记录。
- 逐渠道确认账号及公开列表，查最近 24–48h；仅收录相关、值得学习的实际发布内容。平台限流或登录要求时记录 partial/unavailable，不绕过、不虚报无新增，不要求日常扫码。昵称不确定则 unverified。
- 每条记录含 id、creatorId、platform、type、date (北京时间)、可核实的 publishedAt (UTC ISO)、title、summary（一句）、why（具体阅读理由，若为播客可加章节）、url（原始链接）、kind (recent/history)、evidence 和 evidenceUrl。可选 guests 记录已确认受访嘉宾，不代替真实发布方。历史内容标 history；已有 recent 随时间移到 history（近期窗口建议 14 日），保留原发布日期。不得伪造时间、完整阅读或播放情况。
- 同一内容跨平台去重，优先原作者链接；不重复收录；来源存档、作者官网、元数据须明确标识，不能说已完整阅读。涉及第三方事实用原始资料核验；只保存摘要和跳转，非原媒体镜像。不存登录 token、跟踪参数等。
- 每日 scans 追加唯一北京时间日期及覆盖说明；同日复查更新当天记录。无新增也如实记录覆盖。新来源域名或参数须先核验其公开用途，再小范围扩展 schema。
- 本地 `npm test && npm run build && npm run creators:verify && npm run library:verify`；推送前检查只包含授权站点改动，等待 CI 与 Pages，实际读取页面/API，必要时比较部署文件。发布成功不等于所有渠道覆盖。
