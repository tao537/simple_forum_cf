# 最终总结：简约版 / 复杂版命名与默认首页（2026-12-17）

## 一、结论（老周最终口径）

| 名称 | 对应页面 | 地址 | 说明 |
|---|---|---|---|
| **简约版** | macOS 浅色桌面（desktop.html / desktop.css / desktop.js） | `/`（**默认打开**）、`/desktop`（同页别名） | 即上一轮刚调过轻音乐按钮、音量、翻页、间距的那套桌面 |
| **复杂版** | 深空磨砂工作台（workbench.html / workbench.css / workbench.js） | `/workbench` | 星空壁纸 + 三排组件 + 12 标签站点抽屉 |

- 默认打开**简约版**：`https://kuhai.de5.net/`。
- 简约版**旁边**有到复杂版的按钮：右上胶囊列「动态 · 开」→「轻音乐 · 关」→「◈ 复杂版」；页脚另有一枚「◈ 复杂版」胶囊按钮（手机端右上列隐藏，走页脚按钮）。
- 复杂版对称保留回简约版的按钮：右上更新卡内「◑ 切换到简约版」，左栏底部「简约」图标按钮；两者都指向 `/`。

> 过程说明：19:03 先按「默认复杂版」实现过一版（`105e00b`）；19:16 老周改定「默认打开简约版」，已改回并上线（`2888e34`）。当前状态以本文件为准。

## 二、改动清单（全部在 `frontend/`，未动 `common.js`、旧业务、密钥、D1）

| 文件 | 改动 |
|---|---|
| `index.html` | 恢复为简约版内容（与 `desktop.html` 同体），canonical `https://kuhai.de5.net/`，title「苦海桌面 · 简约版」，右上/页脚「复杂版」按钮指向 `/workbench` |
| `desktop.html` | title、description、canonical（`https://kuhai.de5.net/desktop`）标注简约版；右上胶囊列加 `.dk-switch-pill`、页脚加 `.dk-foot-switch`，均指向 `/workbench`；页脚文字标「（简约版）」 |
| `desktop.css` | 新增 `.dk-switch-pill`、`.dk-foot-switch`（均 `dk-` 前缀）；≤767px 隐藏右上切换胶囊，改走页脚按钮，避免压住搜索框 |
| `workbench.html` | title「苦海工作台 · 复杂版」，canonical `/workbench`；更新卡内加 `.wb-switch`、左栏加 `a.wb-rbtn-link`，都指向 `/`；noscript 入口同步；CSS/JS 引用带 `?v=` |
| `workbench.css` | 新增 `.wb-update a.wb-switch` 与 `.wb-rbtn-link`（`wb-` 前缀，含 hover / active / 手机端跟随更新卡文档流） |
| `workbench.js` | `INNER_LINKS` 首项由「苦海桌面 /」改为「简约版（桌面）/」，避免复杂版自链 |
| `sw.js` | 离线壳拆成简约版组（`/`、`/desktop`、desktop.css/js、manifest）与复杂版组（`/workbench`、workbench.css/js）；`VERSION` 升到 `v4` 清旧缓存 |
| `manifest-desktop.webmanifest` | `start_url` 回到 `/`（简约版为默认首页） |

静态资源缓存：`desktop.css?v=20261217c`、`desktop.js?v=20261217`、`workbench.css?v=20261217`、`workbench.js?v=20261217b`。

## 三、验收

线上 CDP 无头浏览器（1440×900，真实域名）最终结果：

1. `/` → title「苦海桌面 · 简约版」，canonical `/`；时钟 19:18、文件夹 6 个、轻音乐按钮、翻页控件齐全，样式已加载。
2. 右上「◈ 复杂版」按钮 href `/workbench`，位置 [132,1062,1169,166]，紧接轻音乐按钮 [90..124] 下方，不与其他元素重叠；页脚按钮同 href。
3. 点击 → `/workbench`，title「苦海工作台 · 复杂版」；更新卡「切换到简约版」href `/`，左栏「简约」按钮 href `/`。
4. 再点击 → 回到 `/` 简约版；`Runtime.exceptionThrown` 0 条。
5. 手机 390×844：页脚「◈ 复杂版」胶囊可见、搜索框无遮挡、无横向溢出；复杂版顶部横条有「简约」按钮，更新卡在文档流末尾。
6. `check_newpages.py` 44 页 0 不合格；`check-agents.sh` 退出码 0；`/`、`/workbench`、`/desktop`、带版本号资源均 200；线上 `sw.js` 为 v4、manifest `start_url: /`。

## 四、提交链（均 push main，无 force）

`105e00b`（初版默认复杂版）→ `5e2063d` / `efea5dc`（手机端按钮位置修复）→ `2888e34`（**最终：默认简约版**，同步 canonical、切换按钮、PWA 壳）。

备份：改动前 `box backup` 生成 `/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261217-190355.tar.gz`。

## 五、19:24 疏朗化微调（老周看截图后说「过于拥挤了」）

对照老周截图：内容全挤在上半屏、右上胶囊叠三行、widget 与文件夹两排贴太近，下半反倒空着。做了「疏朗化」而不是回到之前的大空档：

- **右上减一行**：撤掉第三行「◈ 复杂版」胶囊，切换入口统一走页脚胶囊按钮（并把页脚按钮加强：渐变底、11.5px 加粗、hover 上浮）。右上恢复 4 个胶囊 / 2 行：反馈问题、动态 · 开、换个背景 / 轻音乐 · 关，轻音乐仍在动态壁纸正下方。
- **间距拉开**（仅基础样式，手机端媒体查询仍覆盖）：`.dk-widgets` margin-top 118→140、gap 14→18；卡片高 152→160；`.dk-folders` margin-top 20→34；foldergrid gap 20/26→24/34；pager 14→22；footer 12→22；dock margin-top 20→28；stage padding-bottom 28→40。
- 静态资源版本 `desktop.css?v=20261217d`；`index.html` 与 `desktop.html` 同步（仅 canonical 不同）。

验收（线上同一份 HTML/CSS/JS 本地渲染 + 线上截图）：时钟底 151 → widget 顶 198（47px）、widget 底 358 → 文件夹顶 392（34px）、分页 → 页脚 22px、页脚 → Dock 28px；右上 4 胶囊 2 行；页脚按钮 href `/workbench`；0 条 JS 异常。线上截图确认胶囊不再堆叠、各排留白舒展、页脚切换按钮醒目。`check_newpages.py` 44 页 0 不合格、`check-agents.sh` 0。提交 `2f1c715`。

## 六、仍待老周决定

- `/workbench`（复杂版）是否纳入 sitemap。
- T001（碎片治理）、T002（首页外链文件夹）任务卡仍「待验收」，按协作协议需 Cline 复核归档。
