# 简约版自定义排列（拖动排序）— 完成总结

> 2026-12-18 02:10 – 02:30 · 主站纯前端 5 文件改动，未动后端/数据库/密钥，未改 `common.js`

## 一、需求

老周：「希望可以給到我們自定義他們位置的功能，就是和手機的軟件拖動移動位置類似」——
简约版首页的文件夹格子要能像手机桌面一样按住拖动换位。

## 二、做了什么

| 能力 | 说明 |
|---|---|
| 文件夹格子拖动换位 | 16 个文件夹组（含「我的添加」）按住拖到另一格即交换占位，其他格子平滑让位（FLIP 动画）；松手即保存 |
| 抽屉内图标拖动排序 | 点开任意文件夹后，内部图标（`.dk-app`）同样按住拖动排序；「恢复资源」按栏目分组，不参与排序 |
| 操作方式 | 桌面：鼠标按住移动 5px 即起拖；手机：长按 320ms 激活（带轻微振动），移动未到长按就取消，不影响原来的左右滑动翻页 |
| 拖动视觉 | 浮起克隆层跟随手指/指针（放大 + 阴影），原格留 30% 透明占位；松手浮层落回新槽位淡出 |
| 持久化 | `localStorage`：`dk_folder_order_v2`（文件夹组顺序）、`dk_item_order_v2`（各文件夹图标顺序，按 URL 记）；刷新/重开保持 |
| 恢复默认 | 有自定义排列时，文件夹网格下方出现「⟲ 恢复默认」按钮，点击清掉两个 key 并回到出厂排列；未自定义时隐藏 |
| 防误触 | 拖动结束 350ms 内吞掉这一次 click（不误开抽屉、不误跳外链）；拖动中屏蔽右键/长按菜单与原生链接拖拽 |
| 提示 | 文件夹下方小字「按住拖动可调整位置」；抽屉标题栏右侧提示「点击打开 · 按住拖动可调整顺序」 |

## 三、改动文件

- `frontend/desktop.js`（+267 行）：
  - 新增 `FOLDER_ORDER_KEY / ITEM_ORDER_KEY`、`applyFolderOrder()`、`applyItemOrder()`、`saveFolderOrderDom()`、`saveDrawerOrderDom()`、`hasCustomOrder()`、`updateOrderUi()`；
  - 新增通用 `makeSortable(container, opts)`：Pointer Events 实现（鼠标即拖 / 触摸长按 320ms）、ghost 浮层、`elementFromPoint` 找目标、`insertBefore` 换位 + FLIP 平滑、抽屉内部滚动自动滚边、`click` 捕获拦截、`contextmenu`/`dragstart` 屏蔽、`touchmove` 非 passive 防滚动；
  - `allFolders()` 末尾套用两组顺序；`renderFolders()` 写入 `data-sort-key`、调用 `updateOrderUi()`、打开抽屉时按最新顺序取 folder；
  - `appLink()` 写入 `data-sort-key`；`openDrawer()` 设置 `CURRENT_DRAWER` 与提示文案；`closeDrawer()` 清空；
  - `bind()` 初始化 `folderSort` 与抽屉 sortable、绑定 `#dkResetOrder`；滑动翻页判断 `folderSort.isBusy()`（仅在正在拖动/刚拖完时跳过）；
- `frontend/desktop.css`（+21 行）：拖动排序样式（`cursor:grab/grabbing`、`.dk-drag-src` 占位、`.dk-drag-ghost` 浮层、放大阴影、禁 `-webkit-touch-callout`/`user-select`、`.dk-sorthint`、`.dk-addbtn[hidden]`）；
- `frontend/desktop.html` 与 `frontend/index.html`（保持完全一致）：`.dk-foldernav` 加 `dk-sorthint` 提示与 `#dkResetOrder` 按钮；抽屉 tip 加 `id="dkDrawerTip"`；资源版本号 → `desktop.css?v=20261218a`、`desktop.js?v=20261218a`；
- `frontend/sw.js`：`VERSION` v8 → **v9**。

## 四、验收（无头 Edge 149 · CDP · 32 项全过）

- 桌面 1280×900：初始 16 组（ai, core, arcade, read…）、恢复按钮隐藏；鼠标拖 ai → 第 3 格，顺序 `core, arcade, ai…`，写入 `dk_folder_order_v2`，拖动后抽屉不弹出、ghost 清理、恢复按钮显现；刷新顺序保持；点「恢复默认」回到出厂并清空两个 key、按钮复隐；
- 普通点击文件夹仍正常打开抽屉，提示文案正确；抽屉内拖 `豆包` 到第 3 位：写入 `dk_item_order_v2`、重开抽屉与刷新后均保持（修掉「闭包旧顺序」问题）；重置后两个顺序均清空；
- 手机 390×844 + 触摸事件：长按 420ms 激活 ghost、拖 ai → 第 4 位成功且不误开抽屉；轻点正常开抽屉；抽屉图标触摸拖动成功；加一个自定义图标（17 组 → 2 页）后左滑翻页正常（第 1/2 → 2/2），长按拖动后不会误触发翻页；
- 桌面/手机 console 过滤本地跨域噪声后 0 报错；`scrollWidth==innerWidth==390` 无横向溢出；
- `scripts/check_newpages.py`：46 页 0 不合格；`bash /home/zhong/Disk_C/ai/check-agents.sh`：退出码 0（通过 33 / 警告 1 / 失败 0，警告为既有 APK 子工程未登记）。

## 五、备份与回滚

- 改动前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-021142.tar.gz`（约 183 MB，`27674b5` 基线）；
- 回滚：`git revert <本次提交>`，或 `git checkout 27674b5 -- frontend/desktop.js frontend/desktop.css frontend/desktop.html frontend/index.html frontend/sw.js`；
- 用户数据回滚：浏览器里清掉 `dk_folder_order_v2` / `dk_item_order_v2`（或点「恢复默认」）即回出厂排列。

## 六、已知边界

- 每页 16 格只覆盖当前页排序；如果因添加自定义图标出现第 2 页，拖动第 1 页只改第 1 页的 16 格，其余按原顺序顺延（代码已按「当前页片段替换」处理，不会丢组）；
- 「恢复资源」（150 条，按栏目分组）不参与抽屉拖动排序；
- 排序数据只存本机浏览器，不跨设备同步（与「添加自定义图标」一致，无后端写入）。
