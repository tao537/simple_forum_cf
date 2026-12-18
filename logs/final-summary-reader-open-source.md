# 总结：苦海阅读源码仓库公开（2026-12-18 12:45–12:55）

## 结果
- 新建公开仓库 **https://github.com/tao537/kuhai_reader_apk**（GitHub API 创建，`private=false`，默认分支 `main`，描述「苦海阅读 — 基于 Futon（Kotatsu 分支）的 Android 开源阅读器，GPL-3.0」，主页 `https://kuhai.de5.net/download/`，topics：android/kotlin/reader/manga-reader/novel-reader/kotatsu/futon/open-source/gplv3）。
- 源码 `main` @ `50ff5b5`（开源整理提交），保留上游 Futon `4d801fa` 起完整历史（fetch upstream --unshallow，共 5270 个提交，`.git` 约 118 MB pack）；`upstream` 指向 `AppFuton/Futon`，`origin` 指向新仓库。
- 本地分支 `kuhai` → `main`；开源整理：README 补仓库入口/`main` 分支/源码义务说明、`version.json` 与 `reader-download/version.json` 回填 `sourceCodeUrl=https://github.com/tao537/kuhai_reader_apk`、下载页源码项改为可点击链接（JS 兜底同步）、README/BUILD_APK/构建脚本/日志中的 `/home/zhong/...` 本机路径通用化。
- 仓库安全核查：远端 `main` 树无 `keystore/`、`*.jks`、`signing-info*`、`local.properties`、`dist/`、`.env`、私钥（`sensitive_matches=0`）；文档/日志/脚本无口令/令牌/广告密钥；`ads.json` 全空占位；`.github` 仅引用 `${{ secrets.* }}`。GitHub 识别许可证为 GPL-3.0。
- 站点同步：`frontend/download/version.json`、`frontend/download/index.html` 更新为与仓库 `version.json` / `reader-download/index.html` 完全一致（下载页「源码」显示仓库链接，线上 `version.json` 回填 `sourceCodeUrl`）。
- 备份：`kuhai_reader_apk-20261218-124338.tar.gz`（收缩前 457 MB）、`simple_forum_cf-20261218-124541.tar.gz`（改下载页前）。
- 已知：keystore 仅在本机 `keystore/`，未入库；GitHub API 刚推送时 `size=0` 为索引延迟；上游 tags 未逐一推送；MCP 未用到（直接走本机 git 凭据 + GitHub REST API）。
