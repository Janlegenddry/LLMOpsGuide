# 如何更新 LLMOpsGuide

日常更新只需要维护 Markdown 文章和 `src/data.ts`。推送到 `main` 后，GitHub Actions 会自动发布网站。

站点名为 Guanzhi Library，领域与内容类型分开。文章可在 `src/data.ts` 中设置 `domain`、`topics`、`keywords`；知识领域在 `src/lib/library-taxonomy.ts` 登记。白皮书使用独立 `src/content/knowledge.json`，接入、授权与文件校验见 [knowledge-navigation.md](docs/knowledge-navigation.md)。未来文件需单独核对可公开范围；尚未提供时保持空数组。

公开动态与解读使用独立的 `src/content/radar.json`，不需要手动加入 `src/data.ts`，动态索引、详情页和搜索会自动生成。格式、幂等规则和自动发布见 [radar-publishing.md](docs/radar-publishing.md)。既有 Markdown 文章继续遵循下文约定。

完整深度解读须按 [完整报告格式](docs/radar-report-format.md) 提供 `report`，不要用短 claims 代替正文。构建后运行 `npm run content:verify` 核对长文、图表和公开 JSON 未丢失；两条发布工作流已包含此检查。

社招岗位使用独立 `src/content/jobs.json`，入口 `/jobs/`；收录、公开范围和核验规则见 [jobs-publishing.md](docs/jobs-publishing.md)。维护时保留来源、核验日期与岗位状态，不公开个人求职信息。

## 1. 拉取最新代码

```bash
git clone git@github.com:Janlegenddry/LLMOpsGuide.git
cd LLMOpsGuide
npm install
```

已经克隆过时：

```bash
git switch main
git pull --ff-only
```

## 2. 新增或修改文章

文章位于 `src/pages/`。按主题选择目录，例如：

```text
src/pages/
├── roadmap/
├── fundamentals/
├── inference/
└── observability/
```

新建 Markdown 文件时使用以下头信息：

```markdown
---
layout: ../../layouts/ArticleLayout.astro
title: 文章标题
description: 一句话说明这篇文章解决什么问题
section: 推理服务
updated: 2026-08-09
status: 持续更新
---

# 文章标题

正文从这里开始。
```

修改旧文章时，记得同步更新 `updated` 日期。

## 3. 把文章加入目录和搜索

编辑 `src/data.ts`：

- 在 `entries` 中增加文章标题、摘要、路径、分类、状态和更新时间。
- 如果文章属于学习主线，再在 `learningPath` 中增加或调整步骤。
- 新分类需要同时增加到 `sections`。

`src/data.ts` 中的文章路径保持以 `/` 开头，不要手动写 `/LLMOpsGuide`；构建时会自动添加站点基础路径。

## 4. 本地检查

```bash
npm run dev
```

浏览器打开终端显示的 `/LLMOpsGuide/` 地址，检查首页目录、文章链接、搜索和深色模式。提交前再运行：

```bash
npm test
npm run build
npm run library:verify
npm run content:verify
npm run jobs:verify
npm run events:verify
npm run aihot:verify
npm run harness:verify
npm run creators:verify
git diff --check
```

构建前后均执行文本编码检查（也可单独运行 `npm run encoding:verify`）。导入 HTML / SVG 时必须显式按 UTF-8 严格解码，再解析文档；不要让解析器猜测编码，也不要在解码前归一化空白。动画节点与场景名称须逐项和原 SVG 对照。检测到乱码会阻断发布。

### 浏览器与证据回归

离线浏览器测试使用真实构建文件和同一份内容记录，不依赖外部站点是否可访问。已有 Playwright 与 Chromium 的环境可运行：

```bash
# 可用项目自己的 Playwright 安装；或使用已安装模块的绝对路径。
PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium \
  node --experimental-strip-types scripts/verify-ui.mjs --output artifacts/verify-ui
# 增加全部白皮书、归档章节与报告的逐页浏览（页面多，需等待完成）。
PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium \
  node --experimental-strip-types scripts/verify-ui.mjs --all --output artifacts/verify-ui-all
```

Chrome/WebGL 环境不可用时应明确哪些交互未实测，不把静态构建通过等同浏览器通过。全量检查输出 observations.json；有失败时核对实际页面与用户旅程，不删除旧的真实反例来制造通过。每日更新保留原始记录，默认合并仅限明确同事件或已确认的历史状态同步；栏目、搜索、未读与已读仍可分别访问。

公开外部证据需另做抽查：优先固定源码/原厂公告、具体制品和许可证；HTTP 200 只说明可达，动态渲染、登录要求、内容身份、版本适用性仍需区分。403/429/超时不能当失效或无新增；真正404/410才调查发布方的精确迁移链接。负载或性能报告必须区分作者实测、本站CPU/教学复验与待真机验证。

## 5. 提交并发布

```bash
git add src README.md CONTRIBUTING.md
git commit -m "docs: add <文章主题>"
git push origin main
```

推送前确认独立工作目录与远端当前提交一致，不覆盖他人未提交修改或强制推送。推送后在仓库的 `Actions` 页面核对本次提交的构建和 Pages 部署均成功；不要仅凭本地构建或队列排队宣称已经上线。实际打开入口、关键新详情页及数据接口，确认新版本可达、主要控件可操作后再交付：

<https://janlegenddry.github.io/LLMOpsGuide/>

## 推荐的内容维护节奏

- 随手记录：先写事实、命令、日志和引用来源，不急着形成结论。
- 每周整理：把零散记录归入知识树，补齐背景、判断过程和适用边界。
- 每月校正：检查过期版本、失效链接和仍处于“计划中”的主题。
- 故障复盘：区分现场事实、代码事实、推断和最终根因，避免把猜测写成结论。
