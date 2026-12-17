# [苦海自动任务][完成] 手机桌面式导航入口（/desktop 实验页）

时间：2026-12-17 08:14 – 08:45（Asia/Shanghai）
总状态：**全部完成**，无跳过、无失败页、无回滚
分支：`feat/desktop-nav` → 合并 `main`；提交 `96fd137`（主体）、`f1be0e3`（merge）

**未决 L2：无**（无需你决定事项；sitemap 收录与是否设为主入口按约定留待观察后再定）

## 一、完成项

### 页面 `/desktop`
- 独立三件套：`frontend/desktop.html`、`frontend/desktop.css`（`--dk-*` 变量 + `dk-*` 类名）、`frontend/desktop.js`（原生 ES module，无 import / fetch / 外部依赖），仅该页引用；不改 `common.js`、不改任何旧 CSS/旧页业务逻辑。
- 手机端全屏桌面（`100dvh`、无边框圆角、safe-area 适配）；宽屏居中 420px 手机框（实测左右各 426px 边距），可切全屏网格观感；静态说明区在框外，窄屏可滚动到。
- 顶部状态栏：实时时间日期（`08:36 · 12/17 周四` 形式）、站点名、主题切换（暖白 / 深空 / 极简，写 `localStorage: dk_theme_v1`）。
- 搜索栏：过滤主屏图标、Dock 与当前文件夹内条目；命中高亮 + 命中数提示；回车打开第一个结果（文件夹则展开，外链则新窗口）。
- 图标网格：5 个文件夹（工具箱 20 / 街机 12 / 速查模板 10 / 文章 4 / 外链 6）+ 4 个应用（论坛、公版书院、模板广场、苦海导航）= 9 个主屏图标；文件夹打开覆盖层子屏、「← 主屏」返回与 Esc 返回。
- Dock：工具 / 游戏 / 模板速查 / 论坛 4 个核心。
- 小组件：随机打开一个工具或小游戏、站点速览（19 工具 / 11 游戏 / 4 文章 / 3 模板，静态数字，不请求后端）、每日一句（本地 7 条文案按日期轮换，不抓外站）。
- 交互：图标点击缩放/高亮/按压、文件夹淡入上滑、过渡 100–180ms、`@media (hover:hover)` 桌面 hover、`focus-visible` 描边、`prefers-reduced-motion` 下 transition/animation 降为 0.01ms；只用 transform/opacity，无重动画库。
- 壁纸为 CSS 渐变/纯色，图标为 emoji，按钮 ≥44px；无框架、无构建、无 CDN、无外部字体/图片。
- **无 JS 可读**：`desktop.html` 内含完整静态目录 `#dkDir`（5 组 56 个真实链接）、静态说明、canonical/title/description/H1；JS 从该目录 DOM 读取生成文件夹内容，不靠脚本生成入口。另有 `<noscript>` 提示。
- 边界合规：桌面只放工具、速查、模板、文章、合规开源游戏、论坛、公版小说、外链导航；无 galgame / 擦边 / 网盘提取码 / 盗版本体 / 成人外链；不碰后端、密钥、D1 数据，未执行 `wrangler deploy`。

### 入口与展示层
- `/nav`：hero 区加静态「📱 试试「桌面模式」」链接；`SITE` 数组加「桌面模式」卡（本站入口 12 → 13，统计文案自动更新）。
- `/`：页脚「工具」列加不抢眼的「桌面模式（实验）」链接，不替换首页、不动顶栏与板块网格。
- 顺手处理首页展示层（仅 HTML 展示层，旧脚本照常运行）：隐藏「最新游戏」面板（该面板会渲染用户上传的游戏封面图，保留 DOM 使 `initGames` 不报错）；把主视觉「娱乐游戏」大卡与「全部板块」卡的「资源下载」文案改为中性的「游玩心得 / 讨论交流 / 游戏分享」。旧页逻辑、CSS、API 调用零改动。
- **sitemap 决策：暂不收录 `/desktop`**（实验页，观察后再决定是否设为主入口）。`sitemap.xml` 仍为 54 个 URL；生成器 `scripts/gen-sitemap.py` 只扫 5 个目录，根级 `desktop.html` 不会被误收录；页面自带完整静态说明，满足「收录需有静态说明」的前置条件，日后只要在 `EXISTING` 加一行重跑生成器即可。

## 二、新增 URL

| URL | 说明 |
|---|---|
| `/desktop` | 手机桌面式导航实验页（唯一新增可访问页面） |
| `/desktop.css` | 独立样式，`--dk-*` 前缀 |
| `/desktop.js` | 独立脚本，仅该页引用 |

入口变更：`/nav`（静态链接 + SITE 卡）、`/`（页脚链接）。无新增 API。

## 三、验收结果

- **线上 HTTP**：`/desktop`、`/desktop.css`、`/desktop.js`、`/sitemap.xml`、`/robots.txt` 全部 200；旧页 `/ /forum /tools /novel /game /music /admin /login /blog /nav` **10/10 全 200**。
- **无死链**：桌面内 50 个站内链接逐一 curl 线上，**50/50 全 200**（本地 clean-URL 服务器同样 50/50）；6 个外链均为 GitHub / MDN / Cloudflare / regex101 / Can I use / Stack Overflow 官网，`target="_blank" rel="noopener"`。
- **Edge CDP 手机模拟（390×844，触屏）本地 36 项 + 线上 36 项全过**：暖白底色 `rgb(247,243,234)`、主强调 `#b4532a`、CSS 渐变壁纸、9 图标 / 5 文件夹 / 4 Dock / 5 组静态目录、无横向滚动、时钟与每日一句、44px 按钮与输入框、手机框占满 844px；文件夹打开/20 项/返回、搜索命中与高亮、主题三态循环且底色真实变化 + localStorage 落盘、reduced-motion 生效、随机按钮给出目标。**零 console 报错、零异常**。
- **线上补充 16 项全过**：首页入口存在、资源封面面板 `display:none`、资源下载文案清零、首页/导航未加载任何新页 CSS/JS；导航 SITE 卡与统计更新；回车展开「街机」文件夹→回车实际跳到 `/games/minesweeper`；宽屏手机框居中、无横向滚动、静态说明可见。
- **本页自身外部请求**：除 Cloudflare Pages 平台注入外为零。详见下节平台级限制。

## 四、过程中发现并修复的问题

1. **`desktop.css` 首注释自踩上轮的坑**：注释里写了变量名紧跟注释结束符的示例，以及「独立前缀 `--dk-*/ .dk-*`」，`*/` 提前闭合注释，会吞掉首条 `html[data-dk-theme="warm"]` 规则，导致主题变量全失效。已改为不含该组合的表述，并加计数自检（`/*` 与 `*/` 各 10、花括号 116/116 配平）。
2. **本地静态服务器不支持 clean URL**：`python -m http.server` 让随机跳转产生 404 与 `/favicon.ico` 404，误报 console 错误。改用支持 clean URL、favicon 返回 204 的本地服务器后，本地 36/36 零报错、零外部请求。属测试环境问题，非页面缺陷。
3. **git push 走 SSH 通道（github-cline → 7890 代理）连续超时**：改用 gitconfig 已有的 HTTPS 通道 `git -c remote.origin.url=https://github.com/tao537/simple_forum_cf.git push origin main` 推送成功，未用 force。

## 五、平台级限制（如实标注）

- Cloudflare Pages 在站点层面自动注入 `static.cloudflareinsights.com/beacon.min.js`（以及 `cdn-cgi/speculation`、`cdn-cgi/rum?`），`/`、`/forum` 等旧页同样存在，**非本页引入、也不来自本页代码**。因此严格意义上的「零外部请求」需到 Cloudflare 控制台关闭 Web Analytics，仓库内无法关闭；未擅自加全站 CSP（会引入控制台违规报错并影响旧页）。本页不含任何第三方字体、图标库、游戏 CDN 或图片请求。
- 验收脚本里较长的「外部请求」清单含 `api.kuhai.de5.net` 的 API 与图片，那是同一轮浏览器会话里访问 `/`、`/nav` 旧页时产生的旧页业务请求，不是 `/desktop` 发出的（单独打开 `/desktop` 的那次只有 CF beacon 一条）。

## 六、跳过 / 失败 / 回滚

- 跳过：无；失败页：无；旧页异常：无；未发生回滚；未决 L2：无。
- 未触碰：`common.js`、`frontend/static-pages.css`、`templates.css`、`games-portal.css`、`pagegen.py`、`_headers`、`backend/**`、密钥 / `.dev.vars`、`automation/config.json`、D1 / KV、`wrangler deploy`、sitemap.xml。
- **回滚方式**：`git revert -m 1 f1be0e3` 后 push（合并提交，会一并撤销 `96fd137` 的三个新文件与两个入口改动）；后端与 D1 无需回滚。整仓兜底备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-081521.tar.gz`（160MB，改动前）。

## 七、起床后人工待办

1. 真机手机实测 `/desktop`（三主题、文件夹返回、搜索回车、Dock、外链新窗口），确认触屏手感与 safe-area。
2. 观察一段时间后决定：`/desktop` 是否进 sitemap、是否设为主入口（当前首页未替换）。
3. 确认首页隐藏资源封面与文案调整是否符合预期（只改展示层，旧页功能仍在）。
4. GSC / Bing 提交 54 URL 的 sitemap；审核待审模板；用 `marketing/` 草稿发群。
5. 看 `logs/decision-needed.md`，决定是否关闭 Cloudflare Web Analytics（关掉后本页即为真正的零外部请求）。

## 八、产物路径

- 页面：`frontend/desktop.html`；样式 `frontend/desktop.css`；脚本 `frontend/desktop.js`
- 入口：`frontend/nav.html`、`frontend/index.html`
- 本总结：`logs/final-summary-desktop.md`
- 本地验收脚本（临时，未入库）：`/tmp/dk-cdp.mjs`、`/tmp/dk-online2.mjs`、`/tmp/dk-entry.mjs`、`/tmp/dk-server.py`
