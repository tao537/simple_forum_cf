# minesweeper — 本地副本说明

上游项目没有提供 README 文件，这里补一份运行说明，方便日后维护。

- 来源：https://github.com/pwmarcz/kaboom
- 许可：MIT，原文见同目录 `LICENSE`；完整来源与署名见 `ATTRIBUTION.md`
- 运行方式：直接用浏览器打开本目录的 `index.html` 即可，不需要构建、不需要服务器、不需要账号。
- 资源清单：`index.html`、`index.js`、`sat.js`、`style.css`、`sprites.svg`、`lib/`（本地打包的样式与脚本）。
- 本站适配：站外 `<a href>` 已替换为纯文本，`local-fix.css` 负责窄屏自适应与按钮尺寸；未改动游戏逻辑。
- 特性：雷不在开局预先布置，而是随推理过程确定，因此不存在必须靠运气的残局；盘面宽高与雷数可自定义。
