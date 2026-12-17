# 夜战加时赛 · 完成总结

> 2026-12-17 23:49 – 2026-12-18 00:15
> 结论：**总交付完成（降级预案）；加时赛未正式启动**——因为「全通过才做」的前提中 APK 构建环节因本机缺 SDK 平台/build-tools/Gradle 而按指令跳过。预览层已顺带完成主题/书架/漫画单双页/PWA/书签占位/下载页美化。

## 一、站点现状（收尾基线，未变）

- 主站 HEAD 基线：`ea84883`（站点最终收尾已完成）；本轮仅追加 APK 项目文档（`docs/reader-apk-survey.md`、`docs/apk-project-checkpoint.md`、`docs/night-sprint-checkpoint.md`、`logs/final-summary-reader-apk.md`、`logs/final-summary-night-sprint.md`）。
- 站点 URL：`https://kuhai.de5.net/`（简约版默认）、`/workbench`（复杂版）；后端 `https://api.kuhai.de5.net/`。
- 184 条外链：恢复 150 / 过滤 34（详见 `logs/restored-184.csv`、`logs/filtered-links.md`）。
- Toy 打包：11 款 zip + 封面 + 说明 + 总清单，位于 `simple_forum_cf/toypublish/`（未上传、未申请资格）。

## 二、APK 项目结果

- 底座：**Futon 10.0**（GPL-3.0，`4d801fa`）→ 苦海阅读 v10.0-kuhai.1。
- 独立仓库：`/home/zhong/Disk_R/DesktopProject/project/kuhai_reader_apk/`，commit `04b7fb3`（HEAD `04b7fb3`；功能提交 `47c7900` = tag `v10.0-kuhai.1`；`04b7fb3` 追加 `docs/screenshots/` 预览验收截图），未混入主站。
- 改造：包名 `com.kuhai.reader`、应用名 苦海阅读、新图标/启动页/海洋蓝配色、移除 Sentry（含引导页与设置入口）、关于页免责声明。
- 模板：`ads.json`（默认关闭、0 真实密钥）、`version.json`、`reader-download/` 下载页（「安装包待构建」态实测）。
- 预览：`preview/index.html`，Edge CDP 实测 0 console error；390×844 无溢出；书架/发现/搜索/详情/阅读翻页/跨章/目录/字号/主题/书签/TXT 导入/漫画单双页/广告占位/免责声明/PWA 全通过。
- **APK 未产出**：JDK 17 有，SDK 缺 `platforms;android-36` 与 `build-tools;36.0.0`，Gradle 9.3.1 无；按指令不下载大 SDK，交付完整工程 + `BUILD_APK.md` + `scripts/build_apk.sh` + PWA 预览。

## 三、加时赛（未正式启动）

- 前提不满足：APK 未出包、未真机验收。
- 顺带完成：预览主题/书架/漫画单页双页/PWA/书签标记/下载页模板美化。
- 未做：漫画竖滚（预览）、书签导出/导入、原生端加时赛项验证。

## 四、备份与回滚

- APK：`/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz`（41 MB）
- 主站：``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz``
- 回滚：主站文档 `git revert` 本轮文档提交；APK `git checkout 4d801fa -- <path>` 或解压备份覆盖。

## 五、仍待老周人工处理

1. 装 SDK 组件并出包（`sdkmanager "platforms;android-36" "build-tools;36.0.0"`；`./scripts/build_apk.sh debug` / release + keystore），按 `BUILD_APK.md` 真机验收。
2. 回填 `version.json`（apkUrl/sha256/sourceCodeUrl）并部署下载页、公开 GPL 源码地址。
3. 站点旧待办：B 站 Toy 资格申请帖/视频/11 款试水（`toypublish/`）、GSC/Bing 提交与反馈、模板 UGC 完整登录闭环、真机手机实测、T001/T002 任务卡 Cline 复核归档、184 条抽查。
4. 如需广告：自行申请广告平台账号并完成 SDK 合规接入。
