# 指纹采集 v3.1 优化记录（2026-12-19 18:40）

## 目标
继续优化 v3：增加浏览器/系统识别、抗清理持久 ID、字体检查补充；减少扩展探测带来的 console 噪声；整理控制台代码格式。

## 客户端改动 `frontend/fp.js`（引用 `?v=20261219d`，73 页同步）
- 浏览器/系统识别：`browserGuess`（360安全浏览器 / 360极速浏览器 / 微信 / QQ / 搜狗 / 猎豹 / 百度 / 小米 / vivo / 华为 / Opera / Edge / Firefox / Chrome / IE / Safari）、`osGuess`（Win7 / Win8 / Win8.1 / Win10-11 / Android / iOS / macOS / Linux）、`win7Ua`（`Windows NT 6.1`）。
- 持久 ID 双写校验：同时维护 `localStorage.kfp_vid_v1` 与 cookie `kfp_vid`，新增字段 `vidLs`、`vidCookie`、`vidConsistent`、`vidTs`、`vidAgeDays`；清掉任一侧都能从另一侧恢复，并记录是否一致与首次写入时间。
- 字体补充：`fontsCheck` = `document.fonts.check()` 对 SimSun / Microsoft YaHei / SimHei / KaiTi / FangSong / PingFang SC / Noto Sans CJK SC / Arial / Times New Roman 的结果。
- 扩展探测降噪：`EXT_PROBES` 从 11 个 ID / 20 条路径压缩到 7 个 ID / 7 条路径（VimiumC、WebCopy、AdGuard、uBlockOrigin、uBlock、AdblockPlus、360TotalSecurity），删掉实测无法探测的 Tampermonkey、LastPass、1Password、GoogleDocsOffline。
- Worker 未改动（仍是已部署的 v3，`553b9724`）。

## 验证
- `node --check frontend/fp.js` 通过；线上 `/` 已加载 `fp.js?v=20261219d`（21,682 B）。
- Chrome 打开首页后 KV 新记录包含：`browserGuess: "Chrome/Chromium"`、`osGuess: "Linux"`、`win7Ua: false`、`vid: cc8d9642cde792e05cdef472a5b89230`、`vidConsistent: true`、`vidAgeDays: 0`、`fontsCheck`、`ext: ["VimiumC"]`、`rtc.stun: ["120.243.195.13"]`、`skewMs: 126`。
- 扩展探测 console 错误从约 22 条/页面降到约 9 条/页面（含页面控制台其它噪声），`pageerror` 0。
- `check_newpages.py` 46 页 0 不合格；`check-agents.sh` 退出 0（通过 33 / 警告 2 / 失败 0）。
- Cloudflare 编辑器：对已部署的 Worker 代码执行了格式化命令，编辑器当前显示的代码缩进正常；活动版本 `553b9724` 的逻辑未变，接口 `POST /__fp → 204`、`skewMs`/`cf` 字段均正常，未重新部署（纯展示层缩进，无逻辑变化）。

## 提交与备份
- 主站：`220052a` feat(fp) v3.1；阅读器：`bf0341785` chore(download) 同步 d 版引用。
- 改前备份：`simple_forum_cf-20261219-183634.tar.gz`（247,733,947 B）、`kuhai_reader_apk-20261219-182022.tar.gz`；改动后补做阅读器备份（见 `box backups`）。

## 已知边界
- `document.fonts.check()` 在 Linux 上因 fontconfig 别名可能对全部测试字体返回 true，应与 `fonts[]` 宽度比对一起看。
- `browserGuess` 是 UA 启发式，无法识别伪装 UA；`win7Ua` 只看 UA 字符串，不能当作确证。
- 扩展探测仍只能命中声明了静态 web-accessible 资源的扩展；每个 ID 现在只试 1 条路径，可能漏报，但 console 噪声更低。有确切 ID/路径时改 `EXT_PROBES` 即可。
- `vidAgeDays` 依赖客户端时间和首次写入时间，客户端改表可能导致偏差，只作旁证。
