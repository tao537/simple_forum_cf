# 完成总结 — 首页新增「二次元」「其他」外链文件夹（T002 第二段）

- 日期：2026-12-17
- 提交：`ff0ac53` feat(frontend): 首页新增「二次元」「其他」两个外链文件夹（T002 整理，抽屉可滚动+图标失败回退首字）
- 协作任务：`/home/zhong/Disk_C/ai/协作/任务/T002-本机网站内容补充.md`（第一段 Cline 抓取拆表 → 第二段 WorkBuddy 整理上传）

## 做了什么

按老周指定，把 T002 整理出的外链按「二次元 / 其他」分成两个分类，放到站点首页（`/`，即 `frontend/desktop.html` 与 `frontend/index.html` 共用的 `frontend/desktop.js`）：

- `frontend/desktop.js` `FOLDERS` 新增两个文件夹（插在「外链常用」之后）：
  - `id: 'anime'`「二次元」10 个入口：哔哩哔哩、trace.moe、白鹭学园、萌哩、星尘星言、ACGN导航、二次元导航网、ManyACG、JoyACG、ACG DUDE
  - `id: 'more'`「其他」62 个入口：AI 16、学习 13、生活 13、工具 8、导航 9、影音 2、社区 1（明细见 `协作/产出/T002-第二段-可用外链整理.csv`）
  - 全部为外站 `X(名称, URL, 域名)`：图标经 `/api/proxy` 取 favicon.im，失败回退本地首字徽章
- `frontend/desktop.css`：`.dk-drawer` 增加 `max-height: min(78vh, 720px); overflow-y: auto`，62 条抽屉可在 PC 滚动（手机端原有 `max-height:80vh; overflow-y:auto`）
- `frontend/desktop.js` 修 `makeIcon` / `dockIcon`：favicon 加载失败时恢复显示首字（原来 `img.remove()` 后图标空白，违背「失败回退、不能破图」）
- 未改 `common.js`、旧页业务、后端与密钥；HTML 无需改（`index.html` 与 `desktop.html` 共用 `desktop.js/desktop.css`）

## 验收结果

- 本地无头 Edge + CDP：**20/20 通过** —— 文件夹总数 12（9 旧 + 2 新 + 添加）、aria 10/62、抽屉标题/条目数、外链 `target=_blank rel=noopener`、抽屉可滚动且不超出视口、PC/手机无横向溢出、JS 无异常无 console.error、图标失败回退首字（网格 + 抽屉）。
- 截图核对：PC 首页第二行出现「二次元」「其他」两个文件夹；「其他」抽屉磨砂卡、5 列、可滚动。
- 线上发布后：`https://kuhai.de5.net/desktop.js` 含 `id: 'anime'` / `id: 'more'`；`/ /portal /nav /forum /tools /novel /game /music /admin /login /blog /ai-nav /games` 全部 200。
- `scripts/check_newpages.py` 44 页 0 不合格；`check-agents.sh` 34/34 通过。

## 产出位置（协作区）

- `协作/产出/T002-第二段-可用外链整理.csv`（71 条候选）
- `协作/产出/T002-第二段-整理说明.md`（口径 / 剔除 / 探活 / 落点）
- `协作/产出/T002-第二段-上传记录.md`（本段上传记录）
