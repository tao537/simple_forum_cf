# 两版改版：右侧模式栏 + 紧凑排版 + 壁纸自定义/随机（2026-12-18 11:30）

## 需求
用户发来 3 张参考截图：「我本意是做成这种可以上下翻动，并且排版较为紧凑的。而且你看到右边的这个侧边栏，点开可以选择这个是学习模式还是什么二次元或者娱乐。」
确认后：「两个版本都先这样来，我在你完成之后还要看一下是否适合的。其他都是理解的对的。而且你看壁纸还是可以自定义或者随机的。可是你要考虑到手机用户的体验。我们的大部分用户都是手机。」

落地到两版：简约版 `/`（`desktop.*`，手机访问与 `index.html` 同一份）与复杂版 `/workbench`（`workbench.*`）。

## 实现

### 简约版（`desktop.html` / `index.html` 同步、`desktop.css`、`desktop.js`）
- **右侧模式栏** `#dkModes`（`dk-modes` 固定右缘居中，毛玻璃）：主页 / 学习 / 二次元 / 娱乐 / 办公 / 生活 / AI / 工具（8 个）+ 分隔线 + 壁纸按钮。`.dk-stage`/`.dk-topright` 桌面让出右缘 82–96px，`body[data-dk-mode]` 控制显隐。
- **原地切换**：非主页时隐藏 `.dk-widgets`/`.dk-folders`，显示 `#dkModePanel`（标题「XX模式」+ 入口数 + 「点击图标打开 · 上下滚动查看更多」），`#dkModeGrid` 内按现有文件夹数据聚合去重（`DK_MODES` → `modeItems()`），外链新窗口 + `rel=noopener`，点击走 `openItem()`；选择存 `dk_mode_v1`，刷新恢复并滚回顶部。桌面 ≥1081 模式面板上边距与小组件一致（`clamp(126px,10vw,144px)`）避开绝对定位的时钟/搜索/右上胶囊；≤1080 头部在文档流，面板 `order:4` 排在搜索框后、页脚前。
- **紧凑排版**：桌面 ≥1081 收紧小组件卡片高度/字号、文件夹块 `clamp(70px,min(7vw,9.6vh),92px)`、8 列 2 排（`max-width: 8*blk+7*gap`）、间距缩小；保留窗口变矮时整页原生上下滚动（1440×900 一屏内，1366×768/1280×720 也刚好；1024×768 矮窗口可滚；1440×560 实测滚轮有效）。
- **壁纸**：4 套预设（浅紫/暖橘/薄荷/樱粉）+ 🎲 随机 + 🖼 自定义本机图片（`FileReader`→canvas 分级压缩 `[[1440,.78],[1180,.7],[960,.62],[760,.55],[600,.5]]`，dataURL ≤1.10MB 接受、>1.30MB 拒绝，存 `dk_wall_photo_v1`，quota 异常捕获）+ 清除自定义。`applyWallpaper()` 写 `body[data-wall]` / `body[data-dk-wallmode]` 与 `#dkWallPhoto` 背景（自定义照片叠 `rgba(255,255,255,.44→.24)` 保证浅色主题可读）。顶部「换个背景」按钮改为循环切换（照片→预设 0→下一个预设）。
- **手机端（≤767）**：右栏 46px（按钮 42×40，可点 ≥38px），`.dk-stage { padding: 34px 58px 22px 12px }`（34 让开 26px 菜单栏，修复时钟被遮）；文件夹 4 列等宽；卡片 68vw 横滑；Dock 仍按原规则跟随文档流排在页脚后（不遮挡右栏）；无横向溢出。

### 复杂版（`workbench.html`、`workbench.css`、`workbench.js`）
- **模式栏右移**：`.wb-rail` 桌面 `left:auto; right:12px; top:14px; bottom:14px; width:54px`；按钮改为 8 个模式 `data-mode`（⌂ ✎ ✦ ♪ ▤ ☕ ✧ 🧰）+ 底部：简约版链接 / 壁纸 / 设置 / 动效。移除旧 `data-rail` 分类按钮与 `openCatDrawer`、`railCurrent`、`setRailActive` 及滚轮切分类监听（不再拦截页面滚动）。
- **原地切换**：`WB_MODES`（home/study/anime/fun/office/life/ai/tools）复用现有 `SITES_*`/`CATS.*` 数据（`modeList()` 去重），`renderMode()` 写 `body[data-wb-mode]`、高亮 `.wb-on`、填充 `#wbModePanel`（`#wbModeGrid` 内 `a.wb-mode-app`）；非主页隐藏 `.wb-row1/.wb-row2/.wb-row3/#wbTiles`；选择存 `mode_v1`，刷新恢复；切换/重复点击都滚回顶部并 toast。
- **天空壁纸**：3 套预设（深空/极光/暮色 `body[data-sky="0|1|2"]`）+ 随机 + 自定义图片（压缩分级 `[[1600,.78],[1280,.7],[1024,.62],[800,.55],[640,.5]]`，存 `kuhai_desktop_wb_sky_photo_v1`，`body[data-sky="photo"]` + `.wb-sky` 内联背景叠暗色渐变）+ 清除自定义；弹层 `#wbWallPop`。
- **手机端（≤820）**：`.wb-rail` 固定右缘 46px（按钮 42×40）；`.wb-main { padding: 8px 60px 88px 12px }`；`#wbTiles` 4 列；`.wb-dock { left:6px; right:60px; bottom:8px }` 不压右栏；模式面板 4 列；`#wbUpdate` 等卡片紧凑；无横向溢出。

### 版本与缓存
- `desktop.css/js?v=20261218c`（`index.html` 同步）；`workbench.css/js?v=20261218b`；`sw.js` `VERSION` v11→v12（注释同步），`SHELL_PATHS` 未动。

## 验收（无头 Edge 149 · CDP，`/tmp/redo_test.py`，183 项全过）
- 两版 × 桌面 1440×900 / 手机 390×844 共 4 组：
  - 默认主页、8 个模式按钮、右侧栏贴右缘且不与顶栏/网格/Dock 重叠、无横向溢出；简约版 16 文件夹（桌面 8×2、手机 4 列）、工作台磁贴 ≥10；
  - 7 个非主页模式逐个点击：标题/入口数/链接有效/高亮/隐藏主页内容/4 列（手机）/网格不超右栏/面板不压头部（简约版新增断言）；
  - 回主页恢复、模式刷新持久化、滚轮不再切模式且能滚动页面（桌面在 1440×560/600 矮视口验证，手机直接验证）；简约版 1440×560 短视口也有滚动；
  - 常用资讯/分类抽屉、设置弹窗仍可用；壁纸弹层开关、预设、随机、自定义照片（应用/刷新保持/清除）两版两尺寸均通过；
  - 无业务 console 错误。
- 截图：`/tmp/dk-redo-{desktop,mobile}-{home,study,wallphoto}.png`、`/tmp/wb-redo-{desktop,mobile}-{home,study,wallphoto}.png`（已人工查看）。
- `scripts/check_newpages.py`：46 页 0 不合格；`bash /home/zhong/Disk_C/ai/check-agents.sh`：通过 33 / 警告 1 / 失败 0，退出 0。

## 备份与回滚
- 改动前备份：`/home/zhong/Disk_C/ai/backup/simple_forum_cf-20261218-111028.tar.gz`（246,339,656 B）。
- 回滚：`git revert ad54a31 a1aa781 a252ab6`；单文件回退：`git checkout b6a624e -- frontend/desktop.css frontend/desktop.html frontend/index.html frontend/desktop.js frontend/workbench.css frontend/workbench.html frontend/workbench.js frontend/sw.js`。

## 已知取舍 / 待老周确认
- 「上下翻动」按**原生整页上下滚动**实现（不做整屏分页）；桌面端 1440×900 因排版紧凑正好一屏内，更矮窗口/更多入口时自然滚动；手机端始终可滑动。
- 桌面端自定义照片加了浅白蒙层以保证浅色主题文字可读，照片偏柔和；如希望照片更通透可再调低蒙层或让标题改白。
- 复杂版原「滚轮切换分类」已按本次需求替换为右栏点选 + 原生滚动。
