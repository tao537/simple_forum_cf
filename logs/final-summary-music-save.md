# [苦海自动任务][完成] 苦海音乐留存与保存（PWA + 歌单导出导入）

时间：2026-12-17 08:48 – 09:15（Asia/Shanghai）
总状态：**全部完成**，无跳过、无失败页、无回滚
分支：`feat/music-save` → 合并 `main`；提交 `8746c04`（主体）、`c730d27`（merge）

**未决 L2：无**

## 一、完成项

### PWA 添加到主屏幕
- `frontend/manifest.webmanifest`：`name` / `short_name` 均为「苦海音乐」，`start_url /music`、`scope /`、`display standalone`、`lang zh-CN`；`theme_color` 与 `background_color` 用音乐页深蓝 `#0f172a`；`icons` 为 192/512 本地 PNG。
- `frontend/icons/icon-192.png`、`icon-512.png`：由 `scripts/gen_pwa_icons.py` 用纯 Python 标准库（zlib + struct）手写生成，深蓝对角渐变 + 白圆盘 + 深蓝八分音符，无 PIL / ImageMagick / 网络依赖，脚本入库可复现。实测 PNG 签名与尺寸正确。
- `frontend/sw.js`：版本常量 `VERSION='v1'` → 缓存名 `kuhai-music-v1`；`install` 期预热白名单（逐个 `Promise.allSettled`，单个失败不拖垮安装）、`activate` 清理所有旧版 `kuhai-music-*` 缓存 + `clients.claim()`。
  - 白名单只有 `/music`、`music.css`、`music-playlists.js`、`spotify.js`、`music-save.js`、`music-save.css`、`manifest.webmanifest`、两个图标；网络优先、离线回退缓存（`ignoreSearch` 兼容 `?v=`）。
  - **明确不缓存 `/api/*`**、不拦截非 GET、不拦截跨域、不拦白名单外任何请求（含所有旧页、common.js、vendor、CF beacon），因此根 scope 注册也不影响旧页。已实测 `POST /api/settings` 后缓存内无 `/api/` 条目、无旧页资源。
- **仅 `music.html` 注册 SW 与引用 manifest**：head 加 manifest / theme-color / apple-touch-icon / `music-save.css`，body 尾部加 `music-save.js`；旧页零引用（CDP 证实 `/forum` 未注册、未加载新资源）。未在 nav 加入口（非必需，避免全局注册误解）。
- 三端引导：`beforeinstallprompt` → 「安装到桌面」按钮 + `prompt()` / `userChoice`；iOS/iPadOS → 「分享 → 添加到主屏幕」；微信 → 「右上角 … → 在浏览器打开 → 添加主屏幕」；standalone → 「已添加到主屏幕」。`appinstalled` 事件也有反馈。
- 首次访问轻提示：一条可关闭窄条，说明「歌单保存在本机浏览器，清缓存/换设备会丢，建议导出备份」，`localStorage: ms_hint_closed_v1` 记住关闭；非模态、不阻塞播放。

### 歌单保存（不改播放引擎）
- 歌单区新增「💾 歌单保存」工具区：导出歌单 JSON（下载 `kuhai-music-playlists-YYYY-MM-DD.json`）、导入歌单 JSON（文件选择或粘贴）、复制歌单清单、复制本页链接；明确提示「歌单保存在本机浏览器，清缓存 / 换设备会丢，可导出备份」。
- **保留现有 localStorage 逻辑**：数据仍为 `music_playlists_v2`（`{lists,active}`）；导入只组合调用 `Playlists.create()` / `addSong(s, listId)` / `setActive()` 现有 API，不直写 localStorage 结构、不 reload、不中断播放。
- 导入安全：字段白名单（id/name/artist/artwork/preview/urlId/source）、字符串长度限制、最多 10 张歌单 / 每张 100 首 / 总计 500 首、同名歌单合并去重；兼容导出格式、纯数组、单歌单对象三种输入。
- 添加/收藏按钮点击后 Toast 确认：沿用页面既有的 `window.toastMsg`（`addToPlaylist` / `addHotToPlaylist` / `npAdd` 已覆盖），本轮未改播放引擎，导出/导入/复制的反馈也复用同一 Toast。线上实证点击 `.hot-add` 得到「已加入「我的收藏」：…」。

## 二、新增 URL / 文件

| 路径 | 说明 |
|---|---|
| `/manifest.webmanifest` | PWA 清单（Content-Type `application/manifest+json`） |
| `/sw.js` | 音乐页静态壳 Service Worker |
| `/music-save.js` | 引导 + 歌单保存逻辑，仅音乐页引用 |
| `/music-save.css` | `--ms-*` 前缀独立样式，仅音乐页引用 |
| `/icons/icon-192.png`、`/icons/icon-512.png` | 本地生成 PWA 图标 |
| `scripts/gen_pwa_icons.py` | 图标生成脚本（开发期工具，产物为纯静态 PNG） |

改动：`frontend/music.html`（head 引用 + 3 处静态 UI + 尾部 script）、`frontend/_headers`（`/sw.js`、`/manifest.webmanifest` 两段响应头）。

## 三、验收结果

- **线上 HTTP**：`/music` 200；manifest / sw.js / music-save.js / music-save.css / 两个图标 **7/7 全 200**；旧页 `/ /forum /tools /novel /game /admin /login /nav /blog` **9/9 全 200**。
- **Edge CDP 手机模拟（390×844 触屏）线上 30 项 + 补充 13 项全过**：
  - manifest 字段/深蓝主题/图标、PNG 签名与尺寸、仅音乐页引用新 CSS/JS、theme-color、apple-touch-icon。
  - 安装引导条与按钮可见（44px）、iOS / 微信 / Android 三端文案分别实测正确、standalone 逻辑存在。
  - 首次轻提示可见 → 关闭写入 localStorage → reload 不再出现；本机保存提示文案到位；按钮最小 44px；无横向滚动。
  - SW 注册激活、脚本为 `/sw.js`、缓存名 `kuhai-music-v1`、缓存条目全在白名单内、**无 `/api/*`**、**无旧页资源**、`POST /api/settings` 后仍无 API 缓存。
  - 导出：真实下载 JSON 文件且含 `app/version/exportedAt/lists/active`；导入：粘贴导入新增 1 张歌单 2 首歌、状态/Toast 反馈正确、重复导入幂等；复制清单与复制链接均走 clipboard 成功路径（另有 execCommand 与「选中手动复制」两级兜底）。
  - 添加/收藏按钮真实点击后 Toast「已加入「我的收藏」：…」。
  - **零 console 报错、零异常**。本地同套脚本 30/30 全过（本地 CORS 报错来自 127.0.0.1 访问 api.kuhai.de5.net，线上为 0）。
- **外部请求**：本轮未引入任何外部 CDN / 字体 / 图标库 / 图片。页面会请求 `api.kuhai.de5.net` 的业务接口（旧页既有，SW 不缓存）与 Cloudflare Pages 平台注入的 `static.cloudflareinsights.com` beacon（全站行为，旧页同样有）。
- **既有校验器**：`check_newpages.py` 43 页 0 不合格、`check_games_aggregate.py` 全部通过；`check-agents.sh` 34 项全过。
- 未改 `common.js`、未碰后端/密钥/D1、未执行 `wrangler deploy`（`git diff` 范围已核对）。

## 四、过程中发现并修复的问题

1. **SW 首次访问无缓存**：最初 install 不做预缓存，只有第二次访问（页面被 SW 控制后）才会填充。改为 install 期白名单预热（`Promise.allSettled` 容错），首次访问即可离线回退。
2. **复制在 headless 被拦**：`clipboard.writeText` 需用户手势 / 剪贴板权限，CDP 里 `Runtime.evaluate` 触发的 click 不满足。给浏览器授予 clipboard 权限并用 `Input.dispatchMouseEvent` 真实点击后走通；同时把代码兜底从「报错」改为「放入粘贴框并选中、提示手动复制」，避免用户看到红色错误。
3. **测试环境污染**：Edge profile 复用导致 `ms_hint_closed_v1` 与测试歌单残留，脚本开头先清理再 reload，保证「首次访问」语义。
4. **git 推送通道抖动**：SSH 别名与 HTTPS 均偶发 `RPC failed / Connection died`，重试后成功，未用 force。

## 五、平台级限制（如实标注）

- `/manifest.webmanifest` 的 `Content-Type` 与 `max-age=0` 由 `_headers` 生效（实测 `application/manifest+json`）；但 **`/sw.js` 的 Cache-Control 被 Cloudflare Pages 覆盖为 `max-age=14400, must-revalidate`**（平台对 Service Worker 脚本的特殊策略），`_headers` 里写的 `max-age=0` 未生效。SW 更新依靠 bump `VERSION` 常量 + 浏览器自身的 SW 更新检查，不影响本轮功能；如日后需要更强的新鲜度保证，可在 CF 控制台为该路径设规则。
- CF Web Analytics beacon 为站点层面注入，仓库内无法关闭；`/desktop` 与旧页均有，非本轮引入。

## 六、跳过 / 失败 / 回滚

- 跳过：无；失败页：无；旧页异常：无；未发生回滚；未决 L2：无。
- **回滚方式**：`git revert -m 1 c730d27` 后 push（合并提交，会一并撤销本轮 9 个文件改动）；SW 需在浏览器端注销（`navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()))`）或等待其更新；D1 / 后端无需回滚。整仓兜底备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-085039.tar.gz`（160MB，改动前）。

## 七、起床后人工待办

1. 真机 Android Chrome 走一遍「安装到桌面」，iOS Safari 走一遍「分享→添加到主屏幕」，微信里看提示文案。
2. 真机导出一次歌单 JSON、换浏览器/清缓存后导入，确认歌单与当前播放不受影响。
3. 确认离线首次打开（飞行模式）能显示音乐页静态壳。
4. 观察一段时间后决定是否给 `/nav` 加「苦海音乐 PWA」入口、是否升级 SW `VERSION`。
5. 沿用既有待办：GSC/Bing 提交 sitemap、审核模板、发群、`logs/decision-needed.md` 决定是否关 CF Web Analytics。

## 八、产物路径

- PWA：`frontend/manifest.webmanifest`、`frontend/sw.js`、`frontend/icons/icon-{192,512}.png`、`scripts/gen_pwa_icons.py`
- 页面/样式/脚本：`frontend/music.html`、`frontend/music-save.css`、`frontend/music-save.js`
- 配置：`frontend/_headers`
- 本总结：`logs/final-summary-music-save.md`
- 验收脚本（临时，未入库）：`/tmp/ms-cdp.mjs`、`/tmp/ms-online2.mjs`、`/tmp/ms-server.py`
