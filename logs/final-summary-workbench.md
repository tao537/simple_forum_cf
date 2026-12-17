# 完成总结 — 深空磨砂工作台 /workbench（仿参考图排版）

- 日期：2026-12-17
- 需求：老周发 aitab 风格参考截图「模仿一下排版啊」——深色星空壁纸 + 磨砂玻璃小组件 + 左侧竖栏 + 应用网格 + 底部 Dock + 顶栏时钟搜索 + 右上更新卡。
- 落点：**新建独立页面 `/workbench`**（老周此前把 `/` 定为 macOS 浅色桌面，先不动 `/`，由老周决定是否切换为首页）；当前首页页脚加了「工作台」入口。

## 提交

| 层 | 提交 | 说明 |
|---|---|---|
| 后端 | `23be70e` | `/api/proxy` 白名单加 ESPN / 翻译 host（体育 1 分钟、翻译 no-store 缓存）；新增 `GET /api/translate`（主：微软 Edge 免鉴权 `edge.microsoft.com/translate/translatetext`，备：Google `clients5.google.com`；失败 502 JSON） |
| 前端 | `01cdbc1` | 新增 `frontend/workbench.html` / `workbench.css` / `workbench.js`；首页页脚加入口 |
| 前端 | `5fdb293` `ce82fff` | 线上代理冷启动较慢：热搜/天气/NBA 超时放宽到 15s / 12s 并失败自动重试一次 |

后端已 `wrangler deploy --minify`（Worker version `684f2a22-325a-4620-82c3-ae86e6478c13` 之后又有小改，最新以 wrangler 回报为准）。

## 页面结构（对照参考图）

- 壁纸：深蓝紫星空 CSS 渐变 + 远山 SVG 剪影（内联 SVG）+ JS 生成 120 颗闪烁星点；`prefers-reduced-motion` 与设置里可关闭动效（`body.wb-still`）。
- 顶部：大号实时时钟 + 日期 · 星期 · 农历；搜索栏（百度 / 站内切换、Ctrl/⌘K 聚焦、文 按钮聚焦翻译、过滤磁贴）。
- 左侧竖栏：头像 / 主页 / AI / 编程 / 设计 / 摸鱼 / 影音 / ＋ / 底部 设置、动效；分类点开抽屉显示外链卡片。
- 第一排：天气（uapis 真实数据：北京 1° 晴、低-6° 高 2°、AQI 24 · 优，可切城市）、日历（大号日期、年内第 351 天 · 第 51 周、农历、月历网格 + 今日高亮）、全网热搜（百度/微博/知乎/36氪 tab，真实标题 + 热度，刷新 ↻）。
- 第二排：NBA（ESPN scoreboard：Washington 114 - 119 Boston Celtics Final，多场可 › 切换）、待办事项（进度条/勾选/添加/删除）、实时翻译（自动识别中英日韩 → 目标语言按钮，输入即译）、备忘录（黄色顶栏、增删）、习惯打卡（喝水/阅读/运动，今日 x/3 + 连续天数）。
- 第三排：假期倒计时（点击切换元旦/劳动节/儿童节/国庆节）+ 磁贴区：常用资讯文件夹（抽屉分 热门 10 / 二次元 10 / 其他 62 / 站内 12，带搜索）+ 8 个 AI 工具（历史今天 / AI文档对话 / AI图片生成 / AI PPT / AI写作 / Chat AI / 数据图表 / AI思维导图）+ 自定义添加 + 设置 + 添加。
- 底部 Dock：音乐 / 书库 / 工具 / 街机 / 模板 / 论坛 / AI 导航 / 站点导航 / ⋯更多（站内入口抽屉），hover 放大。
- 右上「近期更新 v2.0.0」卡：可关闭，`localStorage` 记忆。
- 本地状态全部 `kuhai_desktop_wb_*` 前缀（city / hot_tab / engine / todo_v1 / memo_v1 / habit_v1 / trans_tl / custom_v1 / live / update_closed 等）。

## 真实数据与代理（线上实测）

- 天气：`/api/proxy → uapis.cn/api/v1/misc/weather`（真实温度/AQI/最低最高，失败显示「暂时无法获取」）。
- 热搜：`/api/proxy → uapis.cn/api/v1/misc/hotboard?type=baidu|weibo|zhihu|36kr`（实测 4 个平台都有真实标题，热度从 `extra.info` 解析，如 790.4万；有本地缓存降级）。
- NBA：`/api/proxy → site.api.espn.com/.../nba/scoreboard`（真实队名/比分/状态；失败用缓存，仍无则提示无法获取）。
- 翻译：`GET /api/translate?q=…&sl=auto&tl=zh|en|ja|ko`，实测 5 组中/英/日/韩全部返回真实译文（engine=edge）。注意：MyMemory 在 Worker 出口 403、Google gtx/clients5 从 CF 出口频繁 429、LibreTranslate 公共实例全挂；微软 2026-08 旧 auth 通道 404，改用新接口 `POST edge.microsoft.com/translate/translatetext`（需带 Edge UA，省略 from 自动识别）。
- 图标：`/api/proxy → favicon.im`，失败回退首字渐变徽章，不破图。

## 验收

- **线上无头 Edge + CDP 真实 CORS 环境：40/40 通过**（title/canonical、时钟、农历、日历 42 格、天气真实值、热搜 9 条 ×2 平台、NBA 球队、待办增勾、翻译英→中、备忘录、打卡、磁贴 11、Dock 9、常用资讯抽屉 热门 10/二次元 10/其他 62、左栏分类抽屉、站内过滤磁贴、PC 无横向溢出、无 JS 异常、手机 390px 无横向溢出/左栏横排/小组件横滑/磁贴 4 列/Dock 可见）。
- 截图核对：PC 深空星空 + 三排卡片 + 磁贴 + Dock + 更新卡；手机 390×844 顶栏横排分类、天气/日历/热搜纵排、底部 Dock（更新卡在手机改为文档流末尾，不再遮挡时钟）。
- 线上回归：`/ /workbench /portal /nav /forum /tools /novel /game /music /admin /login /blog /ai-nav /games /desktop` 全 200。
- 后端回归：`/` ok、`/api/settings` 正常、`/api/admin/gate` 403、`/api/proxy` 非白名单 403、POST 405、`/api/translate` 缺 q 400。
- `scripts/check_newpages.py` 44 页 0 不合格；`check-agents.sh` 34/34 通过。

## 遗留 / 待老周定

1. `/workbench` 是否设为首页 `/`（现 `/` 仍是 macOS 浅色桌面；页脚已加「工作台」入口）。
2. `/workbench` 暂未加入 sitemap（与 `/desktop` 同样口径，等定首页后再议）。
3. 字体/间距/卡片比例与截图还有差异（例如截图搜索栏带「百度一下」占位与 ⌘K 样式），可按老周进一步意见微调。
