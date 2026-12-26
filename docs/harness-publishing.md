# Harness 工程 · 实践库维护

`/harness/` 汇集可复用 Agent 工程方法；`/api/harness.json` 是公开数据与判重入口。每日巡检与主动沉淀使用同一目录。不是资讯流，不追求每日强行新增。

- `src/content/harness.json`：`{schemaVersion:1,records:[...]}`，每条使用稳定语义 ID；category 为 skills / prompt / evaluation / animation / workflow；origin 为 practice（本站或已确认实践）/ reference（公开来源）/ hypothesis（待验证）。
- 必填 title、summary、problem、steps、validation、counterexample、boundary、template、sources（公开 HTTPS label/url）、date、updatedAt、visibility:public、containsPrivateData:false。先核验证据，区分原作者经验、本站验证、建议实验；不把建议写成实测，不公开私聊、内部技能正文、企业生产日志或凭证。Prompt 用原创可迁移版本，不大段复制原文。
- 同一个经验沿用 ID 和首次 date；有实质改进更新 updatedAt 及证据。新条目的标题需不同，反例和验收需具体。无新增不发布。
- 授权自动发布通道：从已经有授权的本地 GitHub CLI 身份调用 `publish-harness.yml`。把 JSON 作为结构化输入文件，不把记录拼进 shell。先检查远端同栏目及 Actions，遵守仓库串行发布。示例：

```sh
node scripts/import-harness.mjs payload.json --dry-run
python3 -c 'import json,sys; print(json.dumps({"payload":open(sys.argv[1],encoding="utf-8").read()}))' payload.json | gh workflow run publish-harness.yml --repo Janlegenddry/LLMOpsGuide --ref main --json
```

- 工作流只允许写入 `src/content/harness.json`，与其他 Pages 工作流串行；实际运行 unit/build/content/knowledge/频道/导航验收后提交并发布。回读 Actions、Pages、在线 API 与卡片锚点；仅 dispatch 成功不算上线。重复相同 payload 为 no-op。离线或无法发布时保留待发布 payload 和明确阻塞。
