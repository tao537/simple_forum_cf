# APK 项目（苦海阅读）· Checkpoint

> 完成时间：2026-12-18 00:15（Asia/Shanghai）
> 状态：**阶段4/5/6 已交付；APK 构建因本机缺 SDK/Gradle 按指令降级（完整工程 + BUILD_APK.md + Web/PWA 预览）**
> 关联：`docs/reader-apk-survey.md`、`docs/night-sprint-checkpoint.md`、`logs/final-summary-reader-apk.md`、`logs/final-summary-night-sprint.md`

---

## 一、摘要

| 项目 | 状态 |
|---|---|
| 阶段4 开源底座调研 | ✅ `docs/reader-apk-survey.md`（Futon / TachiyomiX / Legado MD3 / Sakura Read / Zen Read 不可核实） |
| 选型 | ✅ **Futon**（`AppFuton/Futon`，GPL-3.0，v10.0，devel `4d801fa`） |
| 独立工程 | ✅ `/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/`（独立 git，分支 `kuhai`，HEAD `04b7fb3`，功能提交 `47c7900` 打 tag `v10.0-kuhai.1`，未混入主站） |
| 最小改造 | ✅ 应用名「苦海阅读」、包名 `com.kuhai.reader`、新图标/启动页/海洋蓝配色、移除 Sentry、关于页免责声明 |
| 配置模板 | ✅ `ads.json`（占位、默认关闭）、`version.json`、`reader-download/` 下载页模板 |
| APK 产物 | ❌ **未产出**（缺 `platforms;android-36`、`build-tools;36.0.0`、Gradle 9.3.1；按指令不下载大 SDK） |
| Web/PWA 预览 | ✅ `kuhai_reader_apk/preview/`（无头 Edge 实测，0 console 报错，390×844 无溢出） |
| 真机验收 | ⏳ 待人工（出包后） |
| 备份 | ✅ APK `/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz`（41 MB，3189 项）；主站 ``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz`` |
| 发布/登录 | ⛔ 未登录任何第三方、未上传商店、未接真实广告密钥 |

---

## 二、阶段4 调研结论

- **Futon**：511 star，GPL-3.0，最新 v10.0（2026-12-05，`app-release.apk` 34.2 MB），调研当天仍有提交；**内置 1300+ 漫画源 + 13 个内置轻小说源**，同时支持 Tachiyomi/Mihon 扩展仓库；支持本地 CBZ/EPUB/PDF；JDK 17 + compileSdk 36 + build-tools 36.0.0 + Gradle 9.3.1（wrapper）即可构建。
- **TachiyomiX**（备选）：Apache-2.0，17 star，v1.0.6（2026-11-09），内置在线图源 + 本地图源，但构建需 compileSdk 37 + NDK 26.1 + CMake 3.22 + ncnn Vulkan SDK，且含内置 Clash 模块，构建链重、活跃度低。
- **Legado with MD3**：GPL-3.0，7768 star，但官方为「空壳 + 自行导入书源」，不满足开箱即用；构建需 JDK 21 + Python + 多平台 + 3 个子模块预处理。
- **Sakura Read**：GPL-3.0，Flutter 3.47+，仅内置公版测试源（中文维基文库），不满足有源；本机无 Flutter。
- **Zen Read**：GitHub 无同名可核实仓库 → 按规则排除。
- **GPL-3.0 义务**：保留 LICENSE 与版权声明、标注修改、分发 APK 须提供完整对应源码、衍生作品同许可、不得附加额外限制；已在 `NOTICE.md`、`docs/CHANGES.md`、README 落实。

---

## 三、阶段5 工程与改造

### 1. 环境实测（决定降级路径）

| 项 | 结果 |
|---|---|
| JDK | OpenJDK 17.0.20.1 `/usr/bin/java` ✅ |
| Android SDK | `/home/zhong/Android/Sdk` 仅有 `cmdline-tools/latest`、`platform-tools`、`emulator`、`system-images;android-35`（6.6 GB） |
| 缺失 | `platforms;android-36`、`build-tools;36.0.0`、Gradle 9.3.1（系统无 gradle、无 `~/.gradle`） |
| 处理 | 遵循指令不下载大 SDK/Gradle 分发包，不执行构建；产出完整工程 + `BUILD_APK.md` + `scripts/build_apk.sh`（已实测缺环境时退出码 2 并打印安装命令）+ Web/PWA 预览 |

### 2. 独立仓库与基线

- 目录：`/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/`（浅克隆 48 MB，2320 文件）。
- git：分支 `kuhai`，基线 `4d801fa`（上游 `devel`），功能提交 `47c7900`（tag `v10.0-kuhai.1`）→ 截图提交 `04b7fb3`；远端仅保留 `upstream`（不推主站、不推上游）。
- `git status` 干净。

### 3. 最小改造（详见 `kuhai_reader_apk/docs/CHANGES.md`）

| 项 | 落实 |
|---|---|
| 包名 | `applicationId com.kuhai.reader`（debug `.debug`）；代码 namespace 保留上游 `io.github.landwarderer.futon` 以缩小改动面并在 `app/build.gradle` 注释说明 |
| 应用名/版本 | `app_name`「苦海阅读」，品牌词替换 13+11+4 处；`versionName 10.0-kuhai.1` |
| 图标 | PIL 绘制「海浪上的翻开书本」：`branding/ic_kuhai_1024.png` 等 3 源文件；替换 20 个 mipmap WebP（legacy 方形/圆形、自适应前景/单色）；`futon.png/futonmono.png` 同步 |
| 启动页 | 新增 `drawable/ic_splash_kuhai.xml`；v31 日/夜主题改用新图标 + `@color/kuhai_splash_bg` `#071E3D` |
| 主题色 | `values/colors_futon.xml`、`values-night/colors_futon.xml` 改为海洋蓝 M3 日/夜色板（primary `#00658F` / 夜间 `#86CFF5`）；图标背景 `#0A2E4F` |
| 遥测 | 删除 Sentry Gradle 插件、`libs.sentry.android`、`SENTRY_DSN` 字段、`sentry {}` 块、Manifest 4 条 meta-data、`BaseApp` 初始化、`AppSettings` 键、`pref_services` 开关、引导页布局与 Activity/ViewModel/Adapter 逻辑；grep 残留 0 |
| 免责声明 | 关于页新增 `about_disclaimer` Preference → `MaterialAlertDialogBuilder` 弹窗；strings 中/繁/英三份 |
| 配置模板 | `ads.json`（adEnabled=false / provider=none / supported none,test,uni-ad,agd-pro / adUnitIds 全空 / compliance）；`version.json`（apkUrl/sha256/sourceCodeUrl 留空）；`reader-download/`（index.html + 图标 + 两份 json 副本） |

静态校验：修改/新增 16 个 XML 良构性全部通过；`bash -n scripts/build_apk.sh` 通过；`grep` Sentry/crash 残留 0。

### 4. Web/PWA 预览（`preview/`）

内容：原创示例《山海小记》（5 章）《星海夜航》（3 章）《海风四格》（原创 6 格漫画）+ 公版《桃花源记》《观沧海》《陋室铭》《小石潭记（节选）》。纯前端，不联网抓取第三方内容。

无头 Edge 149 CDP 实测结果：
- 首屏/移动端：书架 3 本、3 个 SVG 导航图标、390×844 无横向溢出、device 满屏 390×844、SW 已接管；0 console error。
- 发现：7 条示例、关键词「海」→ 4 条、来源筛选与计数正常；详情抽屉正常。
- 阅读器（23 章示例）：分页计算正确（`山海小记` 18px 下 2 页/章）；`1/2 → 2/2 → 跨章第二章 1/2 → 返回上一章末页 2/2`；目录跳转第三章 1/2；字号 18→19 后重排；主题切换 paper/sepia/night/amoled 生效；书签切换；进度持久化（localStorage）。
- 漫画：单页 `1/3` 2 格；菜单切双页 `1/2` 4 格；`goPage(1)` → `2/2`。
- TXT 导入：`DOM.setFileInputFiles` 导入三章测试文本 → 识别「前言 + 3 章」共 4 章，书架 4 本，可打开阅读。
- 我的：版本读 `version.json` → `v10.0-kuhai.1 · GPL-3.0`；广告状态读 `ads.json`；预览开关 → 底部显示可关闭「测试广告位」banner，不遮挡正文；免责声明展开正常。
- 下载页模板：`/reader-download/index.html` 读到 version/ads，apkUrl 为空时按钮为「安装包待构建」并禁用；无横向溢出；0 console error。
- PWA：`manifest.webmanifest` + `sw.js`（缓存 `kuhai-preview-v2`）离线壳仅缓存本站静态资源。

---

## 四、阶段6 交付物与备份

| 产物 | 路径 |
|---|---|
| APK 独立工程 | `/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/`（HEAD `04b7fb3`；功能提交 `47c7900` = tag `v10.0-kuhai.1`；`04b7fb3` 追加 `docs/screenshots/` 预览验收截图） |
| 调研报告 | `simple_forum_cf/docs/reader-apk-survey.md` |
| 本 Checkpoint | `simple_forum_cf/docs/apk-project-checkpoint.md` |
| 加时赛/夜战 Checkpoint | `simple_forum_cf/docs/night-sprint-checkpoint.md` |
| APK 总结 | `simple_forum_cf/logs/final-summary-reader-apk.md` |
| 夜战总结 | `simple_forum_cf/logs/final-summary-night-sprint.md` |
| APK 备份 | `/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz`（41 MB，3189 项，自校验通过） |
| 主站备份 | ``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz`` |

---

## 五、未完成 / 跳过 / 未决（不假装完成）

- **跳过（按指令）**：下载 Android SDK 平台/build-tools、Gradle 分发包；未执行 `./gradlew assembleDebug/Release`；未产出 `dist/*.apk`；未做真机安装与首启验收。
- **未验证风险**：Kotlin/Gradle 改动未经真实编译；已做 XML 良构、残留 grep、diff 审阅；首次构建若有小错按 `BUILD_APK.md` 第六节处理（最多修 2 轮，超出回退最小改动并留日志）。
- **加时赛未正式启动**（规则为「全通过才做」，APK 构建环节降级未全通过）：但预览已顺带覆盖主题/书架/漫画单页双页/PWA/书签占位与下载页模板美化；**竖滚模式、书签导出导入未做**。
- **未决**：`version.json` 的 `apkUrl`/`sha256`/`sourceCodeUrl` 待填写；GPL 源码公开渠道待定；代码 namespace 保留上游名（仅设备包名为 `com.kuhai.reader`）；未接真实广告 SDK；未上架。
- **过程小坑**：补丁脚本两次因空白字符（tab vs space）断言失败，未写入半成品，修正后完成；预览曾因 Service Worker 缓存旧 `app.js` 导致测试看到旧代码，已 bump 缓存版本并在测试前清 SW。

## 六、人工待办（含主站遗留）

1. 装 SDK 组件并出包：`sdkmanager "platforms;android-36" "build-tools;36.0.0"` → `./scripts/build_apk.sh debug` / `release`（需固定 keystore，见 `BUILD_APK.md`）；回填 `version.json` 与下载页。
2. APK 真机验收清单（`BUILD_APK.md` 第四节）。
3. B 站 Toy 资格申请帖发出 / 视频上传 / 11 款试水（包在 `simple_forum_cf/toypublish/`）。
4. GSC/Bing 提交与反馈、模板 UGC 完整登录闭环、真机手机实测、T001/T002 任务卡 Cline 复核归档、184 条抽查。
5. 如需广告：自行申请广告平台账号并完成 SDK 合规接入。
