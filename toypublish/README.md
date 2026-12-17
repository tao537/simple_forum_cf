# bilibili Toy 发布包总清单

> 整理于 2026-12-17 22:55。11 款均为本站自主开发的纯前端小游戏，代码与文案自有，无第三方游戏 IP、角色立绘或外部素材。
> **状态：资格申请已备文案，等老周本人发出；尚未登录、未发布任何 Toy。**

## 一、文件说明

- `<slug>-toy.zip`：上传包，目录结构可直接被 Toy 接受（含 `index.html` 或完整 vendor 目录）。
- `covers/cover-<slug>.png`：封面图，1200×900（4:3，Toy 要求尺寸）。
- `上传说明-<slug>.md`：该款的填表文案、tag、视频脚本、玩法说明。
- `src/<slug>/index.html`：7 款内联游戏的独立页源（已去 `/static-pages.*` 与站内导航依赖）。
- `资格申请文案.md`：论坛帖 + 私信版，按官方三条格式写好。
- `cover-2048.html` / `covers/*.html`：封面源文件（本地 HTML，可改文案后重新截图）。

## 二、11 款清单

| # | 游戏 | zip | 大小 | 封面 | 说明 | 独立性验证 |
|---:|---|---|---:|---|---|---|
| 1 | 2048 数字合成 | `2048-toy.zip` |  322 KB | `cover-2048.png` | `上传说明-2048.md` | ✅ 零外链 / 零 API |
| 2 | 贪吃蛇 | `snake-toy.zip` |  50 KB | `covers/cover-snake.png` | `上传说明-snake.md` | ✅ |
| 3 | 打砖块 | `breakout-toy.zip` |  279 KB | `covers/cover-breakout.png` | `上传说明-breakout.md` | ✅ |
| 4 | 扫雷 | `minesweeper-toy.zip` |  103 KB | `covers/cover-minesweeper.png` | `上传说明-minesweeper.md` | ✅ |
| 5 | 每日 24 点 | `daily-toy.zip` |  6 KB | `covers/cover-daily.png` | `上传说明-daily.md` | ✅ |
| 6 | 猜数字 | `guess-number-toy.zip` |  6 KB | `covers/cover-guess-number.png` | `上传说明-guess-number.md` | ✅ |
| 7 | 记忆翻牌 | `memory-toy.zip` |  6 KB | `covers/cover-memory.png` | `上传说明-memory.md` | ✅ |
| 8 | 诗词填空 | `poem-toy.zip` |  6 KB | `covers/cover-poem.png` | `上传说明-poem.md` | ✅ |
| 9 | 随机点名 | `random-picker-toy.zip` |  6 KB | `covers/cover-random-picker.png` | `上传说明-random-picker.md` | ✅ |
| 10 | 反应速度 | `reaction-toy.zip` |  6 KB | `covers/cover-reaction.png` | `上传说明-reaction.md` | ✅ |
| 11 | 60 秒打字 | `typing-test-toy.zip` |  6 KB | `covers/cover-typing-test.png` | `上传说明-typing-test.md` | ✅ |

**独立性验证口径**：逐个 zip 解包，`html/js/css/md` 中不得有站外 `href/src`、`/api/`、`/static-pages`、`/vendor/` 引用；11/11 通过。7 款内联页已改为独立单页，`file://` 打开无报错。

## 三、发布顺序（建议）

| 批次 | 游戏 | 理由 |
|---|---|---|
| 首批试水 | 2048 | 认知度最高，先跑通上传→审核→绑定视频链路 |
| 首批 | 贪吃蛇、打砖块、反应速度 | 经典 + 结果可晒，拿试玩量 |
| 第二批 | 扫雷、24 点、诗词填空 | 脑力向，配视频讲解 |
| 第三批 | 记忆翻牌、猜数字、随机点名、打字测试 | 互动 / 工具向 |

## 四、人工待办（AI 不代做）

1. 老周用本人 B 站账号在开发者论坛【资格申请】发创意帖，或按私信版发给官方。
2. 资格通过后，逐款上传 zip、填表、传封面、提交审核。
3. 审核通过后发演示视频、绑定 Toy、带 tag `bilibilitoy` 与话题 `哔哩哔哩Toy创意挑战`、申请推流。
4. 演示入口 `https://kuhai.de5.net/games` 保持真实可玩（资格申请里作为 demo）。

## 五、回滚

本目录是纯产物，不参与站点运行；删除或覆盖本目录不影响 `kuhai.de5.net`。源数据在 `frontend/games/`、`frontend/vendor/games/`。

> — 由 WorkBuddy 于 2026-12-17 22:55 整理
