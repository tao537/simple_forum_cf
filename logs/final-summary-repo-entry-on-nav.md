# 总结：两版导航站加入苦海阅读 GitHub 开源仓库入口（2026-12-18 17:17–17:30）

## 结果
- 老周澄清：要让开源仓库 `https://github.com/tao537/kuhai_reader_apk` 在**导航站**（`https://kuhai.de5.net/` 简约版 与 `/workbench` 复杂版）上能看到、能点进去。
- 提交 `8d1589f feat(nav): 两版导航站新增苦海阅读 GitHub 开源仓库入口`（已推 `main`，Pages 已发布，线上实测生效）。

## 改动
- **简约版**（`frontend/desktop.js`、`desktop.html`、`index.html` 同步）：
  - `FOLDERS` 的「苦海核心」文件夹新增 `X('苦海阅读源码', 'https://github.com/tao537/kuhai_reader_apk', 'github.com', '🐙')`（外链 `target=_blank rel=noopener`，抽屉内带「外链 ↗」；核心文件夹由 6 → 7 个入口；同时进入「工具」模式面板，因 `DK_MODES.tools` 含 `core`）。
  - 页脚新增 `<a href="…/kuhai_reader_apk" target="_blank" rel="noopener">🐙 开源仓库</a>`（桌面与手机首屏含页脚一键直达）。
  - 资源版本：`desktop.js?v=20261218c` → `20261218d`（两个 HTML 保持逐字节一致，CSS 未改）。
- **复杂版**（`frontend/workbench.js`、`workbench.html`）：
  - 新增 `REPO_TILE = { n: '开源仓库', u: REPO, d: 'github.com', e: '🐙', c1: '#4a5160', c2: '#1f232c' }`，在 `renderTiles()` 中作为常驻磁贴插在「常用资讯」文件夹之后（首页磁贴网格直接可见，4 列手机端第 2 格）。
  - `SITES_TOOL` 顶部加入 `['开源仓库', REPO, 'github.com']` → 「工具」模式面板、外链抽屉（工具/全部外链）均有入口；`modeList` 按 URL 去重。
  - 近期更新卡 `<aside id="wbUpdate">` 增加「苦海阅读开源仓库（GitHub）→」链接。
  - 资源版本：`workbench.js?v=20261218b` → `20261218c`（CSS 未改）。
- `sw.js` 未改（网络优先策略，无需升级版本）；未动 `common.js`、后端/DB/密钥，未 `wrangler deploy`。

## 验收
- 本地无头 Edge CDP `/tmp/repo_entry_test.py`：14 项全过（两版 × 桌面 1440×900 / 手机 390×844：页脚链接 href/target/rel；核心文件夹抽屉出现仓库入口且可点；工具模式面板恰好 1 个入口；复杂版首页磁贴 1 个且不重复、更新卡链接可见；0 非 CORS 控制台报错；无横向溢出）。
- 截图：`/tmp/repo-entry-dk-desktop-tools.png`、`/tmp/repo-entry-dk-core-mobile.png`、`/tmp/repo-entry-wb-tiles-mobile.png`、`/tmp/repo-entry-wb-tiles-desktop.png` 等（视觉确认入口可见、排版正常）。
- 线上 `https://kuhai.de5.net/`、`/workbench`（`/tmp/repo_online.py`）：桌面与手机两端入口均存在、移动端网格 4 列、桌面 8 列、无横向溢出、0 控制台报错；线上 HTML 已含 `desktop.js?v=20261218d`、`workbench.js?v=20261218c` 与仓库链接。
- `scripts/check_newpages.py`：46 页 0 不合格；`check-agents.sh` 退出 0。
- 注：`/desktop.html`、`/workbench.html` 现由 Pages 308 跳到 `/desktop`、`/workbench`（沿用之前的路由行为）。

## 备份
- 改动前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-171713.tar.gz`
