# minesweeper — 第三方游戏署名与来源

- 上游项目：https://github.com/pwmarcz/kaboom
- 许可证：**MIT**（原文见同目录 `LICENSE`）
- 许可摘要：Copyright (c) 2019 Paweł Marczewski <pwmarcz@gmail.com> Permission is hereby granted, free of charge, to…
- 上游快照：从仓库默认分支下载的 zip（2026-12-16），未经构建工具处理；无框架、无 CDN、无外部字体。
- 署名：Paweł Marczewski

## 本站做的本地适配（不改变游戏玩法）
1. `index.html` 中的站外 `<a href>` 全部替换为纯文本 `<span>`，去除 `_blank`：避免内嵌页面出现外链跳转或弹窗。
2. 增加 `local-fix.css`：容器/canvas 自适应宽度、按钮最小 44px、补齐 viewport，保证手机无横向滚动。
3. 保留 LICENSE、README（上游有则保留）与全部运行资源（js/css/images/audio/fonts/lib），全部本地托管。
4. 未启用任何自动播放音频、统计脚本、数据收集或外部请求。
