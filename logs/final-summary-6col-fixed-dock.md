# 简约版文件夹每排 6 格 + Dock 固定底部 — 完成总结

> 2026-12-18 02:36 – 02:45 · 主站纯前端改动（只动 `desktop.css` / 两个 html 版本号 / `sw.js`），未动 JS 逻辑、后端、数据库、密钥

## 一、需求（老周原话）

- 截图里 4 列方块空隙很大：「這個寬度太小了要大約四個方塊的橫向的空間」；
- 随后说明：「應該是要每排可以排下六個方塊的長度，現在只能排下四個。就是我不想讓這個方塊的數量多，導致這個最下面的這個最近點擊的這個狀態欄，被放到了下面，就是我希望固定這個狀態欄。」

## 二、改动

| 项 | 之前 | 现在 |
|---|---|---|
| 文件夹网格（桌面） | `grid` 4 列（`repeat(4, max-content)`，gap `clamp(22px,3vw,40px)`），16 组 4 排 | `flex` 自动换行居中，行宽 = **6 个方块 + 5 个间隙**（`max-width: calc(6 * var(--dk-blk) + 5 * var(--dk-gapx))`；`--dk-blk: clamp(80px,min(8.4vw,11vh),112px)`，`--dk-gapx: clamp(18px,2.3vw,32px)`）。16 组排成 **6 + 6 + 4 三排**，末排 4 格居中 |
| 手机端（≤767px） | 4 列等宽 grid | 不变（媒体查询里改回 `display:grid; repeat(4,minmax(0,1fr))`，`.dk-folder` 宽度 auto） |
| Dock（最近点击/推荐） | 文档流末尾（`relative` 居中，内容变长就被顶到页面最下方，需要滚到底才看见） | **`position: fixed` 固定视口底部居中悬浮**（`left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom))`，`width:max-content`，`margin:0 auto`，`z-index:30`）；`dk-collapsed` 仍可下滑收起（只露 24px 把手） |
| 页脚避让 | 无 | `.dk-stage` 底部内边距 24px → **96px**（桌面），滚动到底时页脚底部与 Dock 顶留约 18px 空隙，不被永久遮挡 |
| 手机端 Dock | 跟随文档流 | 保持不变（原注释：微信内置浏览器长截图会把 fixed 元素画到顶部） |
| 版本 | `desktop.css?v=20261218a`；sw `v9` | `desktop.css?v=20261218b`；sw **`v10`**；`desktop.html`/`index.html` 同步 |

改动原因补充：整体高度比 4 列时少一排（约 135px），1280×900 下整页只比一屏高 28px；同时 Dock 固定后不再受内容长度影响。

## 三、验收（无头 Edge 149 · CDP）

**布局脚本（49 项全过）**，在 6 个视口实测：

| 视口 | 每排格数 | 网格宽 | Dock |
|---|---|---|---|
| 1280×900 | 6,6,4（末排居中，网格宽 741.2 = 6×99+5×29.4） | 741.2 | fixed，bottom=886（900-14），滚动到底位置不变，页脚 gap 18px |
| 1440×900 | 6,6,4 | 754.0 | fixed，同上 |
| 1920×1080 | 6,6,4 | 832.0 | fixed，bottom=1066 |
| 1024×768 | 6,6,4 | 624.6 | fixed，bottom=754，页脚不被遮挡 |
| 768×1024 | 6,6,4 | 570.0 | fixed，bottom=1010 |
| 390×844（手机） | 4,4,4,4（grid） | 364 | static（文档流），无横向溢出（scrollW=390） |

- 桌面 Dock：`position:fixed`、左右不超宽、初始可见、滚动到底位置不变、页脚不被永久遮挡；`scrollWidth` 无横向溢出；各视口 0 console 错误（过滤本地跨域噪声）。
- 截图目检：`/tmp/layout-desk1280.png`（整页 6+6+4 + 底部悬浮 Dock）、`/tmp/layout-desk1280-bottom.png`（滚动到底页脚与 Dock 间距正常）、`/tmp/layout-mob390.png`（手机 4 列未变）。
- **拖拽排序回归** `/tmp/test_drag.py`：32 项全过（鼠标拖文件夹、持久化、恢复默认、抽屉图标拖动、触摸长按拖动、滑动翻页、拖动不误触翻页）——flex 布局下 FLIP 与命中检测正常。
- `scripts/check_newpages.py`：46 页 0 不合格；`bash /home/zhong/Disk_C/ai/check-agents.sh`：退出码 0（通过 33 / 警告 1 / 失败 0）。

## 四、备份与回滚

- 本次改动后、提交前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-023924.tar.gz`；
- 回滚：`git revert <本次提交>`，或 `git checkout 061cd90 -- frontend/desktop.css frontend/desktop.html frontend/index.html frontend/sw.js`（回到 4 列 + Dock 文档流状态）。
