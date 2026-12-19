# 访客指纹采集 v3 扩展记录（2026-12-19 18:32）

## 改动内容

### 浏览器端 `frontend/fp.js`（3025 B → 19539 B，引用版本 `?v=20261219c`）
- **持久标识**：`vid` = 随机 16 字节 hex，写入 `localStorage.kfp_vid_v1` + cookie `kfp_vid`（Path=/，Max-Age 365d，SameSite=Lax）；回访读取同一 ID。
- **字体指纹**：canvas 宽度比对 49 个字体（宋体/黑体/微软雅黑/楷体/等线/苹方/Noto CJK/文泉驿/AR PL 等 + 西文常见字体，含样本串 `mmmmmmmmmmlliWW苦海阅读0123`），输出 `fonts[]`、`fontN`、`fontW` 基准宽。
- **扩展探测**：`fetch('chrome-extension://<id>/<web-accessible 路径>')`（500 ms 超时/路径）探测已知 ID：VimiumC、WebCopy、AdGuard、uBlockOrigin、uBlock、AdblockPlus、Tampermonkey、LastPass、1Password、GoogleDocsOffline、360TotalSecurity（`glcimepnljoholdmjchkloafkggfoijh`，通用猜测路径）；命中写入 `ext[]`。
- **权限与能力**：`caps`（localStorage 读写 / IndexedDB / ServiceWorker / caches / isSecureContext / Notification / cookie / locks / BroadcastChannel）；`perm`（`navigator.permissions.query`：notifications、geolocation、camera、microphone、clipboard-read、clipboard-write、persistent-storage、push、midi，逐项 catch 不弹窗）。
- **键盘布局**：`navigator.keyboard.getLayoutMap()` → `kbd`（排序后的 `Code:key` 串，截 500 字）与 `kbdN`。
- **媒体设备**：`enumerateDevices()` → `dev`（ain/aout/vin/other 数量 + 有权限时的 labels，≤10 条）。
- **设备特性**：`feat`（触摸点数/ontouchstart、传感器构造是否存在、手柄数量/ids、bluetooth/usb/nfc/hid/serial/getBattery/gpu/xr/share）、`bat`（充电状态/电量/时间）、`quota/usage`。
- **编解码**：`codecs`（10 个视频 + 11 个音频 `canPlayType` 结果，键如 `v:mp4/avc1.42E01E`）。
- **屏幕高级项**：`mq`（srgb/p3/rec2020/dark/hdr/rmotion/rcontrast/inverted/forced/pfine/phover/anyfine）、`sx/sy/maxim/scrExt/orient`、`vis/hidden/focus`。
- **导航**：`dref`（document.referrer）、`hlen`（history.length）。
- **反自动化**：`chrome`、`chromeKeys`、`plugN/mimeN/mime`、`uad`（brands/mobile/platform）、`uadHe`（getHighEntropyValues：arch/bits/model/platformVersion/uaFullVersion/fullVersionList）。
- **RTC 结构化**：STUN 增加 `stun.cloudflare.com:3478`；解析 candidate 为 `rtc = {n, stun[], host[], list[{t:typ,a:addr,p:port,r:raddr}]}`（`stun` 为 srflx 公网 IPv4；`a` 去掉 `.local` 后的 mDNS UUID）。修复了首版解析正则因优先级为数字导致 `list` 恒空的 bug。
- **时钟**：上报时附 `ct = Date.now()`、`el`（启动到发送毫秒数）。
- 上报时机：异步采集（权限/键盘/媒体/电池/配额/UA-CH/扩展）全部完成或 2.6 s 超时后，等满 2 s 再 `sendBeacon('/__fp')`，保持与 RTC 候选收集兼容。

### 服务端 `fp-worker/worker.js`（部署版本 `553b9724`）
- `cf` 增加：`regionCode/postalCode/continent/colo/latitude/longitude`。
- TLS ClientHello 特征（存在才写）：`tlsHelloLen/tlsRand/tlsExt1/tlsExt1Le`。
- `botManagement`：仅当 `cf.botManagement.score` 为数字时写 `botScore`（及 `botVerified`），没有则跳过、不报错。
- 时钟偏移：`skewMs = 服务器收到时刻 − client.ct`（含网络延迟，作为时序旁证放在记录顶层；无 `ct` 时为 `null`）。
- 其余路由/CORS/405/404/TTL 30 天不变。

### 站点与模板
- 73 个 `frontend/**/*.html` 的引用由 `fp.js?v=20261219b` 升到 `fp.js?v=20261219c`。
- `kuhai_reader_apk/reader-download/index.html` 与 `frontend/download/index.html` 保持逐字节一致。
- `fp-worker/README.md` 更新为 v3 记录结构、边界说明。

## Cloudflare 部署
- 控制台编辑器粘贴时遇到 Monaco 自动缩进叠加（首次 insertText 产生逐行递增缩进），改用「去掉行首空白后粘贴」，编辑器内代码为扁平缩进但语法/逻辑与仓库文件一致；部署成功，活动版本 `553b9724`（18:28）。已写回仓库留档。
- KV 绑定 `FP_KV → kfp-data`、路由 `kuhai.de5.net/__fp` 均未改动。

## 验证
- `node --check`：fp.js、worker.js 均通过。
- 线上 `GET /__fp → 405`、`OPTIONS → 204`（ACAO `*`）、`/__fp/x → 404`、`POST /__fp → 204`。
- 线上首页两次打开（`?v3live=...`）后在 KV 看到新记录（键 `fp:mxua16bi:v2dswz` 等）：
  - 服务端：`skewMs: 66`；`cf.colo: HKG`、`postalCode: 999077`、`continent: AS`、`lat/lng`、`tlsHelloLen: 2151`、`tlsRand`、`tlsExt1`、`tlsExt1Le`；无 `botScore`（免费套餐无 botManagement，按预期跳过）。
  - 客户端：`vid: cc8d9642cde792e05cdef472a5b89230`（localStorage + cookie 均在，多次访问保持一致）；`fonts`（14 个，含 Linux 下的 SimSun/SimHei 别名和 Noto CJK）、`fontW`、`codecs`、`feat`、`uad`/`uadHe`（Chrome 156.0.8078.47 x86_64）、`perm`、`kbdN: 48`、`kbd`、`dev{ain:1,aout:1,vin:1}`、`bat`、`quota/usage`、`rtc.stun: ["120.243.195.13"]`、`rtc.list`（2 host mDNS + 1 srflx）、`ext: ["VimiumC"]`、`ct`、`el: 2002`。
- 页面 `pageerror` 0；console 每个页面约 22 条 `Denying load of chrome-extension://…` / `Failed to load resource`（扩展探测失败的预期副作用，仅影响开发者控制台，不影响页面）。
- `check_newpages.py` 46 页 0 不合格；`check-agents.sh` 退出 0（通过 33 / 警告 2 / 失败 0）。

## 提交与备份
- 主站：`3beda11` feat(fp) v3（+ 本日志提交）；阅读器：`74215667d` chore(download) 同步 c 版引用。
- 改前备份：`simple_forum_cf-20261219-182021.tar.gz`（247,355,198 B）、`kuhai_reader_apk-20261219-182022.tar.gz`（584,890,593 B）。

## 已知边界
- 扩展探测只能命中声明了静态 web-accessible 资源的扩展（动态 URL 或未声明的会漏报；Tampermonkey、Playwright 扩展实测不可探测；VimiumC 实测可探测）。360 系目前只收录 `glcimepnljoholdmjchkloafkggfoijh`（360 Total Security / 360 网盾），路径为通用猜测，若有确切 ID/路径可在 `EXT_PROBES` 追加。
- 字体探测在 Linux 上可能把 fontconfig 别名（如 SimSun、SimHei）计为已安装；在 Windows 上才是真实字体。
- 页面不活跃/最小化时 `ow/oh/vis/focus` 会反映隐藏状态（测试脚本里曾出现 `ow:0`），真实访问为可见状态。
- `skewMs` 包含请求链路耗时，不是纯时钟差；仅作旁证。
