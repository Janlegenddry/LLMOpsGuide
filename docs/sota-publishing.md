# SOTA 模型发布记录

栏目 `/sota/`，公开只读数据 `/api/sota.json`。每次维护仅更新 `src/content/sota.json`，不改既有 radar、jobs、events 数据。用稳定 ID 记录模型版本及事件类型，可区分正式发布、API 上线、开放权重；同一模型同类事件用原记录，同批量化变体合并。事件日期取原始来源，核验日期分开保存。

开放权重的记录必须检查官方模型卡、文件树和许可证。官方 API、申请制权重、可公开下载的权重和开源代码不要混为一谈。只记录已核对的公开来源，不收录私有日志、公司配置或凭证。比较前沿能力时写清任务和评测口径，厂商自测明确归属；部署指南不代表特定卡型已实测。

使用 Node 24 跑 `npm test`、`npm run build`、`npm run library:verify` 和 `git diff --check`。与同仓库其他更新串行；发布前检查远端 main 和 Actions，使用既有部署通道。只有对应 Actions、Pages 及线上页面和 JSON 验证后，才标为上线。私聊通知不等网站发布。
