# 苦海阅读 APK 项目 · 完成总结（阶段4–6）

> 2026-12-17 23:49 – 2026-12-18 00:15，按老周「APK 项目（阶段4–6）」指令执行。
> 结果：调研/独立工程/最小改造/配置模板/PWA 预览/文档/备份全部交付；**APK 未构建**（本机缺 SDK 平台与构建工具，按指令不下载大 SDK，走降级交付）。

## 一、交付一览

| 阶段 | 产物 | 路径 |
|---|---|---|
| 4 调研 | 底座调研报告 | `docs/reader-apk-survey.md` |
| 5 工程 | 独立 git 仓库（Futon 10.0 衍生） | `/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/` |
| 5 改造 | 苦海阅读 v10.0-kuhai.1（HEAD `04b7fb3`；功能提交 `47c7900` = tag `v10.0-kuhai.1`；`04b7fb3` 追加 `docs/screenshots/` 预览验收截图） | 同上 |
| 5 配置 | `ads.json`、`version.json`、`reader-download/` | 同上 |
| 5 预览 | Web/PWA 交互预览 | `kuhai_reader_apk/preview/index.html` |
| 5 构建说明 | `BUILD_APK.md` + `scripts/build_apk.sh` | 同上 |
| 6 文档 | APK checkpoint / 夜战 checkpoint / 总结 | `docs/apk-project-checkpoint.md`、`docs/night-sprint-checkpoint.md`、`logs/final-summary-night-sprint.md`、本文件 |
| 6 备份 | APK tar.gz | `/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz` |
| 6 备份 | 主站 tar.gz | ``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz`` |

## 二、底座与许可证

- 选定 **Futon**（`AppFuton/Futon`，GPL-3.0，v10.0，devel commit `4d801fa`，511 star，调研当天仍更新）。
- 理由：唯一同时满足「开箱即用 + 有源 + 漫画/轻小说双模式」且维护活跃、构建链最轻（JDK 17 + SDK 36 + Gradle wrapper，无 NDK/CMake/Flutter/Python）；备选 TachiyomiX（Apache-2.0，需 NDK/ncnn + 内置 Clash）。
- GPL-3.0 合规：保留 `LICENSE` 全文与版权声明；`NOTICE.md` 列上游/第三方；`docs/CHANGES.md` 标注全部修改；独立仓库保存完整对应源码；README/下载页/关于页注明衍生关系与免责声明；未闭源、未加限制。

## 三、最小改造（kuhai_reader_apk）

- 包名：`applicationId com.kuhai.reader`；版本 `10.0-kuhai.1`（versionCode 100000）；namespace 保留上游以缩小改动面。
- 品牌：`app_name` 苦海阅读；中/繁/英字符串品牌词替换；新绘图标（海浪上的翻开书本）覆盖 20 个 mipmap WebP + 3 个 branding 源文件 + futon.png/futonmono.png；启动页矢量 `ic_splash_kuhai` + 深蓝底 `#071E3D`；日/夜 M3 色板改海洋蓝。
- 遥测：整段移除 Sentry（插件/依赖/DSN/Manifest meta-data/BaseApp 初始化/设置项/引导页布局与三处 Kotlin 逻辑）；`grep` 残留 0。
- 免责声明：关于页新增弹窗（`pref_about.xml` + `AboutSettingsFragment.kt` + 三语字符串）。
- 模板：`ads.json`（`adEnabled:false`、`provider:none`、支持 `none/test/uni-ad/agd-pro`、`adUnitIds` 全空、`compliance` 三项 false）；`version.json`（`apkUrl/sizeBytes/sha256/sourceCodeUrl` 留空）；`reader-download/index.html`（读同目录 version/ads，无 apkUrl 时显示「安装包待构建」并可禁用）。
- 新增 `BUILD_APK.md`（环境实测、sdkmanager 命令、debug/release、keystore、验收清单、常见问题、回滚）+ `scripts/build_apk.sh`（环境检查实测：缺 SDK 时退出码 2 并打印安装命令）。
- 保留上游 README 为 `README.upstream.md`，重写 `README.md`。

## 四、构建状态（如实记录）

- JDK：OpenJDK 17.0.20.1 ✅
- Android SDK `/home/zhong/Android/Sdk`：仅 `cmdline-tools/latest`、`platform-tools`、`emulator`、`system-images;android-35`；**缺 `platforms;android-36`、`build-tools;36.0.0`**
- Gradle：系统无、`~/.gradle` 无、wrapper 需下载 9.3.1（~140 MB）
- 处理：按指令**不下载大 SDK / Gradle**，不执行构建，**没有 APK、没有 dist/**；工程可复现，补齐环境后按 `BUILD_APK.md` 二、三节出包。
- 静态校验：16 个修改/新增 XML 良构全部通过；Sentry 残留 grep 0；Kotlin/Gradle 未经编译（首次构建风险已写入文档）。

## 五、Web/PWA 预览验收（无头 Edge 149 CDP 实测）

- 0 console error；390×844 移动端 `scrollWidth==innerWidth`、无溢出元素。
- 书架：3 本 + 继续阅读卡 + 导入 TXT（三章测试文 → 前言 + 3 章，书架 4 本）；移除导入书。
- 发现：7 条示例；搜索「海」→ 4 条；来源筛选/计数；详情抽屉；加入书架。
- 阅读：真实分栏分页；`1/2→2/2→第二章 1/2→返回第一章末页 2/2`；目录跳第三章；字号 18→19 重排；4 主题；书签；localStorage 进度。
- 漫画：单页 1/3（2 格）→ 双页 1/2（4 格）→ 2/2。
- 我的：版本读 `version.json`（v10.0-kuhai.1 · GPL-3.0）；广告状态读 `ads.json`；预览开关显示可关闭测试 banner 不遮挡正文；免责声明展开。
- 下载页模板：读 version/ads；无 apkUrl → 「安装包待构建」禁用；0 报错。
- PWA：manifest + service worker（`kuhai-preview-v2`）接管成功。

## 六、跳过 / 失败 / 未决

- **跳过（规则要求）**：SDK 平台/build-tools/Gradle 下载与 APK 构建、真机验收。
- **失败**：无阻断性失败；补丁脚本因空白字符断言失败 2 次（未落盘半成品，已修正）；预览测试曾命中旧 SW 缓存（已 bump 缓存版本并清 SW）。
- **加时赛**：未正式启动（APK 构建未全通过）；预览已覆盖主题/书架/漫画单双页/PWA/书签占位与下载页模板美化；竖滚、书签导出导入未做。
- **未决**：`apkUrl/sha256/sourceCodeUrl` 待填；GPL 源码公开地址待定；namespace 仍为上游包名；未接真实广告 SDK；未上架。

## 七、人工待办

1. 补环境并出包（`sdkmanager "platforms;android-36" "build-tools;36.0.0"` → `./scripts/build_apk.sh debug` 或 release + keystore）。
2. APK 真机验收（首启/内置源/本地文件/翻页/设置/进度/返回键/关于页免责声明/广告占位）。
3. 回填 `version.json` 与 `reader-download/version.json` 并部署下载页（GPL 源码入口一并公开）。
4. 旧待办不变：B 站 Toy 资格帖/视频/试水、GSC/Bing 反馈、模板 UGC 登录闭环、真机手机实测、T001/T002 Cline 复核归档、184 条抽查、广告账号申请（如需）。

## 八、备份与回滚

- APK 工程备份：`/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz`（41 MB，3189 项，自校验通过）。
- 主站备份：``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz``。
- 回滚 APK 改造：`cd kuhai_reader_apk && git checkout 4d801fa -- <path>`；或直接解压备份 tar.gz 覆盖目录。
- 回滚主站文档：`git revert <本次文档提交>`（不回退站点前端）。
