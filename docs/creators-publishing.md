# AI博主精选：每日巡检与发布
数据源 `src/content/creators.json`；页面 `/creators/`，机器可读 `/api/creators.json`。每天北京时间 11:00 随 AI Infra 巡检更新。新增博主追加 creators 中的稳定 ID、领域与渠道（每个渠道 identity=verified/unverified；verified 必须含公开 accountId、url，身份核验与最新发布列表覆盖分别记录）；修改现有渠道状态和核验证据，不覆盖历史记录。
- 逐渠道确认账号及公开列表，查最近 24–48h；仅收录相关、值得学习的实际发布内容。平台限流或登录要求时记录 partial/unavailable，不绕过、不虚报无新增，不要求日常扫码。昵称不确定则 unverified。
- 每条记录含 id、creatorId、platform、type、date (北京时间)、可核实的 publishedAt (UTC ISO)、title、summary（一句）、why（具体阅读理由，若为播客可加章节）、url（原始链接）、kind (recent/history)、evidence 和 evidenceUrl。可选 guests 记录已确认受访嘉宾，不代替真实发布方。历史内容标 history；已有 recent 随时间移到 history（近期窗口建议 14 日），保留原发布日期。不得伪造时间、完整阅读或播放情况。
- 同一内容跨平台去重，优先原作者链接；不重复收录；来源存档、作者官网、元数据须明确标识，不能说已完整阅读。涉及第三方事实用原始资料核验；只保存摘要和跳转，非原媒体镜像。不存登录 token、跟踪参数等。
- 每日 scans 追加唯一北京时间日期及覆盖说明；同日复查更新当天记录。无新增也如实记录覆盖。新来源域名或参数须先核验其公开用途，再小范围扩展 schema。
- 本地 `npm test && npm run build && npm run creators:verify && npm run library:verify`；推送前检查只包含授权站点改动，等待 CI 与 Pages，实际读取页面/API，必要时比较部署文件。发布成功不等于所有渠道覆盖。

## 不登录的公开补充来源（与指定平台独立记账）

只为已登记且通过身份互链核验的作者维护补充入口；`supplemental: true`、`identity: verified`、稳定 `accountId`。当前支持 `youtube`、`github`、`creator-site`，有公开 Atom 的渠道可设置 `feed`。原指定 B站、知乎、小红书等的 `state` 不受补充入口可读影响；指定平台与补充来源分别统计。无可靠身份绑定不添加，不能把跨平台公开文章写成小红书/知乎新帖。

- `python3 scripts/creator-discovery.py` 仅读取显式登记的公开 YouTube channel Atom 与 GitHub 固定仓库 main Atom，输出近期候选、真实HTTP状态及覆盖范围，不写内容、不自动晋级、不获取字幕/视频、不认证。不跟随新重定向，身份、条目和URL不匹配时停止记录为不可读。该窗口可读不等于完整履历或其他平台已检查。
- YouTube 以频道 canonical ID 和视频 ID、官方 `published` 时间为准；仅核验公开描述时使用 `metadata`，摘要和推荐依据也只限可见节目介绍。未观看/读字幕不得宣称结论。后续若发现同节目其他渠道，保留原主ID与链接、去重而非新增重复卡。
- GitHub Atom 发现的是 commit，非文章发布流。查具体改动和固定正文，排除维护、标题/引用调整及重复内容。实质修订使用 `dateKind: revision`、`revisionAt` UTC ISO 时间、北京时间 `date`，不填 `publishedAt`；原文URL锁定40位提交和具体文件。同一仓库/章节后续revision更新应复用ID，不新增重复章节。原始发布时间未知时保持未知。
- 作者技术站按第一方目录核实，项目课程、合作课件或转写不冒称某位作者独立撰写。只收录对用户学习有具体价值、来源真实的内容；公开feed只是发现线索。当前六个补充入口仍保留原15个指定渠道；历史既有记录不改平台和日期。每日常规巡检完成后合并当天 `scans.date`，分开写原渠道覆盖与补充证据，勿将访问受限描述为未发布。
