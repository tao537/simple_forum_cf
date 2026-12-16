# DSH → WorkBody 任务卡模板

> 调度方（DeepSeek Harness）填写。每次指派一份，放入 `logs/auto/` 或交接目录。

```
任务编号：AUTO-YYYYMMDD-NN
发起时间：
发起方：DeepSeek Harness（DSH）
执行方：WorkBody（WorkBuddy）

任务类型：（只读巡检 / 草稿产出 / 结果复核）
目标：
  - （例如：执行 scripts/auto-check.mjs 并回报异常 URL）
  - （例如：在 auto/YYYY-MM 分支整理某页 SEO 文案草稿）

允许动作：
  - 只读访问线上 URL
  - 新建 logs/auto/YYYY-MM-DD.md
  - 在 auto/YYYY-MM 分支写草稿（不合并、不发布）

禁止动作（红线）：
  - push 到 main / wrangler deploy / force push
  - 改 .dev.vars / automation/config.json / ~/.ssh
  - 删文件 / 清 D1 / 清 KV / 改 CORS 或权限
  - 无上限调 API / 处理敏感资源

重试策略：失败最多重试 1 次，仍失败即停止并记录
预期产物：
  - logs/auto/YYYY-MM-DD.md
  - 待人工确认清单
```

> 注意：DSH 不指挥 WorkBody 做任何发布或改数据动作；需要人工决定的事项写进待确认清单，等老周回来处理。
