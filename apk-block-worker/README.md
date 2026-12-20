# apk-block-worker（apk-parts-404）

用途：对已下架的苦海阅读 APK 分片直链统一返回 404，绕开 Cloudflare 缓存层残留的旧文件。

## 背景

- 2026-12-20：GSC 对 `kuhai.de5.net` 报站点级「安全问题」。方案 A 下架了 `frontend/download/parts/` 两个 APK 分片，下载页改指 GitHub Releases（commit `c68ec57`）。
- 源站文件删除后，旧 URL 仍返回 200：`?` 查询串能 404（cache miss 回源），无查询串 200（缓存命中）。
- 已尝试且无效：控制台「自定义清除 URL」、「清除所有内容」、开发模式、Cache Rule（`/download/parts/*` Bypass Cache）。
- 结论：旧文件卡在 Pages 资产缓存层，zone 级清除触及不到。用 Worker 路由在缓存命中之前拦截，返回 404。

## 部署信息

- Worker 名称：`apk-parts-404`
- 部署命令：本目录内 `npx wrangler deploy --minify`（经 `backend/node_modules/.bin/wrangler`），版本 `be2b8db2`
- 路由（zone `kuhai.de5.net`）：`kuhai.de5.net/download/parts/*` → `apk-parts-404`
- 路由在 Cloudflare 控制台添加（未在 wrangler.toml 配 routes，避免覆盖 zone 上其它路由）

## 验证（2026-12-20）

- `https://kuhai.de5.net/download/parts/app-release-10.0-kuhai.1.apk.part1` → **404**（`404 Not Found`）
- `...part2` → **404**
- 首页 / `/download/` / `/download/version.json` → 200，不受影响
- 缓存规则 `Block old APK parts`（Cache Rules）仍保留，作为双保险
