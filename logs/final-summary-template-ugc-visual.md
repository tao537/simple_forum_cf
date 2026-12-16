# [苦海自动任务][完成] 模板投稿与发布最小闭环 + 新页体系视觉动效

时间：2026-12-17 00:18 – 00:5x（Asia/Shanghai）
总状态：**全部完成**（P0 全部落地并上线，无跳过、无回滚）
分支：`feat/template-ugc-visual` → 合并 `main` 并推送；后端单独 deploy
未决 L2：**无**

## 提交与发布记录

| 提交 | 内容 |
|---|---|
| `1defa21` | 后端单独 commit：D1 migration、`template-submissions.ts`、index.ts 挂载、旧模板中心两处分发、40 项冒烟脚本 |
| `e343402` | 前端单独 commit：4 个 UGC 页、admin 审核标签、入口、sitemap、暖白视觉与动效、static-pages.js |
| `ca37612` | 合并分支到 main |
| `003bbb2` | 视觉修复：games-portal.css 注释结束符、39 页 icon、按钮高度 |
| `1f81fbd` | 修复合并到 main |

- 后端：`cd backend && npx wrangler deploy --minify`（Version `30faa2b2-e841-48aa-a28c-1f3b2bc8422a`）
- D1：`npx wrangler d1 execute forum-db --remote --file=migrate-template-submissions.sql`（15 张表，3 个索引，只加不删）
- 前端：Pages 自动发布，逐文件延迟约 1–2 分钟，重试即 200
- 备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-003845.tar.gz`（158 MB，自校验 5541 项）

---

## 一、完成项

### 后端
- 新增 D1 表 `template_submissions`（字段与需求一致）+ 索引 `status` / `user_id` / `created_at`；migration 幂等、只加表不删数据。
- 新增 `backend/src/modules/template-submissions.ts`，`index.ts` 加一行挂载；**旧模板中心零破坏**：
  - `templates.ts` 的 `GET /api/templates` 在无 `scope` 时 `next()` 交给 UGC 列表；带 `scope` 时保持原「站长写作模板」行为。
  - `GET /api/admin/templates` 在有 `status` 时 `next()` 交给 UGC 审核列表；无 `status` 时保持原模板中心管理行为。
  - 已验证 Hono 跨 `app.route` 的 `next()` 分发可行（本地最小复现 + 线上实测）。
- 8 个 API 全部实现：公开列表/详情、投稿、改稿、删除、我的提交、管理员列表/审核。
- 安全：正文入库前拒绝 `<script` / `javascript:` / `on*=` / `<iframe` / `<style` 等痕迹；只存纯文本；前端 `escapeHtml` + 白名单 Markdown 渲染；不存自定义 HTML/CSS/JS；不自动发帖；审核动作给作者一条站内通知（失败不阻断）；不改 CORS、不新增密钥、不碰 posts/users/admin 业务逻辑。
- 分类白名单 6 项；长度限制（标题 80 / 分类 20 / 简介 200 / 正文 8000 / 备注 200）；每用户每天 5 条。
- `tsc --noEmit` 诊断 **78 → 78**（零新增）；`wrangler deploy --dry-run` 打包 133 KiB 通过。

### 前端
- 4 个 UGC 页 + `templates.css`（`--tp-*` 暖白）+ `static-pages.js`（仅新页引用，不改 `common.js`）。
- admin 新增「🗂️ 模板审核」标签页：pending/approved/rejected/全部筛选、备注输入、通过/拒绝/下架；**现有标签页逻辑未改**，只加一条 TABS 项与一条 switchTab 分支。
- 首页与导航加 `/templates` 入口；sitemap 加 `/templates`，并排除 `/templates/submit`、`/templates/my`、`/templates/item`（登录页与动态详情不批量进 sitemap）；现 54 个 URL。
- 视觉动效（只改新页体系）：暖米白 `#f7f3ea` / 白卡 `#fff` + `#e6dccb` 边框 / 正文 `#2b2620` / 次级 `#6f665c` / 主强调 `#b4532a`；按钮 44px、hover 轻抬、active 下沉 scale(.98)、focus-visible 描边、80–140ms 过渡；复制按钮「已复制 ✓」+ 短暂变绿 1.2s 恢复（aria-live）；结果淡入上滑、错误轻抖、列表错开淡入；游戏门户点击缩放高亮、iframe 圆角边框、全屏按钮按压；Toast 滑入自动消失；全部尊重 `prefers-reduced-motion`，只用 transform/opacity，不引外部字体/CDN/动画库，不删不藏 SEO 文本，不阻塞操作。
- 44 个既有新页注入 `static-pages.js` 引用；39 页补 `<link rel="icon" href="data:,">`；`pagegen.py` 同步带上这两行（后续生成页自动继承）。

---

## 二、新增 URL

| URL | 说明 |
|---|---|
| `/templates` | 模板广场（列表 / 分类筛选 / 空态 / 提交与我的人口），只展示 approved |
| `/templates/submit` | 投稿表单（需登录，支持 `?edit=ID` 改稿） |
| `/templates/my` | 我的提交（状态徽章、编辑、删除） |
| `/templates/item?id=N` | 详情（静态可读说明 + 动态正文；pending 仅作者/管理员并提示状态） |
| `/templates.css` | 模板 UGC 独立样式 |
| `/static-pages.js` | 新页体系公共脚本 |
| `/admin#tplreview` | 后台「模板审核」标签页 |

> 说明：需求写的是 `/templates/item/:id`。Cloudflare Pages 是纯静态托管、无路由重写，用 `/templates/item?id=N` 承载动态编号（与站内 `/post.html?id=` 惯例一致），详情不批量进 sitemap，无死链。

### API

| 方法 | 路径 | 权限 |
|---|---|---|
| GET | `/api/templates?category=&page=&size=` | 公开，仅 approved |
| GET | `/api/templates/:id` | approved 公开；pending/rejected 仅作者/管理员 |
| POST | `/api/templates` | 登录，pending |
| PUT | `/api/templates/:id` | 作者，仅 pending/rejected，改后回 pending |
| DELETE | `/api/templates/:id` | 作者/管理员 |
| GET | `/api/templates/my` | 登录 |
| GET | `/api/admin/templates?status=` | 管理员 |
| PATCH | `/api/admin/templates/:id` | 管理员，approve/reject + note，只改状态 |

---

## 三、API 验收结果

**本地完整闭环冒烟**（`scripts/smoke-template-api.mjs`，本地 wrangler dev + 本地 D1 + 真实 Hono 路由）：**40 项通过 / 0 失败**
- 未登录提交 401；未登录/普通用户访问 admin 接口 403；普通用户 PATCH 403
- 提交成功 pending；分类白名单外 400；`<script>` / `javascript:` / `onload=` 均 400
- 我的提交含 pending；公开列表不含 pending；未登录看 pending 详情 404；作者可见
- 作者改稿回 pending 且标题生效；他人改稿 403
- 管理员通过 → 公开列表可见、未登录详情可读、内容未被审核动作改动、已通过不能再改（409）
- 管理员拒绝/下架 → 公开列表不含、未登录 404、作者仍可见
- 其它普通用户删除 403；作者删除 200；删除后 404
- 每日 5 条上限：连续 5 条成功、第 6 条 429
- 旧接口回归：`/api/templates?scope=post`、`/api/admin/templates`（模板中心）、`/api/blogs`、`/api/posts`、`/api/settings`、`/`

**线上断言**
- `POST /api/templates`（未登录）→ 401；`GET /api/admin/templates?status=pending`（未登录）→ 403
- `GET /api/templates` → 200 `{rows:[],page:1,size:12,total:0}`（线上暂无 approved 投稿）
- `GET /api/templates?scope=post` → 200 旧模板中心数据（不回归）
- `/api/blogs` `/api/posts` `/api/settings` `/api/notifications/unread` → 200/401 正常
- D1 表与 3 个索引已在线上 `sqlite_master` 核实

**浏览器实证**（Edge CDP，手机模拟 390×844 dpr2，禁缓存、严格模式）
- 6 页 `/templates`、`/templates/submit`、`/tools/json`、`/games`、`/games/2048`、`/cheatsheets/git`：底色均为 `rgb(247,243,234)`、H1 唯一、canonical 存在、按钮 ≥44px、无横向滚动、零 console 报错、`reduced-motion` 动画降到 1e-06s
- `/tools/json` 复制按钮点击后变「已复制 ✓」（`sp-copied`），结果输出带 `sp-pop`
- 另 10 项：空分类提示、不存在 id 友好错误、两个登录页提示、admin 审核面板与函数存在、可切换且有兜底文案、论坛页未引用新页 CSS 且底色未变暖白

---

## 四、旧页回归

`/`、`/forum`、`/tools`、`/novel`、`/game`、`/music`、`/admin`、`/login`、`/nav`、`/blog` **10/10 全 200**；
新页与资源 `/templates*`、`/templates.css`、`/static-pages.js`、`/games-portal.css`、`/sitemap.xml`、`/robots.txt` 全 200；sitemap 54 URL。
旧页 CSS/页面本体零改动（只在 `index.html`、`nav.html` 按需求各加一个 `/templates` 入口链接，在 `admin.html/js` 加新标签页）；CDP 证实 `/forum` 未加载任何新页 CSS、底色未变。

---

## 五、过程中发现并修复的问题

1. **`games-portal.css` 注释里写了 `--gp-*/.gp-*`，其中 `*/.` 里的 `*/` 提前闭合了 CSS 注释**，导致 `:root` 整条规则被吞、`--gp-*` 全部未定义，游戏页底色与卡片样式其实一直是浏览器默认（上轮验收未查底色故未发现）。修：改写注释 + `:root` 改为硬编码暖白值，修后 6 页底色实测一致。
2. 39 个新页缺 `<link rel="icon" href="data:,">`，浏览器自动请求站点根历史 404 的 `/favicon.ico` 造成 console 报错；批量补齐后干净。
3. `.tp-btn` 用在 `<a>` 上时是 inline 元素，`min-height:44px` 不生效（登录卡片里的「去登录」只有 36px）；改 `display:inline-flex` 后全部 ≥44px。
4. `cheatsheets/linux.html` 的说明段 221 字低于 `check_newpages.py` 的 280 字门槛（历史遗留），补一段静态说明后 43 页 0 不合格。
5. 新页 UGC 是动态页（走 `/api/`），不属于纯静态页校验范围；`check_newpages.py` 排除这 3 页，`gen-sitemap.py` 排除 submit/my/item。
6. 部署/发布延迟：后端 deploy 后首次 `POST /api/templates` 曾返回 404（重试 401）；Pages 逐文件发布时 `/templates`、`/templates/submit` 首次 404（重试 200）。均为边缘生效延迟，非失败页。

## 六、跳过 / 失败

- 跳过：无；失败页：无；回滚：未发生；未决 L2：无。
- **线上「登录 → 提交 → my 看到 pending → admin 通过 → /templates 看到 → 详情可读」这条完整前端链路未跑**：本机无可用管理员凭据（密钥文件按红线只读路径不读内容），也不愿为测试在线上 users 表新建/改角色账号。该闭环已由本地 wrangler dev 的 40 项冒烟（含管理员 approve/reject 与所有状态迁移）+ 线上 401/403/公开列表断言覆盖；前端页面自身的登录态、空态、错误态、admin 标签页由 CDP 10 项覆盖。**需老周本人登录后走一遍**（见待办）。
- 真机手机实测未做（CDP 桌面模拟已验），列为待办。
- 按需求明确不做：图片上传、评论、创作者等级、自定义 HTML/CSS/JS、自由发帖。
- 未触碰：`common.js`、`backend` 既有业务模块、`backend/.dev.vars`、`automation/config.json`、D1 既有数据、KV、CORS、`force push`；推代码前 `pull --rebase`。

---

## 七、回滚方式

- **前端**：`git checkout ef29bd1 -- frontend/`（本轮起始 HEAD）后 commit + push，Pages 约 1 分钟自动回滚；或 `git revert 1f81fbd ca37612`。
- **后端**：`git revert 1defa21`（或 `git checkout ef29bd1 -- backend/src`）后 `cd backend && npx wrangler deploy --minify`；D1 表 `template_submissions` 可保留（只加表、不删数据，不影响旧接口），无需也不建议 DROP。
- **整仓兜底**：解压 `simple_forum_cf-20261217-003845.tar.gz` 覆盖；或用分支 `feat/template-ugc-visual` 对照差异。
- 前后端可分别回滚，互不影响。

---

## 八、起床后人工待办

1. **手机真机实测** `/templates`、`/templates/submit`、`/tools/json`、`/games`、`/games/2048`、`/cheatsheets/git`：按钮可点、复制有反馈、无横向滚动、无 console 报错（CDP 模拟已过，真机补验）。
2. **登录后走一遍完整闭环**：`/templates/submit` 投稿 → `/templates/my` 看 pending → `/admin#tplreview` 通过 → `/templates` 列表可见 → 详情可读；顺手审核已有的待审核模板。
3. **GSC / Bing 提交更新后的 sitemap**（54 个 URL，新增 `/templates`）。
4. 用 `marketing/` 已有草稿发 5–10 个同学/群；看 `logs/decision-needed.md`，决定是否关闭 Cloudflare Web Analytics（历史遗留项，与本轮无关）。
5. 若要把 `/templates/item/:id` 改成真正的路径式 URL，需要 Pages Functions/重写规则，本轮按纯静态约束未做。
