# SOTA 模型发现与核验

目的：减少组织首屏漏收、历史补录被误当实时发布，以及第三方 API 被误当开放权重的情况。

## 公开目录发现（匿名、只读）

```bash
python3 scripts/sota-discovery.py --limit 30 --pages 1 > observations.json
python3 scripts/sota-discovery.py --author deepseek-ai --author inclusionAI --pages 2
python3 scripts/sota-discovery.py --platform modelscope --limit 30 --pages 2
```

默认模式只读 Hugging Face 的公开模型元数据，默认含阶跃星辰、NVIDIA、Meta Llama、Google 等已核对的官方发布者目录，每家分开按创建时间、最后修改时间倒序查询；默认三路并发，单次 JSON 有大小上限，不下载模型、执行模型代码或使用认证。用原始仓库 ID 合并两个排序的观察，保留创建和修改字段。所有结果仍为 `unverified-candidate`。目录时间不能推导正式发布、最早公开时间、原厂 API、权重可下载或许可证。

`sourceChecks` 分开记录各厂商、排序、HTTP、页数和实际条数。存在下一页却到达页数预算时为 `partial-directory`；请求失败为 `unavailable` 或 `partial-error`，后者保留已成功的页；退出码 2 表示至少一个来源失败，JSON 仍可供后续复核。即使 `complete-directory` 也只意味着该 API 列表没有下一页（ModelScope 模式为已核对不同 ID 数达到报告总数），不表示厂商所有渠道已覆盖。每次发现结果应与上一次成功观察比较，失败不可覆盖上次已知状态。

ModelScope 模式使用其官方 SDK 的匿名只读模型列表搜索接口，记录厂商原始目录顺序和 `reportedTotal`，不假定排序按发布时间；每页记录 `CreatedTime`、`LastUpdatedTime` 的 UTC 观察值。六家默认发布者为 DeepSeek、Tencent-Hunyuan、inclusionAI、ZhipuAI、OpenBMB、moonshotai（名称按平台）。到页预算或不完整全目录时明确标识部分覆盖；总数变化、空页异常、跨厂商记录、重复导致不同 ID 数不符时表示核验不完整。仅接受指定公开 API 的 307/308 规范路径跳转，不提供凭据或 Cookie。两个平台各自保存候选结果，不按同名推定制品等价。

## 厂商事件与制品核验（人工或有证据的任务）

1. 发现候选后，回到原厂发布公告、模型卡、API 更新日志；区分预告、体验、邀请测试、原厂 API 和三方 API。推理引擎 Day-0 支持也只作发现信号。
2. 如声称开放权重，检查厂商明确链接的公开模型树、固定 revision、索引中的所有分片及非零大小、gated/private 状态和许可证。仅建仓、仅配置、社区量化、draft 或占位文件不能替代主权重。不要下载大权重来做日常巡检。
3. ModelScope 等厂商明确链接的平台是独立补充。组织列表不能假设按创建时间排序，需记页数和实际覆盖；相同名称跨平台可能有不同文件大小、revision 和许可附件，不应推定同一制品。
4. 分别记录厂商事件时间、首次发现、最近成功无发现、首次核验、当前制品 revision。缺历史证据不反推开放时刻。同一模型的不同事件分别记录；同一已核实事件多平台去重。
5. 自部署是另一道验收：SGLang/vLLM 版本、硬件、量化、显存、启动、接口完整性和真实负载 SLO。没有实测时标明。来源不可读或证据不足不发开放权重结论。

站点 SOTA 栏的「最近收录事件的核验日期」是内容记录日期，并不是巡检服务健康度或实时源覆盖度。
