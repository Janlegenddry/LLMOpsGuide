# 外部推理动画参考

入口：`/labs/#external-animations`；公开 JSON `/api/animation-references.json`。这是外部视频的学习索引，不是本站原创实验，也不直接镜像音视频。固定作者小红书 ID `633bed72000000001802c0a2`；显示名称应以作者公开主页为准。

- 每天以有效的已有会话只读巡检；不要求用户每天扫码。记录覆盖 `partial`、`checked` 或 `unavailable`，访问失败不等于无新增，更不能删除旧条目。
- `src/content/animation-references.json` 以稳定的 24 位 note ID 去重。`profile` 仅证明作者主页展示了该标题和视频标识；`detail` 代表打开了对应笔记、核验内容，不能据此宣称完整观看。原帖日期未知写 `null`。`learningPrompt` 是原创学习切入点，不能当作者原话。
- 默认“去小红书搜原帖”按原标题生成公开搜索地址，不含登录或分享参数，读者可能需要登录。可确认原帖身份且无敏感参数的官方短分享链接可填写 `shareUrl`（仅 `https://xhslink.com/a/<id>`，实际独立验证其跳转及对应笔记）。未核验的直链不包装为播放入口。
- 数据不包含视频文件、封面热链、cookie、会话凭证或无法确认安全的 xsec 参数。任何将动画直接嵌入或托管的扩展须先核验作者授权、平台允许的嵌入方案及音轨版权，默认仅索引。
- 每日更新合并已有 ID，保留历史；同日 scan 更新而不是重复日期。先 `npm test && npm run build && npm run library:verify`，确认页面筛选和 API 内容，再按现有 GitHub Pages 发布、线上回读。

### 站内原创机制动画（2026-12-27）
用户明确同意参考选题重新创作，不等待原始视频。新增候选先核实标题/作者/稳定 note ID，再使用独立技术文档与原创教学例，扩展 `src/lib/harnessworld-scenes.mjs` 的元数据及 `src/lib/harnessworld-render.mjs` 的独立 SVG 场景。入口由 `ExternalAnimationReferences.astro` 通过 note ID 自动关联；每篇使用 `/labs/harnessworld/<slug>/` 静态路由。不要将标题级核验写成已看原视频，也不要把原创重制称作原视频转载。保留原作者归属及原帖搜索入口，不将模拟格子或播放时钟当生产实测。应包含有因果变化的阶段、可改变结论的对照、播放/暂停/进度/重播、技术来源和清晰结论。验收须实际浏览器查看桌面与手机、可视区域自动播放、对照与逐帧回放、文字对比度及无乱码，构建和 Pages 成功后回读站内页面。已存在的14篇按稳定 ID 去重，新增选题逐步扩展，不用通用占位动图凑数。
