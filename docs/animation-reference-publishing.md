# 外部推理动画参考

入口：`/labs/#external-animations`；公开 JSON `/api/animation-references.json`。这是外部视频的学习索引，不是本站原创实验，也不直接镜像音视频。固定作者小红书 ID `633bed72000000001802c0a2`；显示名称应以作者公开主页为准。

- 每天以有效的已有会话只读巡检；不要求用户每天扫码。记录覆盖 `partial`、`checked` 或 `unavailable`，访问失败不等于无新增，更不能删除旧条目。
- `src/content/animation-references.json` 以稳定的 24 位 note ID 去重。`profile` 仅证明作者主页展示了该标题和视频标识；`detail` 代表打开了对应笔记、核验内容，不能据此宣称完整观看。原帖日期未知写 `null`。`learningPrompt` 是原创学习切入点，不能当作者原话。
- 默认“去小红书搜原帖”按原标题生成公开搜索地址，不含登录或分享参数，读者可能需要登录。可确认原帖身份且无敏感参数的官方短分享链接可填写 `shareUrl`（仅 `https://xhslink.com/a/<id>`，实际独立验证其跳转及对应笔记）。未核验的直链不包装为播放入口。
- 数据不包含视频文件、封面热链、cookie、会话凭证或无法确认安全的 xsec 参数。任何将动画直接嵌入或托管的扩展须先核验作者授权、平台允许的嵌入方案及音轨版权，默认仅索引。
- 每日更新合并已有 ID，保留历史；同日 scan 更新而不是重复日期。先 `npm test && npm run build && npm run library:verify`，确认页面筛选和 API 内容，再按现有 GitHub Pages 发布、线上回读。
