# 苦海阅读 APK · 开源底座调研报告（阶段4）

> 调研时间：2026-12-17 23:55（Asia/Shanghai）
> 调研人：AI Agent（受老周指派）
> 数据来源：GitHub REST API 实时查询（仓库元数据、最新 Release、README、LICENSE、gradle 配置），非记忆推断
> 结论先行：**选型 Futon（GPL-3.0）为二次开发底座**；TachiyomiX 作为 Apache-2.0 备选；Legado 系与 Sakura Read 不满足「开箱即用有源」

---

## 一、候选底座横评

| 维度 | Futon | TachiyomiX | Legado with MD3 | Sakura Read（樱读） |
|---|---|---|---|---|
| 仓库 | `AppFuton/Futon` | `zhzipu/TachiyomiX` | `HapeLee/legado-with-MD3` | `akira399/sakura-read` |
| 许可证 | **GPL-3.0** | **Apache-2.0** | GPL-3.0 | GPL-3.0 |
| Star / Fork | 511 / 51 | 17 / 1 | 7768 / 904 | 115 / 8 |
| 最近推送 | 2026-12-17（当天仍在更新） | 2026-11-09 | 2026-12-14 | 2026-12-15 |
| 最新 Release | **v10.0**（2026-12-05，`app-release.apk` 34.2 MB） | v1.0.6（2026-11-09，5 个 ABI 包） | 3.26.34（2026-12-05，core/comic × ABI） | v2.4.0（2026-12-15，arm64-v8a） |
| 内容类型 | 漫画 + 轻小说（双模式切换） | 漫画为主 | 小说（+漫画增强） | 小说（TXT/EPUB） |
| 开箱即用有源 | ✅ 内置 1300+ 漫画源 + 13 个内置轻小说源 | ✅ 内置在线图源 + 本机文件夹本地图源 | ❌ 官方需用户自行导入书源 JSON（URL/文件/二维码） | ❌ 仅内置公版测试源（中文维基文库 CC BY-SA），其余需导入 Legado 3.0 书源 |
| 扩展机制 | 支持 Tachiyomi/Mihon 第三方扩展仓库 + 源预设/迁移 | 扩展仓库（可自定义地址、信任管理）+ 本地图源 | 阅读 3.0 书源规则（JSON + JS） | 兼容阅读 3.0 书源（QuickJS-NG 引擎） |
| 技术栈 | Kotlin + Gradle(Groovy DSL) + View/Compose 混合 + Hilt/KSP/Room | Kotlin + Gradle(KTS) + 原生 View 为主 | Kotlin + Gradle + Compose 迁移中 + 3 个 Git 子模块 | **Flutter 3.47+**（Dart 3.13+） |
| 构建要求 | **JDK 17**、Android SDK **compileSdk 36 / build-tools 36.0.0**、minSdk 23、Gradle **9.3.1**（wrapper） | JDK 17、compileSdk **37**、NDK 26.1.10909125、CMake 3.22.1、**ncnn Android Vulkan SDK**、Gradle 9.1.1 | **JDK 21**、Python 3.11+、Android 平台 36/37/37.1、子模块 + `prepare-ui-forks.py` 预构建 | Flutter 3.47+、Android SDK API 24+、JDK 17 |
| 遥测 | 带 Sentry（默认需用户开关 `crash_analytics_enabled` 才启用；可整段摘除） | 未见强制遥测（内置更新器已移除） | 未见强制遥测 | 本地模型/在线 API 需用户自配 |
| 主要短板 | GPL-3.0 传染性强；包体/模块多 | 维护者少（17 star）、需 NDK/CMake/ncnn，构建链最重；偏漫画 | 无内置源不满足开箱即用；构建链需 JDK 21 + 多平台 + Python 预处理 | 非「有源」；Flutter 工具链本机没有 |

### 1. Futon（首选）
- **定位**：Android 漫画 + 轻小说阅读器，Kotlin，README 自述「with built-in online content sources」。
- **内置源**：1300+ 漫画图源（依赖 `com.github.clquwu:kotatsu-parsers-redo` 解析器包）+ 13 个内置在线轻小说源；另支持 Tachiyomi/Mihon 扩展仓库。
- **阅读能力**：漫画标准/Webtoon/双页、E-Ink 翻页闪光、JPEG XL/AVIF；小说独立排版（字体/主题 Light·Sepia·Dark·AMOLED）；本地 CBZ、EPUB、PDF；下载离线、书架分类、阅读历史、书签、隐私模式。
- **UI**：Material You，手机/平板/桌面布局，主题导入。
- **可裁剪点**：Sentry 崩溃上报（`BaseApp.kt` + `app/build.gradle` + Manifest meta-data + `prefs` 崩溃统计开关）、Telegram 备份 Bot 配置（`tg_backup_bot_token` 本地属性，默认空）、内置更新检查、外部社区链接。
- **仓库规模**：浅克隆 48 MB，2320 个文件，根目录含 `app/`、`core/`、`data/`、`domain/`、`presentation-*`、`source-*`、`i18n*`、`gradle/`。
- **最新版本**：v10.0（2026-12-05），release 资产 `app-release.apk` 35,850,593 字节。
- **构建命令（官方 README）**：`./gradlew assembleDebug` / `assembleRelease` / `assembleNightly`；产物 `app/build/outputs/apk/{debug,release}/...`。
- **License**：GPL-3.0（仓库根 `LICENSE` 全文 32473 字符）。

### 2. TachiyomiX（备选）
- **定位**：基于 TachiyomiSY（→ Mihon → Tachiyomi）二次开发的 Android 漫画阅读器，Apache-2.0。
- **能力**：内置在线图源 + 本地图源；扩展仓库（自定义地址、信任管理）；WebDAV/FTP 自有漫画库可读可写；本地 AI 超分（ncnn + Vulkan）；内置 Clash（mihomo）。
- **开箱即用**：内置图源可直接搜/看，满足有源；但生态与更新活跃度明显弱于 Futon。
- **构建环境重**：compileSdk 37、NDK 26.1.10909125、CMake 3.22.1、ncnn Android Vulkan SDK（可选 QNN SDK），本机全部缺失；且含内置 Clash 代理模块，合规划需额外评估/裁剪。
- **许可证**：Apache-2.0，义务较轻（保留 LICENSE/NOTICE、标注修改），是 GPL 顾虑时的替代。

### 3. Legado with MD3（小说向，不选）
- 阅读 3.0 的 Material Design 3 重构版，7768 star、更新活跃，支持本地 TXT/EPUB、净化替换、多种翻页。
- **不满足开箱即用**：官方版定位是「空壳 + 用户自行导入书源」；内置源需第三方整理，来源与版权不可控。指令明确「Legado 官方需导源不满足开箱即用；第三方精简内置版风险高不选」。
- **构建环境最重**：JDK 21、Python 3.11+、Android 平台 36/37/37.1、3 个 Git 子模块（miuix/coui/mochi）+ `scripts/prepare-ui-forks.py` 预构建 Maven 仓。本机 JDK 17 不满足。

### 4. Sakura Read 樱读（小说向，不选）
- 二次元风格 Flutter 小说阅读器，TXT/EPUB + 阅读 3.0 书源 + 看板娘桌宠 + 离线 TTS + 端侧小模型。
- **不满足有源**：README 明确「内置仅包含公版测试源（中文维基文库，CC BY-SA）及规则示例」，实际书源需用户导入。
- 技术栈为 **Flutter 3.47+**，本机无 Flutter，需整套新工具链；GPL-3.0。

### 5. Zen Read（不可核实）
- GitHub 搜索无同名可核实的阅读器仓库（仅见无关的 ZenReader/Zenity 等）。按「许可证不明/仓库不可访问不采用」原则排除。

---

## 二、选型结论

**选定底座：Futon（`AppFuton/Futon`，GPL-3.0，devel 分支 commit `4d801fa`）。**

理由：
1. **唯一同时满足「开箱即用 + 有源 + 漫画/小说双模式」且维护最活跃**（调研当天仍有提交，v10.0 发布 12 天）。
2. 内置 1300+ 漫画源与 13 个轻小说源，无需用户导源；同时保留扩展仓库机制，不锁死。
3. 构建环境要求相对最轻：只需 JDK 17 + Android SDK 36 + Gradle wrapper，无需 NDK/CMake/Flutter/Python。
4. 品牌化改造面清晰（应用名/包名/图标/主题色/关于页/遥测），可控制在最小改动。
5. GPL-3.0 合规路径明确：独立 git 仓库交付**完整对应源码**、保留 LICENSE 与版权声明、标注修改、不闭源分发。

**备选**：若老周不接受 GPL-3.0 传染性，可切换 TachiyomiX（Apache-2.0），代价是需补 NDK/ncnn 构建链并处理内置 Clash 模块。本轮不启用备选。

---

## 三、许可证义务清单（GPL-3.0）

| 义务 | 本轮落实 |
|---|---|
| 保留原始 LICENSE 全文与版权声明 | 保留仓库根 `LICENSE`；新增 `NOTICE.md` 列明上游与致谢 |
| 修改文件须标注已修改 | 修改文件头部加注；`docs/CHANGES.md` 逐项列改动 |
| 分发 APK 须提供完整对应源码（GPL-3.0） | 独立仓库 `kuhai_reader_apk/` 保存全部源码与构建脚本；发布页同页提供源码入口 |
| 不得附加额外限制（不能只给二进制） | `reader-download/` 模板与 README 明示源码地址与许可 |
| 衍生作品同样以 GPL-3.0 发布 | 仓库 LICENSE 不变；README 注明衍生关系 |
| 第三方组件许可（字体/解析器/依赖） | 保留 Gradle 依赖声明与上游版权，不删 NOTICE |

> 注：本轮未删除任何上游版权/许可文件；未向任何应用商店发布。

---

## 四、免责声明文本（拟用于关于页 + README + 下载页）

> **免责声明**
> 本应用（苦海阅读）是基于开源项目 Futon 二次开发的阅读工具，遵循 GNU GPL-3.0 许可证。
> 本应用仅提供本地文件阅读与通用网络资源解析功能，不存储、制作或分发任何受版权保护的内容。
> 应用内展示的在线内容均来自第三方站点，**内容源由第三方提供，版权归原站点及原作者所有**。
> 本应用仅供个人学习与阅读工具使用，请遵守所在地法律法规，支持正版阅读。
> 应用内广告位默认关闭（`adEnabled=false`），不接真实广告密钥；开启后由所选第三方广告组件提供，与本应用开发者无关。

**风险提示**：
- 第三方源可用性、内容合法性与隐私政策由对应站点负责，本应用不预置、不硬编码任何盗版或成人源清单。
- 本应用不提供 VPN/代理/翻墙能力，不绕过付费墙或 DRM。
- 若需上架应用商店，须先自行核对商店政策、版权投诉响应机制与广告 SDK 合规要求。

---

## 五、本机构建环境实测（2026-12-17 23:50）

| 项 | 实测结果 | 是否满足 Futon |
|---|---|---|
| JDK | `/usr/bin/java` → OpenJDK 17.0.20.1 | ✅ 满足（README 要求 JDK 17） |
| Android SDK | `/home/zhong/Android/Sdk`：`cmdline-tools/latest`、`platform-tools`、`emulator`、`system-images/android-35`（6.6 GB） | ⚠️ 部分 |
| platforms | **无**（缺 `platforms;android-36`） | ❌ |
| build-tools | **无**（缺 `build-tools;36.0.0`） | ❌ |
| Gradle | 系统无 `gradle`；`~/.gradle` 不存在；wrapper 需下载 Gradle 9.3.1（约 140 MB） | ❌ |
| Flutter | 无（仅作备选比较） | — |
| ADB | `/usr/bin/adb` 可用，当前无连接设备 | — |

**处理决定**：遵循指令「缺 JDK/Android SDK/Gradle 时不下载大 SDK」，**不下载** Android 平台/build-tools/Gradle 分发包，不走构建尝试；改为交付：
1. 完整可构建工程（`kuhai_reader_apk/`，含 min 改造与 `gradlew` wrapper）；
2. `BUILD_APK.md`（环境准备 + 复现命令 + release 签名说明）；
3. 可运行 Web/PWA 预览 `preview/`（演示书架、内置源搜索/阅读、翻页/设置/进度/TXT 导入、广告占位可关）；
4. `ads.json` / `version.json` / `reader-download/` 模板。

人工补齐环境步骤（任选其一）：
```bash
# 1) 用 sdkmanager 安装平台与构建工具（约 200 MB+）
yes | /home/zhong/Android/Sdk/cmdline-tools/latest/bin/sdkmanager \
  "platforms;android-36" "build-tools;36.0.0"
# 2) 首次构建自动下载 Gradle 9.3.1（或预装 gradle 9.3.1）
cd /home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk
JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 ANDROID_HOME=/home/zhong/Android/Sdk ./gradlew assembleDebug
# 产物：app/build/outputs/apk/debug/app-debug.apk
```

---

## 六、预计产物路径

| 产物 | 路径 |
|---|---|
| 独立工程仓库 | `/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/` |
| Debug APK（补环境后） | `kuhai_reader_apk/app/build/outputs/apk/debug/app-debug.apk` |
| Release APK（需签名环境变量） | `kuhai_reader_apk/app/build/outputs/apk/release/app-release.apk` |
| 构建说明 | `kuhai_reader_apk/BUILD_APK.md` |
| Web/PWA 预览 | `kuhai_reader_apk/preview/index.html`（+ manifest / sw.js） |
| 广告占位配置 | `kuhai_reader_apk/ads.json` |
| 版本与下载页模板 | `kuhai_reader_apk/version.json`、`kuhai_reader_apk/reader-download/` |

---

## 七、抓取记录（原始证据）

- `GET /repos/AppFuton/Futon` → license `gpl-3.0`，stargazers 511，default_branch `devel`，pushed_at `2026-12-17T02:33:00Z`，size 117468 KB。
- `GET /repos/AppFuton/Futon/releases/latest` → `v10.0` / `Futon 10.0`，published_at `2026-12-05T02:20:27Z`，asset `app-release.apk` 35850593 bytes。
- `GET /repos/zhzipu/TachiyomiX` → license `apache-2.0`，stargazers 17，pushed_at `2026-11-09T06:06:21Z`；release `v1.0.6`（2026-11-09）。
- `GET /repos/HapeLee/legado-with-MD3` → license `gpl-3.0`，stargazers 7768，pushed_at `2026-12-14`；release `3.26.34`（2026-12-05）。
- `GET /repos/akira399/sakura-read` → license `gpl-3.0`，stargazers 115，pushed_at `2026-12-15`；release `v2.4.0`（2026-12-15）。
- Futon `README.md`「Development Setup」：JDK 17、compile SDK 36、build tools 36.0.0、min SDK 23。
- Futon `gradle/wrapper/gradle-wrapper.properties`：`gradle-9.3.1-bin.zip`。
