# [苦海自动任务][完成] 首页 / 指向新桌面

时间：2026-12-17 12:10 – 12:30（Asia/Shanghai）
总状态：**全部完成并上线**，无跳过、无回滚
分支：`main`，commit `64f05f5`（`d7787a0..64f05f5`），HTTPS 通道推送成功

> **[需你决定] 剩余未决 L2**：是否把 `/desktop` 收进 sitemap。本轮把 `/desktop` 的 canonical 指向了 `/`，从 SEO 角度更建议**不收录**，等你拍板。

## 决定与实现方式

老周拍板执行上轮未决项「是否把 `/` 指向 `/desktop`」。**采用「首页即桌面」而非跳转**：把 `desktop.html` 内容直接落地成 `frontend/index.html`，访问 `/` 无跳转、无闪屏、首页权重完整；旧首页仍由 `/portal` 承担（上轮已另存的 `portal.html` 副本，线上 200）。

| 文件 | 改动 |
|---|---|
| `frontend/index.html` | 由 `desktop.html` 生成（238 行）；title 改「苦海 · 个人起始页」，canonical 改 `https://kuhai.de5.net/`；仍引用 `/desktop.css` 与 `/desktop.js` 绝对路径 |
| `frontend/desktop.html` | 内容不变，仅 canonical 改指 `https://kuhai.de5.net/`，避免与首页重复内容；`/desktop` 仍是完整可用的桌面页 |
| `frontend/nav.html` | 顶部提示改「苦海桌面已设为首页」并指向 `/`；SITE 卡「苦海桌面」改指 `/` |
| `frontend/ai-nav.html` | 3 处 `/desktop` 链接改指 `/`（卡片 / 相关页面 / noscript），FAQ 说明文字保留 |
| `frontend/portal.html` | 「试试新桌面」改「回到新桌面（首页）」、「桌面模式（实验）」改「苦海桌面（首页）」，均指向 `/` |

未改动：`sitemap.xml`（仍 56 URL，`/` 已是 priority 1.0 / daily）、`robots.txt`、`_headers`、`common.js`、后端 `src/`、密钥 / D1 / KV、旧页业务 JS/CSS。`/desktop` 因 canonical 指向 `/`，仍不收录进 sitemap。

> **维护约定（重要）**：`index.html` 与 `desktop.html` 目前只差 title，内容一致。以后改桌面视觉或结构，**两份都要同步改**（或再跑一次以 desktop.html 为源同步 index.html 并保留首页 title/canonical），否则首页与 `/desktop` 会漂移。

## 验收结果

| 项 | 结果 |
|---|---|
| 线上首页内容 | `/` 含 `dk-clock` / `dkFolderGrid` 桌面特征 3 处、canonical 为 `/`、旧门户 `index.css` 引用 0 处；`/portal` 仍是经典首页；`/desktop` canonical 指向 `/` |
| 入口改指 | nav 1 处、ai-nav 6 处含站内链接、portal 1 处，均落地 |
| 本地 CDP | **31/31**：canonical/title、CSS 与脚本执行、时钟日期农历、6 组件、5 AI 胶囊、10 文件夹、Dock 8 图标、noscript、倒计时/日历、木鱼 +1 与 localStorage、换背景、抽屉开/返回、城市与平台切换、桌面/手机无横向溢出与 ≥44px、真实代理请求存在、零第三方 CDN、零 console 报错（本地忽略跨域限制） |
| 线上 CDP | **38/38**：在本地 31 项基础上加验真实数据 —— 热搜 ≥8 条且带真实更新时间、天气具体温度、AQI、外站真实图标 ≥5 且无破图、无降级文案、零 console 报错、真实代理请求 ≥20 条 |
| 旧页回归 | `/ /portal /desktop /desktop-v1 /nav /ai-nav /forum /tools /novel /game /music /admin /login /blog /games /templates /tools/totp` **17/17 200** |
| 后端回归 | `/`、`/api/settings`、`/api/blogs`、`/api/templates` 全 200；`/api/proxy` 白名单目标 200、未授权目标 `host_not_allowed` |
| 既有校验器 | `check_newpages.py` 44 页 0 不合格、`check_games_aggregate.py` 通过、`check-agents.sh` 34 项通过；sitemap 56 URL 且 `/` priority 1.0 |

真实数据能力完整保留：热搜（`uapis.cn` hotboard）、天气（`uapis.cn` weather）、外站图标（`favicon.im`）全部经 `/api/proxy` 白名单代理，线上实测正常；无第三方 CDN 请求（除 CF Pages 平台级 `static.cloudflareinsights.com` beacon 与 `cdn-cgi/rum`）。

## 过程中处理的问题

1. `git pull --rebase` 因本地有未暂存改动被拒（`cannot pull with rebase: You have unstaged changes`）——先 commit 再 push；起点状态确认时已 pull 成功且远端无新提交，push 为 fast-forward，未用 force。
2. 本地 CDP 的 Origin 为 `127.0.0.1:8899`，代理 ACAO 固定 `https://kuhai.de5.net`，本地会出现预期 CORS 报错；本地验收按上轮经验忽略跨域类报错，真实数据统一以线上 CDP 实证。
3. 验收脚本三处误判已修正（非页面问题）：木鱼计数需按相对增量断言（localStorage 会保留）、抽屉事件绑定在 `.dk-folder-box` 而非 `.dk-folder`、代理请求属自家后端而非第三方 CDN，单独统计其存在性。

## 跳过 / 失败 / 回滚

- 跳过：无；失败项：无；未发生回滚。
- **回滚方式**：`git revert 64f05f5` 后推送，`index.html` 立即恢复为经典门户首页，其余入口改回 `/desktop`；`/portal`、`/desktop`、`/desktop-v1` 三份副本始终保留，随时可切回。纯前端改动，无需 `wrangler deploy`。
- 整仓兜底备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-121053.tar.gz`（`box backup`，成品 160MB，自校验 5819 项通过）。

## 起床后人工待办

1. **[需你决定]** 是否把 `/desktop` 收进 sitemap（canonical 已指向 `/`，建议不收）。
2. 真机打开 `https://kuhai.de5.net/` 与手机端实测：时钟、热搜/天气、文件夹抽屉、Dock、4 套壁纸、木鱼/纪念日输入。
3. 沿用：GSC/Bing 提交 56 URL sitemap（首页已换成桌面，可重新提交）、审核模板投稿、`marketing/` 草稿发群、`logs/decision-needed.md` 决定是否关 CF Web Analytics。
