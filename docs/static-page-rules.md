# 静态页新增规则 — traffic-phase1

> 新增于 2026-12-16。以后再加同类页面，照这份规则走，保证不污染现有站点。

## 一、边界

- 只新增文件，不改写现有业务逻辑；确实要加入口链接，遵守最小白名单（首页 /nav 加链接、/tools 加卡片）。
- 不碰 `backend/src/**`、不调用 `/api/*`、不碰 D1 / KV / 密钥。
- 不软链接；所有文件是真实副本。
- 不引入框架、构建链、外部 CDN；第三方库必须放 `frontend/vendor/` 并保留许可。

## 二、新页硬要求

1. **唯一性**：每页有且只有一个 `title`、`description`、`canonical`、`h1`。
2. **无 JS 可读**：关闭 JavaScript 也能看到 300–600 字原创说明 + FAQ 3–5 条。
3. **纯前端**：不请求任何接口，数据/逻辑都在本地浏览器完成。
4. **移动端**：加 viewport，窄屏可用。
5. **内链**：底部链到相关页、`/tools`、`/forum`。
6. **样式隔离**：引用独立的 `static-pages.css`，变量前缀 `--sp-*`；不要在旧板块 CSS 里加规则。
7. **禁词**：对外页面不得出现方案里列出的那批敏感词（见初始任务清单，本文件不复述以免误命中）；
   不得引用受版权保护的角色 / 音乐 / 商标名。校验脚本会把规则文档本身排除在外。

## 三、URL 与文件对应（Pages clean URL）

| 文件 | 线上地址 |
|---|---|
| `frontend/games/daily.html` | `/games/daily` |
| `frontend/tools/json.html` | `/tools/json` |
| `frontend/cheatsheets/linux.html` | `/cheatsheets/linux` |
| `frontend/robots.txt` | `/robots.txt` |
| `frontend/sitemap.xml` | `/sitemap.xml` |

注意：`/games`（新小游戏区，复数）与现有 `/game`（galgame 站，单数）是两个不同路径，不要混。

## 四、发布流程

1. `git pull --rebase`（有未提交改动时先 commit，否则会被拒）。
2. 每任务独立 commit；禁止 force push。
3. push 到分支验证；准备上线时合并到 `main` 再 push。
4. push 后等 60–120 秒，用 `curl -sL` 验收新页 + 旧页回归（见 `scripts/check-pages.sh`）。
5. 坏页不发布或回滚该 commit，不阻塞其他独立页。

## 五、验收清单

- [ ] 禁词检查通过（注意 `canonical`、`main` 里的 "ai" 是误报，用词边界复查）
- [ ] 每页 title/description/canonical/h1 各 1 个
- [ ] 无 `/api/` 调用
- [ ] 无 JS 可读正文 300–600 字
- [ ] 新页 200、旧页全 200
- [ ] sitemap 只列公开页，不含 `/admin`、`/login`

> — 由 WorkBuddy/Hunyuan 于 2026-12-16 建立：traffic-phase1 静态页与 SEO 新增规则
