# 交接卡 — simple_forum_cf

> 写给**接手本项目的外部 AI / 部署助手**。目的：不探索、通读仓库就能直接干活。
> **先读这三个文件，够了**：本卡 → `docs/项目速览.md`（目录地图 + 后端锚点）→ `backend/wrangler.jsonc`。
> 要动前端再读 `docs/前端结构与约定.md`；要动门禁/举报再读 `docs/后端模块化与门禁说明.md`。
> **不要整仓通读。**

## 一、当前状态（2026-12-18 18:50，编写时前端代码 HEAD `df988e2`；Worker Version 以最近一次部署回报为准）

| 项 | 值 |
|---|---|
| 仓库根 | `simple_forum_cf/.git`（注意：工作目录本身不是 git 根） |
| 分支 | `main`，工作区干净、与远端一致（编写时前端代码 HEAD `df988e2`；当前 HEAD 以 `git log -1` 为准） |
| 站点 | 前端 `https://kuhai.de5.net`（Pages，push 后自动发布）　后端 `https://api.kuhai.de5.net`（Worker `forum-api`） |
| 线上入口 | 简约版 `/`、复杂版 `/workbench`、苦海阅读下载页 `/download/`（最新进展见文末「八、状态快照」） |
| 绑定 | D1 `DB = forum-db`、KV `IMG_KV`；`GAME_DB` 已注释停用（游戏库并入 forum-db） |
| 后端部署状态 | **已上线**，当前代码已全部模块化；`d203594`（音乐/小说代理）与 `729c436`（影视多源兜底）均已部署，线上影视/音乐/小说/安全基线 2026-12-04 实测通过；Version ID 以 Mint 侧 `wrangler deployments list` 为准 |

后端已按「共享内核 + 领域模块」拆完，总 2958 行：

```
backend/src/
├── index.ts             48 行  ← 只剩装配层：CORS + 11 个 app.route + GET /
├── types.ts             28
├── lib/        auth 80 / security 74 / settings 38 / notify 22
└── modules/    posts 532 / game-posts 391 / gate 320 / admin 242 / users 232 / media 225
                / reports 212 / accounts 157 / site 143 / health 139 / notifications 75
```

约定：模块各自是 `Hono<Env>` 子应用，只依赖 `lib/`，模块之间**不互相 import**；
新增能力只有两种落点——纯能力进 `lib/`，业务进 `modules/`，**不要再往 `index.ts` 里堆路由**。

## 一之二、站点有哪些板块（改动前先看清边界）

七个板块各自一份 html / css / js，**跨板块只允许 `<a href>` 跳转**，
每页样式自包含（`:root` 变量带板块前缀，避免撞名）。所以"单独拿出去"是可用的。

| 板块 | 页面 | 独有逻辑文件 |
|---|---|---|
| 论坛 | `/forum`、`/post`、`/user`、`/notifications` | 各页内联 module + `common.js` |
| 游戏站 | `/game`、`/game-post` | 同上（门禁在 `gate.ts`） |
| 苦海音乐 | `/music` | `spotify.js`、`music-playlists.js` |
| 小说 | `/novel` | 内联 module（书源走后端 `/api/novel/*`） |
| 影视 | `/video` | 内联 module |
| 苦海工具箱 | `/tools` | `tools.js`（12 个纯本地工具） |
| 管理后台 | `/admin` | `admin.js` |

跨板块共享的只有：`common.js`（请求/登录态/Markdown/小播放器）、`report.js`（举报弹窗）。
**别把某个板块的东西塞进 `common.js`**——它是"库"不是"壳"。

## 二、部署怎么做

```bash
# 只在 Linux 机器上做（Windows 上 node_modules 是 Linux 二进制，wrangler 跑不了）
# 前置：先 git pull --rebase 成功、工作区已是最新代码，再进 backend 部署（见第五节坑）
cd backend && npx wrangler deploy --minify
```

- 前端不用你管：push 到 `main` 后 Cloudflare Pages 自动构建发布；
- **deploy 前必须确认本地代码就是要上线的版本**：`grep -n <本次新增路由> backend/src/modules/<模块>.ts` 能搜到，再打包；否则会把旧 `src/` 传上去（新接口线上 404）；
- 首次/异常时确认 secret 仍在：`npx wrangler secret list`（应有 `JWT_SECRET`）；
- **不要**执行 `npm install` 之外的包管理操作，尤其**不要** `npm audit fix`（会把 wrangler 版本拖走）。

## 三、部署后必须逐条验证（照抄，不要自由发挥）

| # | 命令 | 期望 |
|---|---|---|
| 1 | `curl -s https://api.kuhai.de5.net/` | `{"ok":true,"service":"forum-api"}` |
| 2 | `curl -s https://api.kuhai.de5.net/api/settings` | **只有 5 个键**：cardSize/density/imageMaxWidth/imageQuality/thumbnailSize；**不得出现** `pbkdf2`、`gate`、`gamePasswordHash` |
| 3 | `curl -s https://api.kuhai.de5.net/api/game/gate` | `enabled/hasPassword/hint/ttl`（无哈希） |
| 4 | `curl -s -o /dev/null -w '%{http_code}' https://api.kuhai.de5.net/api/game/posts` | 门禁开启时 `401`（无通行证）；**门禁关闭（`/api/game/gate` 返回 `enabled:false`）时返回 `200` 属正常**，先确认开关再判失败 |
| 5 | `curl -s -o /dev/null -w '%{http_code}' https://api.kuhai.de5.net/api/admin/gate` | `403`（未登录） |
| 6 | `curl -s -o /dev/null -w '%{http_code}' https://api.kuhai.de5.net/api/game/reset-admin-password -X POST` | `404`（该后门已删除，不该复活） |

任一不符 → **停止，回报现象，不要自行改代码修**。

## 四、硬约束（违反了比不干活更糟）

1. **不改代码**：只做部署与验证。发现 bug 只回报，不擅自提交。
2. **不改 secret**：不得新建/覆盖 `JWT_SECRET`，不得输出 secret 值。
3. **不碰数据**：不执行任何 SQL，不 `DELETE`/`DROP`/`UPDATE`，不重置管理员密码。
4. **不 rollback**：除非站长明确要求；`wrangler rollback` 会让模块版本与前端版本错配。
5. **不 `git reset --hard` / `push --force`**：推送前必须先 `git pull --rebase`。
6. 回报格式固定：`commit` / `Version ID` / 6 条验证各自的结果 `原文响应或状态码` / 未做的事清单。

## 五、已知坑（别再踩一遍）

- **前端 12 页的内联 `<style>` 已全部抽成同名 css**（`frontend/<page>.css`），每个板块一套"覆盖层"式主题；改视觉请**追加**到该页 css 末尾，不要手写整份（曾因此覆盖掉 `novel.css` 原文）。
- **`common.js` 改一行，所有 HTML 的 `?v=` 都要加一**；`admin.js`/`admin.css` 改了两处版本号要一起改。

- **`*.workers.dev` 域名在国内直连会 TLS 失败**：验证一律走 `https://api.kuhai.de5.net`，不要拿裸 workers.dev 域名判失败。
- **门禁出厂默认口令仍可用**：后台「🔐 门禁」页现在会显示红色风险卡（`GET /api/admin/gate` 返回 `usingDefaultPassword`）。改密属运营动作，**由站长在后台操作**，AI 不要代改。
- **公开设置接口曾整包泄露哈希**：`/api/settings` 必须只回 5 个白名单键，动到 `modules/site.ts` 时要保住 `pickPublicSettings`。
- **本地有未提交改动时 `git pull --rebase` 会被拒绝**（报错 `Your index contains uncommitted changes`）。若跳过 pull 直接 `wrangler deploy`，上传的是本地旧 `src/`，新接口线上 404。正确顺序：先 `git status` / `git diff --stat` 看清改动 → 不需要就 `git stash push -m wip`（可 `git stash pop` 恢复），要保留就先 commit → `git pull --rebase origin main` → `grep -n <新路由> backend/src/modules/<模块>.ts` 确认新代码已拉下 → 再 deploy。2026-12-04 踩过：首次 deploy Version `f49aa653-ff3d-41c9-bab8-d188fefeedc6` 仍是旧代码（`/api/music/pic` 404、音乐仍走 iTunes 限流、影视 20s 超时挂起）。
- **`docs/项目速览.md` 的正文在 2026-11-13 更新过**（改成 `index.ts` 48 行 + 11 个模块 + 前端 4 个新模块），但**只改了仓库里的 ②**，机器上的 ①（`../AGENTS.md`）当时不可达，**未同步**。接手时若能在那台机器上操作，请把 ② 正文整体复制回 ①，再跑 `bash /home/zhong/Disk_C/ai/check-agents.sh`（第 10 项比对两份正文）。

## 五之二、举报模块（2026-11-07 上线，已实测）

后端新增了举报模块，**推送后线上已生效（已实测，不是待办）**：

- `backend/src/modules/reports.ts`（举报工单）+ `index.ts` 多一行 `app.route('/', reportRoutes)`
- 部署后上线这三条：`POST /api/reports`（登录用户）、`GET /api/admin/reports`、`PATCH /api/admin/reports/:key`
- **不需要任何 SQL / 迁移**：工单存在已有的 KV 绑定 `IMG_KV`，键前缀 `report:`，180 天后自动过期
- **不改任何 secret、不碰数据库数据**
- 部署后请验证（未登录即可判定）：
  1. `POST /api/reports`（不带 token）→ 401，不能是 404
  2. `GET /api/admin/reports`（不带 token）→ 403，不能是 404
  3. `GET /api/settings` → 仍然只回五个显示字段（没被本次改动带出敏感键）
- 前端对应后台第 11 个「🚩 举报处理」标签页；`frontend/report.js` 是详情页的举报弹窗（跨板块共享库）
- 实测结果：`POST /api/reports` → 401、`GET /api/admin/reports` → 403，均不是 404，说明路由与鉴权都在

## 五之三、2026-12-06 导航页三处纯前端改动（已上线，未动后端与数据库）

全部改在 `frontend/nav.html` + `frontend/nav.css`，提交链 `afc51ac` → `e547045` → `fb57720`。
**都不需要重新部署 Worker**，push 到 `main` 后 Pages 自动发布（延迟约 60–120 秒）。

### 1. 内容广场「换一批」（`afc51ac`）

- 三个接口各抓一大池存 `hotPool`：`/api/posts?sort=hot&size=30`、`/api/game/posts?sort=hot&size=24`、`/api/blogs?sort=new&size=12`。
- 每批按 `HOT_VIEW`（论坛 6 / 游戏 4 / 博客 3）切片；`hotPage += 1` 换下一批，越界自动回卷（`hotSlice`）。
- UI：区块标题栏右侧 `#nvHotStamp`（`更新于 第 N 批 · HH:MM`）与 `#nvHotShuffle` 按钮；30 秒自动轮播，`document.hidden` 或鼠标停在 `#nvHotBlock` 上时暂停。
- 函数：`hotSlice / renderHot / stampHot / shuffleHot`。

### 2. 全站动态（`e547045`）

- 内容广场下方新增 `#nvFeedBlock`（无数据时 `hidden`）与双列 `#nvFeed`，最多 12 条（`FEED_MAX`）。
- 单独再拉三份「最新」：`/api/posts?sort=new&size=20`（剔除 `资源共享`）、`/api/game/posts?sort=new&size=12`、`/api/blogs?sort=new&size=8`；按 `created_at` 倒序合并，时间解析失败的条目直接丢弃。
- 每行 = 来源标签（`f` 论坛蓝 / `g` 游戏金 / `b` 博客青）+ 标题 + `timeAgo` 相对时间；右侧 `#nvFeedStamp` 显示 `更新于 HH:MM`。

### 3. 标题质量门槛（`fb57720`，`thinTitle()`）

- 规则：`trim()` 后长度 < 4，或整串没有任何中文/字母/数字 → 不进榜。
- 作用范围：内容广场三栏的池子 + 全站动态的三个来源。游戏站里只写「x」「炎孕4」这类帖子不会再混进首页。
- **这是显示层过滤，数据仍在**；要真删走 `DELETE /api/posts/:id`（游戏帖用对应接口）。

### 验证方式（本项目不接受只看代码）

- 本机起静态服务（服务 `frontend/` 目录），无头 Edge 访问时**必须加 `--disable-web-security`**，否则跨域被 CORS 白名单挡掉；探针把断言结果写进 `document.title`，再用 `--dump-dom` 抓回来。
- 实测：换一批前 6/4/3 条 → 点按钮后首三条全变、批次 1→2；全站动态 12 条、三种标签齐全、前三标题与独立重算顺序一致（`orderOk:true`）；过滤后 `minLen=4`、`badTitles=[]`、`hasX=false`，三栏仍 6/4/3。
- 线上核对：`nav.html` 200 且含 `nvHotShuffle` / `nvFeedBlock`；`nav.css?v=20261207g` 含 `.nv-feed-row`；无头浏览器渲染 12 条、`更新于 HH:MM`。

## 六、下一步待办（接手者可做，但需站长授权）

1. **举报闭环的人工实测**（唯一没走完的一条）：登录 → 详情页点「⚑ 举报」提交 → 后台「🚩 举报处理」看到工单 → 标记已处理。线上只验到"路由在、鉴权在前"（401/403 而不是 404），因为手上没有可用账号凭据。
2. ~~帖子管理缺编辑入口~~ **已完成（2026-11-14）**：后台帖子列表每行「编辑」，弹窗改名/分类/正文/图片。
   门禁的「当前版本」已在页面上显示（`vN`）；**通行证条数**仍缺——没有对应接口，要做需先加一个只读统计。
   顺带修了后端一处：`POST/PUT /api/posts*` 对全空格标题只判 truthy，会存入"看不见标题"的帖子，已改 trim 后校验。
3. 评估把举报工单从 KV 迁到 D1（当前 KV 只能前缀列举，`total` 是已读条数而非精确聚合；接口形状可以不变）。
4. 注册顺序不能乱：`/featured`、`/suggest`、`/batch` 必须在 `/api/posts/:id` 之前注册。
5. ~~**后端 media 代理改动待重新部署**（commit `d203594`）~~ **已部署上线**（Version `e46e1755-2e95-4555-a594-d46052605577`）：
   - 改动内容：音乐 `search`/`pic`/`url` 改走 Worker 代理转发解析站 `gdstudio`（新增 `GET /api/music/pic`；`/api/music/url` 503 降码率重试一次；解析站挂了回退 iTunes 30 秒预览）；影视代理补 12s 超时与非 JSON 识别；前端 `music.html`/`common.js`/`video.html` 不再直连第三方解析站，`common.js` 版本号 bump 到 `20261204`。
   - 线上实测：音乐搜索（晴天）1.5s 返回 20 首、封面 200、mp3 直链 200；小说（西游记）正常；安全基线 6 条全过。
6. ~~**影视多源兜底改动待重新部署**（commit `729c436`）~~ **已上线实测通过**（2026-12-04）：
   - 背景：原唯一上游 `api.apibdzy.com` 被 Cloudflare 人机挑战拦截（`ac=list` 403、`ac=videolist` 返回 `Just a moment...` HTML 挑战页），Worker 无法通过，搜索 12s 超时返回空。
   - 改动：`modules/media.ts` 的 `/api/video/search` 改为多源顺序兜底 `http://subocaiji.com` → `https://ffzy5.tv` → 旧 `apibdzy.com`；新增 `parseVideoLine`/`normalizePlayUrl` 解析 `$$$` 多线路，选 m3u8 直链占比最高线路，规整成前端可解析的 `剧名$url#...` 串；单源超时 12s、非 JSON/空列表返回 null 交下一个源；全失败返回友好提示；响应带 `source` 字段标明命中源。
   - 线上实测：`/api/video/search?keyword=战狼` 2.34s 返回 18 条，命中源 `subocaiji.com`，`playUrl` 全为 `.m3u8` 直链；抽验《战狼 2015》清单 HTTP 200、`application/vnd.apple.mpegurl`；电视剧分集串按 `#` 拆分正常。音乐（晴天 20 首 / 封面 / mp3 直链 320）、小说（西游记 20 条）、安全基线 6 条回归全过。
   - **遗留现象（非代码 bug）**：① 音乐上游 gdstudio/iTunes 间歇限流，个别关键词偶发空结果（重搜即恢复）；② 影视源站搜索排序把大量同名短剧/爽剧排在前面，正版影片靠后；③ Mint 上第二次 `wrangler deploy` 曾报 `auth token has expired ... Cloudflare auth server could not be reached`（判为代理/IPv6 网络问题，凭证未变），但线上响应已带新代码特征；下次部署前若再报鉴权错，先查代理连通性，必要时 `npx wrangler login` 重登。Version ID 未在回报中给出，可在 Mint 上 `npx wrangler deployments list` 核对。

7. **导航页还能继续做的纯前端项**：
   - ~~全站动态加来源筛选（只看论坛 / 游戏 / 博客）~~ **已完成（2026-12-06，commit `c2ad812`）**：动态区块上方四个 chip（全部/论坛/游戏/博客），`feedFilter` 状态 + `renderFeedChips()`/`renderFeed()` 过滤，只改 `nav.html` 未动 common.js（无需升版本号）；Edge CDP 线上实测：全部 12 条 / 论坛 6 / 游戏 3 / 博客 3，高亮切换正常。
   - 未开工：音乐页「每日推荐」、顶部搜索框支持站内结果（帖子 / 游戏 / 博客三源）。

## 六之二、文档地图

| 想知道 | 读哪 |
|---|---|
| 目录地图 / 后端锚点 / 坑 | `docs/项目速览.md` |
| 部署与验证 | 本卡第二、三节 |
| 前端分层、缓存版本、新增后台控件五步 | `docs/前端结构与约定.md` |
| 模块化过程、门禁契约、举报域 | `docs/后端模块化与门禁说明.md` |
| 七个板块的规划与视觉身份进度 | `docs/界面与功能规划.md` |
| 部署环境与结构总览 | `README.md` |

## 七、凭据

仓库里**不放任何 token 与 secret**（remote URL 里的凭据、`JWT_SECRET`、门禁口令都不写进文件）。
需要推送权限或线上口令时，向站长本人索取，**不要从仓库历史、日志或文档里找**。

## 八、状态快照（2026-12-18 18:50，代码 HEAD `df988e2`）

> 给接手 AI 的一页速览。细账见 `logs/final-summary-*.md`；完整报告在 Claw 工作区 `项目目前状态报告-给DS-20261218.md`。

- **两版改版已上线**（`ad54a31`/`a1aa781`/`a252ab6`/`a44cf13`）：简约版 `/` 与复杂版 `/workbench` 右侧固定模式栏（主页/学习/二次元/娱乐/办公/生活/AI/工具，原地切换，`body[data-dk-mode]` / `data-wb-mode`），紧凑排版，壁纸预设 + 随机 + 本机图；手机优先样式（≤767 / ≤820）。
- **苦海阅读下载页** `/download/`（`8f5b0f2`/`b6a624e`）：Pages 单文件 25 MiB 上限 → `frontend/download/parts/` 2 个分片 + 页面合并 SHA-256 校验；`frontend/download/{index.html,version.json,ads.json,icon.png}` 与 `kuhai_reader_apk/reader-download/*` 保持同步。
- **开源仓库入口**：`https://github.com/tao537/kuhai_reader_apk`（GPL-3.0）——下载页头部卡片 `.dl-repo`（`615c727`）、简约版「苦海核心」抽屉 + 页脚、复杂版常驻磁贴 + 工具模式（`8d1589f`）。
- **版本**：`desktop.js?v=20261218d`、`workbench.js?v=20261218c`、`sw.js` VERSION `v12`；未改 `common.js`，未动后端 / D1 / 密钥。
- **待定**：发布渠道与广告 SDK 等站长拍板（`ads.json` 仍 `adEnabled=false` / `provider=none`）。

## 九、2026-12-20 SEO 前端改动（已上线，提交 `4279abf`，未动后端）

按资料库《苦海站点SEO改动清单》执行 P0+P1，纯前端静态文件：

- **sitemap.xml**：补 `/download/`（59→60 条），`/articles` 改为 `/articles/`（与线上 308 目标一致，子页保持无斜杠 200）。
- **标题关键词化**：10 个页面 `<title>` 改为「关键词 + 品牌」（forum / game / music / video / novel / tools / nav / blog / workbench / download）；首页与 ai-nav 未改。
- **OG**：12 个主要 HTML（index / forum / game / music / video / novel / tools / nav / ai-nav / blog / workbench / download）`</head>` 前加 `og:type/title/description/url/site_name` + `twitter:card`；`WebSite` JSON-LD 仅 `index.html` 一份。
- **fp.js**：IIFE 开头对爬虫 UA（bot|spider|crawler|slurp|bingpreview|googlebot|baiduspider|360spider|sogou）直接 return；73 个引用 HTML 的 `?v=20261219d` 全部 bump 为 `20261220a`。
- **未做**：项目内没有独立隐私说明页，未新增页面；P2 百度站长验证与长尾文章待站长。
- 实测：线上 12 页均 200、OG 齐全、仅首页含 JSON-LD、`fp.js` 含 botUA；`/sitemap.xml` 已含 download 条目。

## 十、2026-12-20 站内结构优化 S1–S4（纯前端，未动后端）

按资料库《站点结构优化与被发现渠道清单》执行：

- **S1 全站板块底栏**：新增 `frontend/site-nav.css?v=20261220a`，13 个页面（index / workbench / forum / game / music / video / novel / tools / blog / nav / ai-nav / templates / games）在 `</body>` 前加 `<footer class="site-nav">`，统一链到 `/` `/workbench` `/forum` `/game` `/music` `/video` `/novel` `/tools` `/download/` `/nav` `/blog` `/articles/`。
- **规范链接**：上述页面内 `/game.html`、`/forum.html`、`/video.html`、`/post.html?id=` 等 10 类带 `.html` 的站内链接统一改为无扩展名（与线上 200 路径一致，避免 308）。
- **S2 孤页 `/game`**：首页 `<noscript>` 入口补 `/game` 与 `/video` `/download/` `/blog`；底栏全站可见；`nav.html` 快捷入口与热榜入口统一 `/game`。
- **S3 Atom**：新建 `frontend/feed.xml`（4 篇文章，`https://kuhai.de5.net/feed.xml`）；`index.html` 与 `articles/index.html` `<head>` 加 `rel="alternate" type="application/atom+xml"`；`_headers` 加 `/feed.xml` 的 `application/atom+xml` 类型。
- **S4 面包屑**：4 篇文章 `@graph` 由 `[Article, FAQPage]` 扩为 `[Article, FAQPage, BreadcrumbList]`（首页 › 文章 › 标题）；20 个工具页由单个 `SoftwareApplication` 改为 `@graph [SoftwareApplication, BreadcrumbList]`（首页 › 工具箱 › 工具名），FAQ 与正文仍一致，canary 仍 1 次。
- **未做**：S5 深层页标记、S6 llms.txt（不推荐）；站外渠道（GitHub README 等）需站长本人。

## 十一、2026-12-20 下架站内 APK 分片，改用 GitHub Releases 分发（方案 A）

背景：Google Search Console 报「安全问题」（站点级警告，指向站内可下载的 Android APK）。

- 删除 `frontend/download/parts/` 两个分片（`app-release-10.0-kuhai.1.apk.part1/.part2`）与 `_headers` 里的 `/download/parts/*` 规则，站内不再托管任何可执行二进制。
- `frontend/download/version.json`：`latest.apkParts` 移除，`latest.apkUrl` 与 `variants[0].apkUrl` 改指 GitHub Release 资产 `https://github.com/tao537/kuhai_reader_apk/releases/download/v10.0-kuhai.1/app-release.apk`（34,439,091 字节，sha256 不变）；`note` 改为分发说明。
- `frontend/download/index.html`：删掉分片合并逻辑与 `PART_BASE`，按钮改为「前往 GitHub 下载 APK」直接跳 GitHub Releases；卡片文案改为指向 Release。
- 文章 `frontend/articles/cloudflare-pages-workers-notes.html`：踩坑四改为「最初分片 → 因 GSC 安全提示改 GitHub Releases」，命令示例与相关链接文案同步。
- `kuhai_reader_apk/reader-download/{index.html,version.json}` 同步更新。
- 验证：`/download/parts/*` 应 404；`/download/version.json` 含 GitHub 直链；下载页 200。
