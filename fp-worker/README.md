# fp-worker（kfp）

- Worker 名称：`kfp`（2026-12-19 18:28 部署版本 `553b9724`，v3）
- 路由：`kuhai.de5.net/__fp`（zone `kuhai.de5.net`，失败模式 closed）
- KV 绑定：变量名 `FP_KV` → 命名空间 `kfp-data`（ID `4033877b1a3343c88e3d09914c13edab`）
- 数据：每条 `fp:<base36 时间戳>:<随机>`，TTL 30 天；`console.log('FP ...')` 可在 Worker 日志查看
- 客户端：`frontend/fp.js?v=20261219d`（由 73 个站点 HTML 底部引入；`reader-download/index.html` 同步）
- 部署方式：2026-12-19 通过 Cloudflare 面板手动粘贴，仓库源码以此文件为准（控制台改动请同步回本文件）。

## 记录结构（v3）

服务端（Worker）：
- `ts`（ISO 时间）、`ip`（cf-connecting-ip）、`ua`、`lang`、`ref`
- `skewMs`：服务器收到时刻 − 客户端 `ct`（毫秒，含网络延迟，仅作时序旁证）
- `cf`：`country/region/regionCode/city/postalCode/continent/colo/latitude/longitude/timezone`、`asn/asOrganization`、`tls/cipher/proto/rtt/acceptEncoding`；TLS ClientHello 特征 `tlsHelloLen/tlsRand/tlsExt1/tlsExt1Le`（存在才写）；`botScore/botVerified` 仅在套餐返回 `cf.botManagement` 时写入，没有则跳过

客户端（`frontend/fp.js`，约 2.3 s 后 `sendBeacon('/__fp')`）：
- 基础：`ua/platform/langs/hc/dm/sw/sh/saw/sah/cd/dpr/iw/ih/ow/oh/tz/tzo/plugins/cookieEnabled/webdriver/conn`、`canvas/glv/glr/audio`
- 浏览器/系统识别：`browserGuess`（360安全/360极速/微信/QQ/搜狗/猎豹/百度/小米/vivo/华为/Opera/Edge/Firefox/Chrome/IE/Safari）、`osGuess`（Win7/Win8/Win8.1/Win10-11/Android/iOS/macOS/Linux）、`win7Ua`（`Windows NT 6.1`）
- 持久标识：`vid`（localStorage `kfp_vid_v1` + cookie `kfp_vid`，365 天）；`vidLs` / `vidCookie`（分别记录两侧当前值）、`vidConsistent`（两侧是否一致）、`vidTs` / `vidAgeDays`（首次写入时间与天数）——清掉其中一侧也能从另一侧恢复并标记不一致
- 权限与能力：`caps`（ls/idb/sw/caches/secure/notif/cookie/locks/bc）、`perm`（notifications/geolocation/camera/microphone/clipboard-read/clipboard-write/persistent-storage/push/midi 的 state，不弹窗）
- 反自动化：`chrome/chromeKeys/plugN/mimeN/mime/uad`
- 导航/屏幕：`dref/hlen/vis/hidden/focus/sx/sy/maxim/scrExt/orient`、`mq`（srgb/p3/rec2020/dark/hdr/rmotion/rcontrast/inverted/forced/pfine/phover/anyfine）
- 字体：`fonts`（canvas 宽度比对，含 中文常用字体 + 西文字体，`fontW` 为基准宽度）、`fontsCheck`（`document.fonts.check()` 对 9 个关键字体的补充结果；Linux 下可能因 fontconfig 别名全部返回 true）
- 编解码：`codecs`（H.264/HEVC/AV1/VP8/VP9/MP3/AAC/Opus/Vorbis/FLAC 等 `canPlayType`）
- 设备特性：`feat`（touch/传感器/手柄/蓝牙/USB/NFC/HID/Serial/Battery/WebGPU/XR/share 等）、`bat`（电池）、`dev`（媒体设备数量与可用标签）、`quota/usage`
- 键盘布局：`kbd/kbdN`（`navigator.keyboard.getLayoutMap()`）
- UA-CH 高熵：`uadHe`（arch/bits/model/platformVersion/uaFullVersion/fullVersionList）
- RTC：`rtc` = `{n, stun[], host[], list[{t:typ,a:addr,p:port,r:raddr}]}`（`stun` 为 srflx 公网 IPv4；host 通常是 mDNS 名）
- 扩展探测：`ext`（7 个已知 ID，每个只探测 1 个高概率 web-accessible 资源；未声明可访问资源的扩展无法探测，Chrome 会在 console 输出 `Denying load of chrome-extension://…` 之类的拒绝错误，属预期；已删掉无法探测的 Tampermonkey/LastPass/1Password/GoogleDocsOffline 以降噪）
- 时钟：`ct`（客户端发送时刻）、`el`（脚本启动到发送的毫秒数）

## 已知边界

- `botManagement.score`、TLS ClientHello 字段依赖 Cloudflare 套餐/请求上下文，取不到时字段缺省，不报错。
- 扩展列表在 `frontend/fp.js` 的 `EXT_PROBES`，按「标签、ID、候选路径」维护；每个 ID 只探测 1 次，平均每次页面加载约 6 条 console 拒绝错误（v3 首版约 22 条）。360 系目前收录 `glcimepnljoholdmjchkloafkggfoijh`（360 Total Security / 360 网盾），候选路径为通用猜测，可能漏报；有确切 ID/路径时直接追加。
- `stun` 依赖 STUN 可达性（`stun.cloudflare.com:3478` / `stun.l.google.com:19302`）；不可达时 `stun` 为空。
- `kbd` 依赖 `navigator.keyboard`（Chromium 系），其他浏览器缺省。
- `vid` 是随机 ID，非硬件序列号；清站点数据或换浏览器/隐身模式会变。
