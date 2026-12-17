# [苦海自动任务][完成] 新增 2FA 验证码生成器（TOTP / HOTP）

时间：2026-12-17 10:21 – 10:50（Asia/Shanghai）
总状态：**全部完成并上线**，P0 全落地，无跳过、无回滚
分支：`main`，commit `0335047`（`0a73b07..0335047`），SSH 通道 `git push origin main` 成功

> **[需你决定] 沿用上轮未决 L2（本轮未触碰）**：是否把 `/` 指向 `/desktop`、是否把 `/desktop` 收进 sitemap。
> 本轮新增 URL：`https://kuhai.de5.net/tools/totp`

## 第一步：状态确认与备份

- 已读 `../AGENTS.md`、`HANDOFF.md`、`logs/final-summary-desktop-os-v2.md`，按约定先 `git pull --rebase`（HTTPS 通道 `Already up to date`），工作区干净。
- 改动前整仓备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-102652.tar.gz`（`box backup`，成品 160MB，自校验 5785 项通过）。
- 未改 `common.js`、未改后端、未碰密钥 / D1 / KV / 旧页业务逻辑，无需 bump `common.js?v=`、无需 `wrangler deploy`。

## 第二步：新增文件

| 文件 | 说明 |
|---|---|
| `frontend/tools/totp.html` | 独立静态页（唯一 title/description/canonical/H1，说明正文 643 字，FAQ 6 条） |
| `frontend/2fa.css` | 仅本页引用的独立样式，沿用 `--sp-*` 配色变量，不污染旧 CSS；`/*` 与 `*/`、花括号配平自检通过 |

遵循新页体系：引用 `/static-pages.css` + `/static-pages.js`，无第三方 CDN、无 `fetch`、无 `/api/` 调用，`check_newpages.py` 禁词零命中。

### 功能（纯前端 Web Crypto，密钥不上传）

- **TOTP（RFC 6238）**：Base32 密钥 → HMAC → 动态截断；算法 SHA-1 / SHA-256 / SHA-512，位数 6 / 8，周期 30 / 60 秒。
- **HOTP（RFC 4226）**：可填计数值，「生成下一个」自增推进。
- **otpauth 配置链接**：粘贴 `otpauth://totp|hotp/...` 自动识别 secret / issuer / algorithm / digits / period / counter 并回填表单（只做字符串解析，不访问任何地址）。
- **实时展示**：大号验证码（分组显示、复制为纯数字）、SVG 倒计时环 + 剩余秒数、进度条、下一组预览，周期切换自动重算；页面隐藏后切回立即校准。
- **本机账户**：主动点「保存到本机」才写 `localStorage`（`kuhai_2fa_accounts`），支持使用 / 删除 / 清空全部；明确提示共用电脑用完删除、不跨设备同步。
- **页面可读说明**：讲清 TOTP/HOTP 原理、参数选择、密钥等价半个凭证、时间校准，不替代正规验证器与备份码管理。

## 第三步：站内入口（4 处，各加 1 行 / 1 卡）

| 位置 | 改动 |
|---|---|
| `frontend/tools.html` | 「站点入口」加 🔐 卡片 + 「独立工具页」加链接（共 2 处） |
| `frontend/nav.html` | SITE 卡加「2FA 验证码」 |
| `frontend/desktop.js` | 办公效率文件夹加入口（`node --check` 通过） |
| `frontend/sitemap.xml` | `python3 scripts/gen-sitemap.py` 重新生成，**54 → 55 URL**，仅新增 `/tools/totp` 一行 |

## 验收结果

| 项 | 结果 |
|---|---|
| 既有校验器 | `check_newpages.py` 全 20 页 0 不合格（totp 说明 643 字 / FAQ 6）；`check_games_aggregate.py` 全通过；`check-agents.sh` 34 项通过；sitemap XML 合法 55 URL |
| 本地 CDP（http://127.0.0.1:8899） | **38/38**：RFC 6238 SHA-1 五个时间点（287082 / 081804 / 050471 / 005924 / 279037）、SHA-256 8 位 46119246、SHA-512 8 位 90693936、RFC 4226 HOTP 755224 → 287082、URI 解析、保存/使用/删除、倒计时环/进度条/下一组、桌面与手机无横向溢出、零 console 报错 |
| 线上 CDP（https://kuhai.de5.net/tools/totp） | 首次 36/38（页面与 CSS 首次加载时序），**复跑 38/38** 全过，同上全部向量与交互 |
| 线上 HTTP | `/tools/totp`、`/tools/totp.html`、`/2fa.css` **3/3 200** |
| 旧页回归 | `/ /portal /nav /forum /tools /novel /game /music /admin /login /blog /games /desktop /templates` **14/14 200** |
| 线上内容 | tools 入口 2 处、sitemap 1 条、nav 1 处、desktop.js 1 处、canonical 正确、页面无第三方外链资源 |
| 后端旧接口 | `/`、`/api/settings`、`/api/blogs`、`/api/templates` 全 200；`/api/proxy` 400 为缺 `target` 参数的预期校验响应，非回归 |

## 过程中发现并修复 / 处理的问题

1. 测试脚本首个 SHA-256 向量密钥写错（用了 48 字符而非 52 字符 Base32），核对 RFC 6238 密钥后修正测试向量，**页面算法本身无需改动**；同时补了 SHA-512 向量。
2. `parseUri` 算法名规范化补强：`SHA256` / `SHA-256` / `sha_256` 统一成 `SHA-256`，避免 `SHA--256` 回退默认算法。
3. HTTPS 推送通道 `git push https://github.com/...` 连续两次 `RPC failed`（curl 56 / curl 52），`http.version=HTTP/1.1`、改走 7890 代理均失败；最终 **SSH 通道 `git push origin main` 成功**（`git ls-remote origin main` = `0335047`），未使用 force push。
4. Pages 发布前新 URL 首次 404，等待构建后 3/3 200；线上 CDP 首次因首次加载时序 36/38，复跑 38/38。

## 跳过 / 失败 / 回滚

- 跳过：无；失败项：无（推送通道与首次加载时序均已解决）；未发生回滚。
- 未触碰：`common.js`、后端 `src/`、密钥 /.dev.vars、D1/KV 数据、旧页业务 JS/CSS、`_headers`、`automation/` 配置。
- **回滚方式**：`git revert 0335047` 后 `git push origin main`（纯新增页 + 4 个入口各 1 行，回退不影响任何旧页/接口）；整仓兜底备份 `simple_forum_cf-20261217-102652.tar.gz`。

## 起床后人工待办

1. **[需你决定]** 沿用：是否把 `/` 指向 `/desktop`、是否把 `/desktop` 收进 sitemap。
2. 真机手机实测：倒计时环、复制按钮（剪贴板权限）、otpauth 链接粘贴、本机账户保存/删除。
3. 用真实网站的两步验证密钥核对一次（注意只在可信设备上试，用完删除本机账户）。
4. 沿用：GSC/Bing 提交 55 URL sitemap、审核模板投稿、`marketing/` 草稿发群、`logs/decision-needed.md` 决定是否关 CF Web Analytics。
