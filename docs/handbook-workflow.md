# Guanzhi Library · 手册化内容工作流

站点保留既有 URL、JSON/API/RSS、报告九章节、原图与证据口径。新增内容继续使用原始结构化内容导入；不要在导入过程中把模型名、测试数字、来源或适用版本改成教学假设。

## 文章如何组织

- 首页与目录以真实现场问题作为入口。目录、SOTA、活动与岗位是信息检索任务，不添加伪造的流程动画。
- 完整报告首屏使用原记录的问题、摘要以及第一个机制图的实际边；每张后续机制图均保留原图和原始关系，完整主题拓扑默认在可见时循环讲解：节点图标按 KV、计算、控制、权重与传输等语义显示，路径、当前关系、已讲解节点和未选择分支联动；可切换有向路径、拖动、暂停、单步与重播。**关系播放不是运行时 Trace，不表示真实调用顺序与耗时**。有循环或分支时不得按边数组推断唯一时序。显式条件使用经核对的专题路径，其他图按真实边构造连续阅读路径，不将独立依赖误画为执行时序。数值图按原始单位动画化，时间轴只用于明确有时间证据的算例。
- 事实、作者测试、推导、待验证仍使用原证据标签。实验及验收围绕原报告的真实条件；只有存在可复算依据才添加数值、状态判定或真实时序。新增专题分支必须明确版本与边界。
- 文档脚本关闭时原始关系列表和正文可读；减少动效时保留手动操作。

## 独立教学手册

`handbook-src/pd-handoff.body.html` 是 P/D 教学算例的源正文，生成后的完整 HTML 在 `public/handbooks/pd-handoff/index.html`。它无需运行时依赖，既可独立阅读也从全站入口访问。站点 CI 直接使用已生成文件，不依赖个人机器技能目录。

如需编辑手册，在拥有 yuque-handbook 技能的环境：

```sh
python3 "$HOME/.codex/skills/yuque-handbook/scripts/handbook.py" build handbook-src/pd-handoff.body.html public/handbooks/pd-handoff/index.html --title "KV 已经传完，为什么 Decode 还没接管？ · Guanzhi Library"
python3 "$HOME/.codex/skills/yuque-handbook/scripts/handbook.py" check public/handbooks/pd-handoff/index.html
```

按 yuque-handbook-eval 的量表用离线桌面浏览器对正常、临界、异常、暂停、回退、重播、参数编辑、无脚本与减少动画行为做检查。测试计划在 `handbook-src/pd-handoff.steps.json`，应使用新工作目录保留原始 observations 与截图。报告注明未执行的读者盲测、真实 GPU 验证与抽样范围；不从断言通过比例推导质量分。

原有 `npm test` / `npm run build` / `npm run content:verify` / `npm run library:verify` / `npm run jobs:verify` / `npm run events:verify` 均继续执行。content:verify 另外逐篇核验机制播放器和关系数，确保没有遗漏旧图或原始边。
