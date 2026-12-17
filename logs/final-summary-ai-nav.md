# [苦海自动任务][完成] 补 /ai-nav 静态智能助手导航入口

时间：2026-12-17 10:56 – 11:10（Asia/Shanghai）
总状态：**全部完成并上线**，无跳过、无回滚
分支：`main`，commit `216a6e2`（`68000bc..216a6e2`），HTTPS 通道推送成功

> **[需你决定] 沿用未决 L2（本轮未触碰）**：是否把 `/` 指向 `/desktop`、是否把 `/desktop` 收进 sitemap。

## 起因

上一轮按 `desktop-os-v2` 原文复核时发现 `/ai-nav` 返回 404；原文第五步第 5 条为「保留 /ai-nav **或**静态入口」，当时走的是 `/nav` 静态入口，不算缺项。本轮按老周「補」的指示把 `/ai-nav` 补成一个真实可用、可收录的静态入口页。

## 第一步：状态确认与备份

- 已按约定先读项目 `AGENTS.md` / `HANDOFF.md`；`git status` 干净，HEAD `68000bc`，HTTPS `git pull --rebase` 已是最新。
- 改动前整仓备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-105707.tar.gz`（`box backup`，成品 160MB，自校验 5802 项通过）。
- 未改 `common.js`、未动后端 / 密钥 / D1 / KV / 旧页业务逻辑，无需 bump 版本号、无需 `wrangler deploy`。

## 第二步：新增文件

| 文件 | 说明 |
|---|---|
| `frontend/ai-nav.html` | 静态入口页：唯一 title / description / canonical / H1，说明正文 533 字，FAQ 5 条，`<noscript>` 7 个基础链接 |
| `frontend/ai-nav.css` | 仅本页引用，独立 `--an-*` 前缀并沿用 `--sp-*` 配色；`/*` 与 `*/`、花括号配平自检通过 |

**设计取向：零请求纯静态**。不加载外部字体、图标库、脚本资源或真实 favicon；6 张外站卡片 + 6 张站内卡片用本地渐变彩色圆角徽章生成，断网也不破图。与 `/desktop` 那个走 `/api/proxy` 拉真实热搜/天气/图标的动态起始页互补，本页刻意保持轻量、可收藏、可分享、可被搜索引擎收录。

- 外站 6 个全部官方域名，新窗口打开并带 `noopener noreferrer`：豆包、元宝、通义千问、DeepSeek、Kimi、智谱清言（与桌面 `AI` 文件夹一致）。
- 站内 6 个：苦海桌面 / 站点导航 / 工具箱 / 模板广场 / 速查表 / 论坛。
- 无 `fetch`、无 `/api/`、无内联脚本（只引 `/static-pages.js` 做动效初始化）；合规词自检中文禁词零命中，仅品牌名 `DeepSeek` 属必要内容。

## 第三步：入口（3 处 + sitemap）

| 位置 | 改动 |
|---|---|
| `scripts/gen-sitemap.py` | `EXISTING` 加 `/ai-nav`（weekly 0.7），重新生成 `frontend/sitemap.xml` **55 → 56 URL** |
| `frontend/nav.html` | SITE 卡加「智能助手导航」 |
| `frontend/desktop.js` | `AI` 文件夹加一条站内 `L('助手导航', '/ai-nav', …)`（`node --check` 通过） |

`robots.txt` 为 `Allow: /`，无需改动。

## 验收结果

| 项 | 结果 |
|---|---|
| 本地 CDP | **24/24**：title/canonical/H1、12 张卡片、6 外站域名与 rel、6 站内、徽章渐变与 46px、FAQ 5、noscript、说明字数、零内联脚本、资源同源、桌面/手机无横向溢出、手机可点区 ≥44px、禁用脚本后 noscript 仍 7 个可点链接、零第三方请求、零 console 报错 |
| 线上 CDP | **24/24**（同上全部断言；首次因 CSS 首次加载时序 20/24，改为等 CSS 生效后复跑全过） |
| 线上 HTTP | `/ai-nav`、`/ai-nav.html`、`/ai-nav.css` **3/3 200** |
| 入口内容 | sitemap 1 条、`/nav` 1 处、`/desktop.js` 1 处 |
| 旧页回归 | `/ /portal /nav /forum /tools /novel /game /music /admin /login /blog /games /desktop /desktop-v1 /templates /tools/totp` **16/16 200** |
| 既有校验器 | `check_newpages.py` 44 页 0 不合格、`check_games_aggregate.py` 通过、`check-agents.sh` 34 项通过；sitemap XML 合法 56 URL；`desktop.js` / `nav.html` 内联 JS 语法检查通过 |
| 第三方请求 | 0（除 CF Pages 全站注入的 `static.cloudflareinsights.com` beacon 与 `cdn-cgi/rum`，旧页同样有，平台级） |

## 跳过 / 失败 / 回滚

- 跳过：无；失败项：无（线上 CDP 首次时序问题由测试脚本改为等待 CSS 生效解决，页面无需改动）；未发生回滚。
- 未触碰：`common.js`、后端 `src/`、密钥 /.dev.vars、D1/KV 数据、旧页业务 JS/CSS、`_headers`、`automation/`。
- **回滚方式**：`git revert 216a6e2` 后推送（纯新增页 + 3 处入口各 1 行 + sitemap 1 行，回退不影响任何旧页/接口）；整仓兜底备份 `simple_forum_cf-20261217-105707.tar.gz`。

## 起床后人工待办

1. **[需你决定]** 是否把 `/` 指向 `/desktop`；是否把 `/desktop` 收进 sitemap（本轮 56 URL 仍未含 `/desktop`）。
2. 真机点一下 6 个官方外链与 6 个站内卡片，确认新窗口行为与落地页正确。
3. 沿用：GSC/Bing 提交 56 URL sitemap、审核模板投稿、`marketing/` 草稿发群、`logs/decision-needed.md` 决定是否关 CF Web Analytics。
