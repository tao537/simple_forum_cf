# 夜战加时赛 · Checkpoint

> 记录时间：2026-12-18 00:15（Asia/Shanghai）
> 对应指令：APK 项目 阶段6「总交付与加时赛」
> 触发条件核对：加时赛规则为「全通过才做」。本轮阶段4/5 交付物中 **APK 构建环节因缺 SDK/Gradle 降级未出包**，因此**未正式进入加时赛排期**；仅完成总交付与预览层顺带增强。以下如实记录。

---

## 一、正式交付是否完成

| 交付项 | 状态 |
|---|---|
| 阶段4 调研（`docs/reader-apk-survey.md`） | ✅ |
| 阶段5 独立工程 + 最小改造（`kuhai_reader_apk/`，HEAD `04b7fb3`；功能提交 `47c7900` + 截图提交 `04b7fb3`） | ✅ |
| 阶段5 配置模板（`ads.json` / `version.json` / `reader-download/`） | ✅ |
| 阶段5 构建说明与脚本（`BUILD_APK.md` / `scripts/build_apk.sh`） | ✅ |
| 阶段5 Web/PWA 预览（`preview/`） | ✅ 实测 0 报错 |
| 阶段5 APK 产物（`dist/app-release.apk`） | ❌ 缺环境，按指令不下载大 SDK |
| 阶段6 文档（APK checkpoint / 总结 / 本文件 / 夜战总结） | ✅ |
| 阶段6 备份（主站 + APK） | ✅（路径见总结） |
| 阶段6 最终汇报 | ✅（见最终消息） |

结论：交付完成度符合指令的降级预案，但「APK 出包 + 真机验收」未通过，故不满足加时赛「全通过」前提。

---

## 二、加时赛项目状态

| 加时赛项 | 状态 | 说明 |
|---|---|---|
| APK 主题 | ◐ 预览已做 / 原生待出包实测 | 海洋蓝日/夜色板、阅读 4 主题（浅色/护眼/夜间/深黑）已在预览可用；原生颜色改动已写入资源，未编译 |
| 书架 | ◐ 预览已做 / 原生沿用上游 | 预览：继续阅读、进度条、TXT 导入/移出；原生书架保留 Futon 上游（已品牌化） |
| 漫画单页 / 双页 / 竖滚 | ◐ 单页+双页已做 / 竖滚未做 | 预览：单页 1/3 ↔ 双页 1/2 已测；竖滚为 Futon 原生已有能力，预览未实现；原生未出包未验证 |
| PWA | ✅ 预览已做 | `manifest.webmanifest` + `sw.js` 离线壳，Edge 实测已接管 |
| 导出 / 导入书签 | ⏸ 未做（仅有书签标记） | 预览可切换书签（localStorage），未做导出/导入；原生沿用上游备份体系，未实测 |
| 下载页模板美化 | ✅ 已做 | 深色海洋风 `reader-download/index.html`，读 version.json/ads.json，待构建态/下载态、更新日志、许可与免责声明、广告占位 |
| 每 1–2h 更新 checkpoint | ✅ 本时间段内已写 | 00:00 前后落盘本文件与 `apk-project-checkpoint.md` |

---

## 三、若继续加时赛（补环境/出包后）建议顺序

1. 装 `platforms;android-36` + `build-tools;36.0.0` → `./scripts/build_apk.sh debug` → 真机验收（阻塞项解除）。
2. Release 签名与产物回填 `version.json`；部署 `reader-download/` 并公开 GPL 对应源码地址。
3. 预览补竖滚漫画模式与书签导出/导入（JSON 文件），与原生行为对齐后再评估加时赛其余项。

## 四、备份/回滚

- APK 备份：`/home/zhong/Disk_C/ai/backup/kuhai_reader_apk-20261218-001412.tar.gz`
- 主站备份：``/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-001218.tar.gz``
- 未改主站业务代码（仅新增 `docs/` 与 `logs/` 四份文档），回滚以 `git revert` 本次文档提交即可。
