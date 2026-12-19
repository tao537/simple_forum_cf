# fp-worker（kfp）

- Worker 名称：`kfp`
- 路由：`kuhai.de5.net/__fp`（zone `kuhai.de5.net`）
- KV 绑定：变量名 `FP_KV` → 命名空间 `kfp-data`（ID `4033877b1a3343c88e3d09914c13edab`）
- 数据：每条 `fp:<base36 时间戳>:<随机>`，TTL 30 天；`console.log('FP ...')` 可在 Worker 日志查看
- 客户端：`frontend/fp.js`（由站点 HTML 底部引入）
- 2026-12-19 通过 Cloudflare 面板部署，源码留档以此文件为准。
