# 桌面「安装到本机」按钮 + 停留 3 分钟自动询问一次 — 完成总结

**[需你决定] 沿用未决 L2**：是否把 `/desktop` 收进 sitemap（当前 56 URL 仍不含；`/desktop` 的 canonical 已指向 `/`，建议不收）。

- 时间：2026-12-17 14:33–14:52（GMT+8）
- 提交：`e6c7f6a`（功能，7 files / +355 −9）+ 本总结 doc 提交
- 改动前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-143346.tar.gz`
- 回滚：`git revert e6c7f6a` 后 push；浏览器端如需清 SW 缓存可自行注销，本页面不写 D1、不改后端

## 一、完成项

### 1. 首页真正的 PWA 可安装性（配套，不破坏音乐页）
- 新增 `frontend/manifest-desktop.webmanifest`：`id`/`start_url` = `/`、`scope /`、`display standalone`、名称「苦海桌面 · 个人起始页」、浅色 `theme_color #e9e4f7` / `background_color #f3f0fb`，复用本地 `icons/icon-{192,512}.png`。
- 两份首页 head 补 `link rel=manifest`、`apple-mobile-web-app-capable/title/status-bar-style`、`apple-touch-icon`，`theme-color` 沿用已有值。
- `frontend/sw.js` 扩为「音乐页 + 桌面首页共用」：`VERSION v1 → v2`（缓存名 `kuhai-music-v2`），新增 `DESKTOP_SHELL_PATHS`（`/`、`/desktop`、`/desktop.css`、`/desktop.js`、`/manifest-desktop.webmanifest`），`ALL_SHELL_PATHS` 用于 install 预热与 `SHELL` 白名单。
  - **边界不变**：不拦 /api/*、不拦非 GET、不拦跨域、白名单外一律放行；网络优先 + 离线回退。
  - **关键决策**：不新建第二个 SW。`/sw.js` 与 `/manifest-desktop.webmanifest` 都在根，若再注册一个同 scope 的 `sw-desktop.js` 会与 `music-save.js` 注册的 `/sw.js` 互相顶掉；同路径 `register()` 幂等，所以首页复用它。
- `frontend/_headers` 新增 `/manifest-desktop.webmanifest` 段（`application/manifest+json`、`max-age=0, must-revalidate`），线上已实测生效；其余规则未动。

### 2. 主界面安装按钮（4 个入口，统一 `installRun()`）
- 菜单栏右侧 `⬇` 状态按钮 `#dkInstallBtn`（`.dk-status`，**不是** `.dk-pill`，以免破坏既有「手机端 3 个右上胶囊」断言）。
- 控制中心新增「安装到本机」卡片（图标 + 说明 + `#dkControlInstall` 按钮）；控制中心补 `max-height` / `overflow-y` 防手机端超高。
- 文件菜单新增「安装到本机… ⌘I」；`execAct` 加 `case 'install'`；新增 `Ctrl/⌘ + I` 快捷键。
- 页脚新增 `⬇ 安装到本机` 按钮。
- 右下角磨砂白询问卡 `#dkInstAsk`（紫色渐变图标、标题、说明、以后再说 / 安装到本机、底部「不上传任何数据」），独立 `dk-inst*` 前缀样式，`prefers-reduced-motion` 收敛，PC 右下 `bottom:104px`、手机端左右 10px 全宽且不压 Dock。

### 3. 停留 3 分钟自动询问一次
- `INSTALL.WAIT_MS = 180000`，**按页面可见时间累计**：`installArm()` / `installPause()` 配合 `visibilitychange`，切到后台暂停、回来续上，不是简单 setTimeout 硬等。
- 到时 `showInstallAsk(true)` 弹一次询问卡；`localStorage` 键 `dk_install_asked_v2` 永久标记，**刷新、重开、关闭/以后再说/取消安装后都不再自动弹**。
- 已安装（standalone 或 `appinstalled`）、微信内置浏览器、iOS 各自走对应文案：微信提示「… → 在浏览器打开 → 添加到主屏幕」，iOS 提示「分享 → 添加到主屏幕」，无原生安装事件时提示用浏览器菜单；`beforeinstallprompt` 缓存 `deferredPrompt` 后按钮点亮并可真安装。
- `installRun()` 加 `toast` 反馈与 `Promise.race` 8 秒超时兜底，避免浏览器原生安装对话框被拦时界面无反馈。
- 调试入口 `window.__dkInstall`（只读 state + `fire/arm/pause/run/close`），仅用于无头验收，不影响正常用户。

## 二、URL

| URL | 说明 |
| --- | --- |
| https://kuhai.de5.net/ | 首页（新桌面），菜单栏 ⬇ / 控制中心 / 页脚 / 文件菜单均可安装 |
| https://kuhai.de5.net/manifest-desktop.webmanifest | 首页专用清单，200，Content-Type `application/manifest+json` |
| https://kuhai.de5.net/sw.js | 共用 SW，v2，线上已 activated |
| https://kuhai.de5.net/desktop | 同一桌面（canonical 指向 `/`） |

## 三、验收（无头 Edge + CDP）

- **新专项 `安装到本机 + 3 分钟自动询问`**：本地 **60/60**、线上 **60/60**。含真实 `beforeinstallprompt` 到达与缓存、SW activated、manifest/apple 元数据、4 个入口、等待 3 分钟常量、计时启动、到时弹一次、`autoDone` 与永久标记、刷新后不再自动弹、以后再说/✕/Esc 关闭、菜单项与 Ctrl+I、模拟安装事件后 `prompt()` 被调用且 `installed=true`、已安装后不再弹、零第三方 CDN、零 console 报错。
- **线上既有回归**：首页桌面 **38/38**、动态壁纸 **44/44**、macOS + 轻音乐 **66/66**；合计线上 208 项全过。本地同样 31/31 + 44/44 + 66/66 + 60/60 = 201 项全过。
- **线上真实数据**：热搜 8 条带「更新时间：12-17 14:47」，天气 `7℃ / AQI 72 · 良`，外站真实彩色图标 0 破图，6 张卡片交通灯与底部居中 Dock 正常。
- **SW 缓存边界实测**：只有 `kuhai-music-v2` 一份，14 条全在白名单内（音乐壳 9 + 桌面壳 5），**无 `/api/*`、无旧页资源**。
- **旧页回归 17/17 200**：`/ /portal /desktop /desktop-v1 /nav /ai-nav /forum /tools /novel /game /music /admin /login /blog /games /templates /tools/totp`。
- **后端回归**：`/`、`/api/settings`、`/api/blogs`、`/api/templates` 全 200；`/api/proxy` 白名单热搜/天气 200、未授权返回 `host_not_allowed`、非 GET 405。
- **既有校验器**：`check_newpages.py` 44 页 0 不合格、`check_games_aggregate.py` 全过、`check-agents.sh` 34 项通过 0 警告 0 失败；`node --check` desktop.js/sw.js、CSS 注释与花括号配平、两份首页只差 title、sitemap 56 URL 均确认。
- **截图**：PC 询问卡、PC 控制中心（含新增安装卡）、手机端询问卡、线上最终首页，视觉确认浅色磨砂、无遮挡/错位/破图。

## 四、跳过 / 失败 / 已知外部因素

- **无功能失败**。唯一反复出现的是 `/api/proxy` 拉 `uapis.cn` 天气 extended 接口**偶发 502**：浏览器会记录一条 `Failed to load resource: 502` 日志，导致既有临时验收脚本的「零 console 报错」偶发红一次；`curl` 直测同一 URL 3/3 200，热搜/天气最终均为真实数据，前端按既有设计降级（显示「暂时无法获取」）且无 JS 异常。
  - 另外 CDP `Log.enable` 会重放浏览器启动以来的历史日志，故 4 套临时验收脚本统一在启用日志域后清空缓冲再统计本次周期。这是验收脚本口径修正，不进仓库。
- **无头环境限制**：真实 `beforeinstallprompt.prompt()` 在无头浏览器里没有原生安装对话框可确认，Promise 不 resolve；已用 8 秒超时兜底 + 模拟事件（立即 resolve、accepted）验证安装分支。真机点按钮会弹浏览器原生安装对话框，建议真机实测一次。
- 未改：`common.js`、后端 `index.ts`/`modules/`、密钥/D1、sitemap、robots、旧页业务逻辑、音乐页 `music-save.js`。无需 `wrangler deploy`。

## 五、起床后待办 / 未决

1. **真机实测**：Android Chrome/Edge 点 ⬇ 是否正常弹安装框、装完从桌面图标打开是否 standalone；iOS Safari 分享 → 添加到主屏幕；微信内引导文案是否符合预期。
2. 停留 3 分钟自动询问的真实手感（是否太早/太晚、是否只弹一次）可再调 `WAIT_MS`。
3. 沿用人工待办：GSC/Bing 提交 sitemap（56 URL）、模板投稿审核、是否关闭 CF Web Analytics、是否把 `/desktop` 收进 sitemap（本文件顶部 L2）。
4. 注意 `index.html` 与 `desktop.html` 仍只差 title，以后改桌面必须两份同步。
