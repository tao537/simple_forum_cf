# 苦海阅读 APK 公网分发：/download 下载页 + 分片静态托管（2026-12-18 04:30）

## 需求
把 `kuhai_reader_apk/dist/app-release.apk`（34,439,091 字节）放到可公网访问的位置：
优先 `frontend/download/app-release.apk`，失败改 `frontend/reader/app-release.apk`，仍失败记录并给出替代方案（不伪造 URL）；
同时把 `reader-download/` 模板（index.html + version.json + ads.json + icon.png）放到站点，回填两处 `version.json` 的 `apkUrl` 与校验信息。

## 结论：单文件直链不可行（Cloudflare Pages 硬限制 25 MiB）
- 先用 `wrangler pages deploy` 对临时目录做**预览探测**（分支 `probe-large-file`，未推 main、未污染 git 历史），Pages 直接拒绝：
  ```
  ✘ [ERROR] Error: Pages only supports files up to 25 MiB in size
    app-release.apk is 32.8 MiB in size
  ```
- 因此 `/download/app-release.apk` 与 `/reader/app-release.apk` 必然同样被拦；未把 34 MB 二进制提交进 git（否则 main 的 Pages 构建会失败、站点停留在旧版本）。
- 线上实测：`GET https://kuhai.de5.net/download/app-release.apk` → `404`（text/html，站点 404 页）；`/reader/` → `404`。
- 账号未开通 R2（`wrangler r2 bucket list` 报 `Please enable R2 through the Cloudflare Dashboard [code: 10042]`），令牌也没有 R2 / DNS 写权限；未动 R2 与 DNS。
- `ads.json` 等业务配置均未改；`wrangler` 只用于预览探测与查看部署列表，未 deploy 后端 Worker。

## 采用方案：同域静态分片 + 下载页本地合并（无需后端/R2/外部托管）
把 `dist/app-release.apk` 按 20 MiB 切成两片（每片 < 25 MiB），由静态下载页拉取、按字节拼接、校验 SHA-256 后触发保存为 `app-release.apk`：

| 文件（`frontend/download/parts/`） | 字节数 | SHA-256 |
|---|---|---|
| `app-release-10.0-kuhai.1.apk.part1` | 20,971,520 | `bc51fd1f71af2dfcb3c0f942e2fec65ec4db5b28e988fbe47d8dec9f31eb3c8c` |
| `app-release-10.0-kuhai.1.apk.part2` | 13,467,571 | `ead6fa7b4c78770a06688a833ba8a9ba90b7d4298b631d74cc70de643dcc7872` |
| 拼接结果 | 34,439,091 | `7badd7d75063c5f06a5085ed7921ca848ea53834c33f9e9270711ffaf4bc1eef`（与 `dist/app-release.apk` 一致） |

新增/修改文件（提交 `8f5b0f2`）：
- `frontend/download/index.html`：独立内联样式（`dl-` 前缀变量/类名），`<title>下载 · 苦海阅读</title>`、description、canonical `https://kuhai.de5.net/download/`、唯一 H1。
  - 读取 `./version.json`、`./ads.json`（`cache:'no-store'`），失败时用内置回退数据（与线上一致）。
  - `latest.apkParts` 存在时：点击按钮依次 fetch 分片 → 流式显示进度（已下载 MB / 32.8 MB）→ 大小校验 → 拼成 `Uint8Array` → WebCrypto SHA-256 与 `latest.sha256` 比对（不一致则取消并红字报错）→ `Blob` + `<a download="app-release.apk">` 保存；失败可重试按钮；提示「微信/QQ 内请改用系统浏览器」。
  - 无 `apkParts` 时退回 `apkUrl` 直链，方便以后换 R2/直链时只改 JSON。
- `frontend/download/version.json`：`apkUrl: "https://kuhai.de5.net/download/"`、`apkFileName: "app-release.apk"`、`apkParts[]`（URL/字节数/分片 SHA-256）；`sizeBytes 34439091`、`sha256 7badd7d7…1eef`、`versionName 10.0-kuhai.1`、`versionCode 100000`、`minAndroid`、`changelog` 不变；`sourceCodeUrl: ""` + `sourceCodeNote` 写明「待公开源码仓库」；`debug` 字段补注「仅本地验收，未上传」；`note` 记录 Pages 25 MiB 原因与后续换直链方法。
- `frontend/download/ads.json`、`icon.png`：与 `kuhai_reader_apk/reader-download/` 一致（`adEnabled=false`、`provider=none`，无密钥）。
- `frontend/_headers`：`/download/version.json` 强制 `max-age=0, must-revalidate`；`/download/parts/*` 长缓存 `max-age=31536000, immutable`（文件名带版本号）。
- 未改 `common.js`、`sw.js`（SW 白名单不含 `/download`，不拦截）、任何后端/数据库/密钥/D1。

## 验收
### 线上 curl（2026-12-18 04:27）
- `HEAD https://kuhai.de5.net/download` → `308` → `location: /download/`
- `HEAD https://kuhai.de5.net/download/` → `200`，`content-type: text/html; charset=utf-8`
- `HEAD /download/version.json` → `200`，`application/json`，`cache-control: public, max-age=0, must-revalidate`
- `HEAD /download/ads.json` → `200`；`HEAD /download/icon.png` → `200`，`content-length: 26440`
- `GET /download/parts/…part1` → `200`，`content-length: 20971520`，`content-type: application/octet-stream`，`cache-control: public, max-age=31536000, immutable`
- `GET /download/parts/…part2` → `200`，`content-length: 13467571`，同上缓存头
- `GET /download/app-release.apk` → `404`；`GET /reader/` → `404`（单文件直链确实不可用，未伪造）
- 线上拉取两片并拼接：34,439,091 字节，SHA-256 `7badd7d75063c5f06a5085ed7921ca848ea53834c33f9e9270711ffaf4bc1eef`，与 `dist/app-release.apk` 一致。

### 无头 Edge 149 端到端（CDP）
- 线上页面 https://kuhai.de5.net/download/ → http 自动跳 `/download/`：标题/版本 `v10.0-kuhai.1`/按钮「下载 APK · 32.8 MB」/源码「待公开源码仓库」/变体「通用版（universal）」正常；无横向溢出。
- 点击按钮 → 5.6 秒完成，浏览器实际保存 `app-release.apk` 34,439,091 字节，SHA-256 与原包一致；按钮变「重新下载 APK」、进度 100%、绿字成功提示、0 console 报错。
- 本地（127.0.0.1:8901，临时把 version.json 指向本地以测分片，测完恢复线上版）19 项检查全过：桌面 1280×900 两列、手机 390×844 单列 0 溢出、下载文件哈希一致、状态切换正确、0 console 报错。
- `python3 scripts/check_newpages.py`：46 页 0 不合格；`version.json` / `ads.json` 均为合法 JSON。

## 备份 / 回滚
- 改动前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-041653.tar.gz`、`kuhai_reader_apk-20261218-041717.tar.gz`。
- 站点回滚：`git revert 8f5b0f2`（会删除 `frontend/download/` 并还原 `_headers`）；备份解压亦可。
- 注意：`frontend/download/parts/*` 两片约 34 MB 已进入 git 历史（从 `8f5b0f2` 起）。仓库以后若瘦身需注意历史里的该大文件（不要 force push 重写 main）。

## 后续可选（若要 https://…/app-release.apk 单文件直链）
1. Cloudflare R2：需先在控制台开通 R2、建桶、绑自定义域名（如 `dl.kuhai.de5.net`），上传 `app-release.apk`；建议同时加 CORS 与正确 `Content-Disposition: attachment; filename="app-release.apk"`。开通后把 `frontend/download` 与 `kuhai_reader_apk` 两处（共三份）`version.json` 的 `apkUrl` 改为直链并删掉 `apkParts`，页面会自动走直链分支，无需改 HTML。
2. 其它支持 >25 MiB 的静态托管/对象存储（注意国内可达性：`*.github.io`、`r2.dev` 等直连不稳，最好自有域名）。
3. Cloudflare Pages Functions 也可流式拼接两片到 `/download/app-release.apk`，但会给静态站点引入服务端函数路由，本次按「不动后端/保持站点纯静态」未采用。
