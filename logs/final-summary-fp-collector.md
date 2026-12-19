# 访客指纹采集上线记录（2026-12-19 18:15）

## Cloudflare 资源（老周 Chrome 扩展 + 控制台操作）
- Worker：`kfp`，当前活动版本 `204932cd`（Dashboard 手动部署，代码=仓库 `fp-worker/worker.js`）
- KV 命名空间：`kfp-data`，ID `4033877b1a3343c88e3d09914c13edab`；绑定变量 `FP_KV`（生产+预览）
- 路由：`kuhai.de5.net/__fp`（zone `kuhai.de5.net`，失败模式 closed）
- 行为：`POST /__fp` 写入 `fp:<base36 时间戳>:<随机6位>` JSON，TTL 30 天；`OPTIONS` 204 + CORS `*`；`GET` 405；其他路径 404；`console.log('FP ...')`。

## 站点侧改动
- `frontend/fp.js`（3025 B）：浏览器指纹采集（UA/平台/语言/CPU/内存/屏幕/DPR/时区/插件/cookie/webdriver/网络类型/canvas/WebGL/音频/RTC 候选），2 s 后 `sendBeacon('/__fp')`。
  - 修正原脚本 bug：`getFloatFrequencyData()` 返回 undefined 导致音频指纹始终缺失；改为先取 `Float32Array` 再 `join`/FNV 哈希（实测产出 `audio`）。
- 73 个 `frontend/**/*.html` 在 `</body>` 前注入 `<script src="/fp.js?v=20261219b"></script>`（未注入：`vendor/*`、`googledd2c7e6ba7999814.html`）；`index.html` 与 `desktop.html` 保持逐字节一致。
- `frontend/_headers` 增加 `/fp.js` 立即重验证规则；实际响应 `cache-control: public, max-age=14400, must-revalidate`（Pages 默认覆盖，不影响）。
- `kuhai_reader_apk/reader-download/index.html` 与 `frontend/download/index.html` 逐字节同步。
- Worker 源码与说明留档：`fp-worker/worker.js`、`fp-worker/README.md`。

## 提交与备份
- 主站：`f5d5e04` feat(fp) 全站接入 → `3df2d6a` fix(fp) 音频修复/版本 b
- 阅读器：`76e4cfe4a` 模板同步 → `4a4416122` 同步 b
- 改前备份：`simple_forum_cf-20261219-175455.tar.gz`（246,629,995 B）、`kuhai_reader_apk-20261219-175455.tar.gz`（584,881,907 B）

## 验证
- 线上 5 个代表页面 `/`、`/workbench`、`/download/`、`/novel`、`/music/` 均含 `fp.js?v=20261219b`；`/fp.js` 200（3012 B，修复后 3025 B）。
- Chrome 打开 `https://kuhai.de5.net/`：加载 `fp.js?v=20261219b` 200；KV 新增条目 `fp:mxu9g332:xz7v7y`，`client` 含 `ua/platform/langs/hc=8/dm=16/sw=1920/sh=1080/tz=Asia/Shanghai/plugins/cookieEnabled/webdriver=false/conn/canvas=3fb0497d/glv=Google Inc. (Intel)/glr=ANGLE (Intel, Iris Xe)/audio=220e89d/rtc=[…, "120.243.195.13", "0.0.0.0"]`。
- 线上 `curl`：`GET /__fp` 405、`OPTIONS /__fp` 204、`POST /__fp` 204。
- `scripts/check_newpages.py` 46 页 0 不合格；`check-agents.sh` exit 0（通过 33 / 警告 2 / 失败 0）。
- 提示：`request.cf` 里 `ip` 来自代理链路（本轮为 HK 节点 18.163.165.175 / 95.40.225.190），`rtc` STUN 中的 `120.243.195.13` 为出口的运营商地址；`rtc` 数组含 mDNS/哈希碎片，属原脚本正则行为，未改。
