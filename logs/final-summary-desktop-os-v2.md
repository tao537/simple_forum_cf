# [苦海自动任务][完成] 桌面门户重做：PC + 手机个人起始页（真实数据）

时间：2026-12-17 09:20 – 10:05（Asia/Shanghai）
总状态：**全部完成**（P0 全部落地并上线，无跳过、无回滚）
分支：`feat/desktop-os-v2` → 合并 `main`；后端单独 commit + `wrangler deploy`，前端单独 commit。

> **[需你决定] 未决 L2：是否把 `/` 指向新桌面**
> 按你的要求「验收后再决定」，本轮**未替换首页**：`/` 仍是经典首页，仅把页脚入口文案改为「苦海桌面」。
> 旧首页已另存 `/portal`、旧实验桌面另存 `/desktop-v1`，随时可回退或切换主入口。

## 第一步：状态确认与回退

- 起点 `main`（`86a0f87`），工作区干净、`origin/main` 同步；已读项目 AGENTS.md、`common.js`、`static-pages.css`、`backend/src/index.ts`、`modules/` 与 CORS 配置。
- 改动前整仓备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-092144.tar.gz`（160MB 级，`box backup`）。
- 新建 `feat/desktop-os-v2`。保留入口：
  - `frontend/portal.html` = 旧首页副本（canonical `/portal`、标题标「经典版」、页脚提示可回到新桌面）
  - `frontend/desktop-v1.html` + `desktop-v1.css/js` = 上一轮手机桌面实验页（canonical `/desktop-v1`，引用改成副本文件，避免被 v2 覆盖）
- `/desktop`（`frontend/desktop.html`）整页重做；`desktop.css` / `desktop.js` 同步重写，旧版内容仅存在于 v1 副本。

## 第二步：后端白名单代理（真实数据，已部署）

新增 `backend/src/modules/proxy.ts`，`index.ts` 加一行 import + 一行 `app.route`；不改 CORS 全局中间件、不碰密钥/D1/旧业务。

- 单入口 `GET /api/proxy?target=<url>`；严格 host 白名单（精确匹配，非后缀通配）：`60s.viki.moe`、`60api.09cdn.xyz`、`uapis.cn`、`wttr.in`、`api.iowen.cn`、`favicon.im`、`a.favicon.im`。
- 仅 GET（POST/PUT/PATCH/DELETE 返回 405）；模拟常规浏览器 UA + Accept-Language + 按目标 origin 的常规 Referer；`AbortSignal.timeout(8000)`；响应体上限 2MB；不记录目标 URL 日志。
- 透传上游 Content-Type；显式 `Access-Control-Allow-Origin: https://kuhai.de5.net` + `nosniff`；分级 Cache-Control：热搜 `300`、天气 `1800`、图标 `604800`（均带 stale-while-revalidate）。
- 失败统一 JSON 错误（`missing_target` / `bad_scheme` / `host_not_allowed` / `upstream_status` / `upstream_*`），前端可降级。
- tsc 诊断 **78 → 78 零新增**（项目 tsconfig lib 只有 ESNext，用 `globalThis` 取 Workers 运行时全局以避开新增诊断）；`npx wrangler deploy --minify` 成功。

### 三个真实数据能力（前端直调 /api/proxy）

| 能力 | 实际数据源 | 结果 |
|---|---|---|
| 实时热搜 | `uapis.cn/api/v1/misc/hotboard?type=weibo\|zhihu\|douyin\|baidu\|bilibili\|toutiao` | 各平台前 8 条，真实标题 / 热度 / 链接 / `update_time`（UTC→北京时间展示），可切换平台 |
| 天气 | `uapis.cn/api/v1/misc/weather?city=…&extended=true&forecast=true` | 真实温度、天气、AQI + 等级、最高/最低、`report_time`，8 城市切换 |
| 站点图标 | `favicon.im/<domain>` | 27 个外站真实 PNG/SVG 图标，失败回退本地彩色圆角徽章，绝不破图 |

**已知上游限制**：`60s.viki.moe` 与 `60api.09cdn.xyz` 从 Workers 出口访问分别被上游 403 / 525（CF 拒绝数据中心 IP），已实测确认并改用 `uapis.cn` 热榜/天气（同样真实、带真实更新时间），备用域名仍留在白名单。`wttr.in` 可用但本轮不必依赖。

## 第三步：PC 界面（按参考图）

- 全屏浅色紫蓝/白柔光渐变壁纸，4 套浅色渐变可切换（localStorage），柔光波纹纯 CSS，无外链图片。
- 右上胶囊「反馈问题」（→ `/forum`）、「换个背景」；左上大时钟 + 日期/星期/农历（`Intl` 中国农历，修复 `day:'long'` 的 RangeError）；中上白色圆角搜索卡（回车走 Bing 新窗口）+ 5 个 AI 胶囊（问AI 打开站内助手集合弹层，豆包/元宝/通义千问/DeepSeek 真实官方链接）。
- 第一行 6 张磨砂白卡（圆角 20px、柔和阴影、无黑底重边框）：天气、实时热搜（橙红标题条 + 两列 1–8 + 真实更新时间 + 热/新徽标）、倒计时（5 种目标、秒级跳动、内联 SVG 简笔猫 + 3 个真实可算小格）、日历（红顶、大号日期、年内天数/周数、农历）、电子木鱼（点击 +1、敲击动画、localStorage）、纪念日（可编辑起始日期、自动算天数）。
- 文件夹网格：10 个磨砂圆角大方块（AI工具 / 苦海核心 / 街机游戏 / 音乐影音 / 阅读速查 / 外链常用 / 办公效率 / 股票资讯 / 办公管理 / 添加图标），每块 2×2 彩色圆角图标，点击打开抽屉列出全部入口并返回；「添加图标」弹窗可加自定义 http/https 外链（localStorage，生成「我的添加」文件夹）。
- 底部 Dock：深色半透明圆角长条，左侧竖排「最近点击」（localStorage 记录）+ 右侧竖排「推荐网站」8 个真实图标，hover/按压缩放、可收起。
- 站内应用为本地高对比彩色圆角徽章；外站图标经代理拉真实 favicon。全部图标指向真实可用页面（站内 20 个链接线上 20/20 200）。

## 第四步：手机端（同一数据源）

- `<768px` 全屏手机桌面、不套手机壳；壁纸与 PC 同主题；状态栏大时钟/日期 + 搜索 + 天气小条；AI 胶囊横向滚动。
- 6 张小组件横向滑动（scroll-snap，保证可读）；文件夹 4 列网格（可点方块 83.5px，Dock 图标 44px）；底部 fixed Dock；文件夹抽屉贴底可开可返回。
- 无横向溢出、无 console 报错；动效统一 100–180ms，尊重 `prefers-reduced-motion`。

## 第五步：合规与 SEO

- 主屏/文件夹只放官方或站内合规入口；`desktop.html` / `desktop.js` 合规词扫描无 R18、擦边、galgame、提取码、成人外链、破解/代充/代注册/代部署/翻墙、盗版解析。
- `<noscript>` 含论坛/音乐/书库/工具/游戏/速查/模板/文章/导航/经典首页基础链接；title/description/canonical 完整。
- `/nav` 静态入口与 SITE 卡文案更新为「苦海桌面」，首页页脚入口文案更新；**未改旧页业务逻辑**、未改 `common.js`、未改旧 CSS。
- sitemap 仍 54 URL（`/desktop`、`/portal` 暂不收录，观察后再定）。

## 验收结果

| 项 | 结果 |
|---|---|
| 线上 HTTP | `/desktop`、`/desktop.css`、`/desktop.js`、`/portal`、`/desktop-v1` + 2 个副本资源 **7/7 200** |
| 旧页回归 | `/ /portal /nav /forum /tools /novel /game /music /admin /login /blog` **11/11 200**；4 个旧页未加载任何 desktop.css/js |
| 后端代理 | 白名单目标 200、未授权目标 403（host_not_allowed）、非 GET 405、旧接口 `/ /api/blogs /api/settings /api/templates` 全 200；tsc 78→78 |
| 真实数据 | 线上 CDP 实证：微博/知乎热榜 8 条 + 真实更新时间（12-17 09:52）、北京 −3℃ / AQI 94 / 最低最高、上海切换 4℃、27 个外站图标加载 |
| PC/手机 CDP | 本地 37/37、线上 **37/37**（最终版复跑 37/37）：时钟农历、6 组件、10 文件夹、Dock、抽屉开/返回、木鱼、换背景、添加弹窗、城市/平台切换、44px、无横向滚动、零 console 报错 |
| 第三方请求 | 0（除 CF Pages 全站注入的 `static.cloudflareinsights.com` beacon，旧页同样有，平台级） |
| 站内图标链接 | 20/20 200（修掉 `/articles` 无列表页与 `/tools/diff` 两处死链） |
| 既有校验器 | `check_newpages.py`、`check_games_aggregate.py` 通过；`check-agents.sh` 34 项全过 |

截图：`/desktop` PC 1440×1000 与手机 390×844 已留档于工作区（`desktop-os-v2-pc.png` / `desktop-os-v2-mobile.png`），视觉对照参考图：浅色渐变、大时钟、圆角搜索+AI胶囊、6 张磨砂卡、彩色文件夹网格、底部 Dock 全部到位。

## 过程中发现并修复的问题

1. `Intl` 中国农历 `day:'long'` 抛 RangeError → 改 `day:'numeric'` 并自行转中文日，显示「农历 十一月初九」。
2. 本地 CDP 的 Origin 不是 `kuhai.de5.net`，线上代理 CORS 会拒绝 fetch → 仅测试环境加同源转发服务器（带缓存预热），线上直连无此问题。
3. 本地 Python 转发链路偶发 27–42s 延迟 → 页面 `getJson` 加 8s `AbortController` 超时降级（缓存数据 / 「暂时无法获取」），线上代理实测 2–3s 稳定。
4. 倒计时卡猫插画盖住第 3 个小格 → minirow 限宽 62% + z-index，文案改「今日」。
5. 时钟白字在浅壁纸上对比不足、文件夹标签偏淡 → 改深紫灰字 + 浅色阴影。
6. 手机 Dock 遮住第三行文件夹、空态文字竖排、天气小条右侧换行 → 加大 stage 底部留白、nowrap、ellipsis。
7. `/articles` 无列表页、`/tools/diff` 应为 `/tools/text-diff` → 改指真实文章与真实工具页，noscript 同步。
8. CSS 注释里避免变量名紧跟结束符（上两轮踩过两次的坑），本轮自检 `/*` 与 `*/` 计数相等、花括号配平。

## 跳过 / 失败 / 回滚

- 跳过：无（L1 未触发）；失败页：无；旧页异常：无，未发生回滚。
- 未触碰：common.js、backend 旧模块、密钥/.dev.vars、D1/KV 数据、旧页业务 JS/CSS、automation 配置；未用 force push，推代码前 `pull --rebase`（HTTPS 通道 `git push https://github.com/tao537/simple_forum_cf.git main`）。
- **回滚方式**：
  - 前端：`git revert -m 1 d877ee1` 与 `git revert fc3c761` 后 push（`/portal`、`/desktop-v1` 副本可保留）。
  - 后端：`git revert b334040` + `git revert f1ef8e6` 后 `cd backend && npx wrangler deploy --minify`；`/api/proxy` 为纯新增模块，回退不影响旧接口。
  - 整仓兜底备份：`box backup` 生成的 `simple_forum_cf-20261217-*.tar.gz`。

## 起床后人工待办

1. **[需你决定]** 是否把 `/` 指向 `/desktop`（观察数据后再切主入口），以及是否把 `/desktop` 收进 sitemap。
2. 真机手机实测：横滑手感、文件夹抽屉、Dock、4 套壁纸、木鱼/纪念日输入。
3. 真机 PC 对照参考图微调留白/字号；确认「反馈问题」按钮指向论坛是否符合预期。
4. 沿用待办：GSC/Bing 提交 54 URL sitemap、审核模板投稿、用 `marketing/` 草稿发群、看 `logs/decision-needed.md` 决定是否关 CF Web Analytics。
5. 观察 `/api/proxy` 上游可用性：若 `uapis.cn` 变更，可切回白名单内 `60s`/`wttr.in` 备用源（前端 `PROXY` 调用的 URL 集中写在 `desktop.js` 顶部附近，改一处即可）。
