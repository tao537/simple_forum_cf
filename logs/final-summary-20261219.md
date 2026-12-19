# 2026-12-19 离校前收口（final-summary）

> 执行时间：2026-12-19 13:01–13:30（Asia/Shanghai）
> 轮次：老周「12-19 离校前收口」两阶段指令（先只读核对 → 确认无偏差后执行）
> 说明：只陈述已实测的结果；未做的事单独标注。报告/日志内不含任何口令、token。

## 一、第一阶段：只读核对结果（11:21–13:01）

| 项 | 预期 | 实测 | 结论 |
|---|---|---|---|
| 主站 `simple_forum_cf` | `main @ 0e3a937`（代码 `df988e2`），干净，远端一致 | `0e3a937`，`git status` 空，`ls-remote` = `0e3a937` | ✅ |
| 阅读器 `kuhai_reader_apk` | `main @ 8af2b94`（代码 `d1daa81`），干净，tag `v10.0-kuhai.1` | `8af2b94`，branch `main`，干净，`ls-remote` = `8af2b94`，tag 在本地与远端 | ✅ |
| 产物 | `dist/app-release.apk` 34,439,091 B / sha `7badd7d7…1eef`；debug / SHA256.txt / BUILD_INFO.md 在 | 全部一致 | ✅ |
| keystore | `keystore/kuhai-release.jks` 在（不打印口令） | 在（2,726 B） | ✅ |
| 配置 | `ads.json` `adEnabled=false`/`provider=none`；三份 `version.json` 一致 | 一致（站点 `frontend/download/`、`kuhai_reader_apk/version.json`、`reader-download/version.json`） | ✅ |
| 忽略 | `dist/`、`keystore/` 不入库 | `.gitignore:51 /dist/`、`:52 /keystore/` | ✅ |
| 线上 | 全 200 | 16 个 URL 全 200（见 §三） | ✅ |
| `docs/ad-platform-prep.md` | 若存在则更新为暂缓 | **两个工程都不存在** | 未新建，只在本文记录暂缓（见 §二.4） |

**无阻塞偏差**，按原计划进入第二阶段。

## 二、第二阶段执行结果

### 1. P0-1 GitHub Releases `v10.0-kuhai.1` ✅

- Release：https://github.com/tao537/kuhai_reader_apk/releases/tag/v10.0-kuhai.1 （API id `488793028`，name「苦海阅读 v10.0-kuhai.1」，`draft=false`，`prerelease=false`，tag `v10.0-kuhai.1`）。
- body 已写明：基于 Futon 10.0（GPL-3.0）；对应源码=本仓库该 tag；`app-release.apk` SHA-256 `7badd7d75063c5f06a5085ed7921ca848ea53834c33f9e9270711ffaf4bc1eef`；大小 34,439,091 B；安装说明；官网下载页；不预置盗版源；广告位默认关闭、未接广告 SDK；免责声明/许可指引。
- 资产（API 读回 `state=uploaded`）：

| 资产 | 大小 | digest（API） | URL |
|---|---|---|---|
| `app-release.apk` | 34,439,091 B | `sha256:7badd7d7…1eef` | https://github.com/tao537/kuhai_reader_apk/releases/download/v10.0-kuhai.1/app-release.apk |
| `SHA256.txt` | 172 B | `sha256:f3691911…fc62d` | https://github.com/tao537/kuhai_reader_apk/releases/download/v10.0-kuhai.1/SHA256.txt |

- **下载核对**：从 Release URL 下载 `app-release.apk`（断点续传，最终 34,439,091 B），`sha256sum` = `7badd7d75063c5f06a5085ed7921ca848ea53834c33f9e9270711ffaf4bc1eef`，与 `dist/app-release.apk` 一致；下载 `SHA256.txt` 与 `dist/SHA256.txt` `diff` 无差异。

### 2. P0-2 备份与异机提醒 ✅

- 改前备份（`/home/zhong/Disk_C/ai/backup/`）：
  - `simple_forum_cf-20261219-130253.tar.gz`（246,613,086 B，13:03 完成）
  - `kuhai_reader_apk-20261219-130254.tar.gz`（584,867,674 B，13:04 完成）
- 确认 `dist/`、`keystore/` 仍在 `.gitignore`（不入库）。
- ⚠️ **需老周人工**：把 `kuhai_reader_apk/keystore/kuhai-release.jks`、`keystore/signing-info.local.txt`（签名口令，未打印）、`dist/app-release.apk`、`dist/SHA256.txt` 另拷到手机 / 加密网盘 / U 盘。丢失 keystore 将无法同签名升级。

### 3. P1 下载页加 GitHub Releases 入口 ✅

- 改动（最小）：下载页在「苦海阅读 GitHub 开源仓库」卡片下方新增「GitHub Releases — 直接下载 v10.0-kuhai.1 安装包与校验文件」卡片（复用 `.dl-repo` 样式，无 CSS 变更，无 JS 逻辑变更）。
- 同步文件（改前改后均逐字节一致）：
  - `simple_forum_cf/frontend/download/index.html` → commit `bbe2b4d`（`feat(download): 下载页增加 GitHub Releases 入口`），已推 `main`
  - `kuhai_reader_apk/reader-download/index.html` → commit `992a654`（`docs(download): 下载页模板增加 GitHub Releases 入口`），已推 `main`
- `version.json` 未改（三份未动）；未改 `common.js`；未 bump 资源版本（HTML 直发）。
- 线上发布：push 后轮询 `/download/?x=…`，第 2 次（约 20 秒）命中 `releases/latest`；线上 HTML 含「GitHub Releases — 直接下载 v10.0-kuhai.1 安装包与校验文件」。
- Edge CDP 抽查（1440×900 桌面 / 390×844 手机，`/download/`）：
  - `rel=true`，`href=https://github.com/tao537/kuhai_reader_apk/releases/latest`，`target=_blank`；`repo=true`；`cards=2`；`overflowX ≤ 0`；`ver=v10.0-kuhai.1`；**console errs=0**；截图 `/tmp/dl-release-desktop.png`、`/tmp/dl-release-mobile.png`（手机截图人工看过：两卡片依次排列、文字换行正常、无重叠）。

### 4. P0-3 广告与域名（只记录，未执行变更）✅

- 老周决定：现阶段不实名、不接广告、不用家长账号；广告平台准备取消；不注册/不挂靠任何需实名主体；阿里云域名实名暂缓，域名继续 `kuhai.de5.net`。
- `ads.json` **未改**：`adEnabled=false`、`provider=none`，`adUnitIds` 全空；未写入任何真实 AppID/广告位/收款信息。
- 域名/DNS **未动**；未做任何实名或托管变更。
- `docs/ad-platform-prep.md` 两个工程均不存在 → 未创建；仅在本日志记录「暂缓，等成年/自有主体后再评估 uni-ad / AGD Pro / 穿山甲」。

### 5. P2 离校值守确认 ✅

- `simple_forum_cf/docs/unattended-rules.md` 仍在：**DSH = 常驻调度/监督/控制方；WorkBody = 执行方**；返校期间只做只读巡检（`scripts/auto-check.mjs`）+ 隔离分支草稿；禁止 push main / deploy / 改密钥 / 删数据。
- 未安装、未启用任何 systemd timer；未做任何自动登录或自动发布。

### 6. 回归与校验

- `python3 scripts/check_newpages.py` → **46 页，0 页不合格**。
- `bash /home/zhong/Disk_C/ai/check-agents.sh` → 退出码 **0**（通过 33 / 警告 2 / 失败 0）。
- 线上 16 个 URL 全 200：`/`、`/workbench`、`/download/`、`/download/version.json`、`/sitemap.xml`、`/robots.txt`、`api.kuhai.de5.net/`、`/forum`、`/tools`、`/novel`、`/game`、`/music`、`/admin`、`/login`、`/nav`、`/blog`。
- 远端：主站 `main` = `bbe2b4d`（+ 本日志提交）；阅读器 `main` = `992a654`；两仓工作区干净。

## 三、人工待办（非 AI 可代办）

1. **keystore 与签名材料拷出**（`kuhai-release.jks`、`signing-info.local.txt`、`dist/app-release.apk`、`dist/SHA256.txt` → 手机/加密网盘/U盘）。
2. B站 Toy 资格申请（文案：`simple_forum_cf/toypublish/资格申请文案.md`，未发帖）。
3. GSC / Bing 提交 `https://kuhai.de5.net/sitemap.xml`（sitemap 线上 200）。
4. 模板 UGC 登录闭环（未动）。
5. 站外问答 3–5 篇。
6. 返校期间如需无人值守：确认由 DSH 按 `docs/unattended-rules.md` 发起只读巡检（AI 不装 timer、不自动发布）。

## 四、最终状态（2026-12-19 13:30 前）

- 两仓干净、远端一致：主站 `main` `bbe2b4d` + 本日志提交；阅读器 `main` `992a654`。
- 线上全 200，下载页含 GitHub Releases 入口。
- Release `v10.0-kuhai.1` 已上线：2 个资产、大小与 SHA-256 均核对一致。
- 备份已完成（`simple_forum_cf-20261219-130253.tar.gz`、`kuhai_reader_apk-20261219-130254.tar.gz`）。
- 广告/域名：未改（暂缓）；`ads.json` 保持 `adEnabled=false` / `provider=none`。
