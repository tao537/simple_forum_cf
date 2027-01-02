/* ============================================================
   sw.js — 苦海站点 PWA 离线静态壳（音乐页 + 简约版/复杂版首页共用）
   由 music-save.js 与 desktop.js 注册同一路径，register 幂等；
   只在根 scope 内对下面这份白名单生效。
   严格边界：
     · 不缓存 /api/* 与任何非白名单 URL
     · 不拦截非 GET 请求
     · 不拦截跨域请求
     · 不改写页面内容、不改播放器引擎、不动 localStorage
   策略：网络优先，成功则写入缓存；离线时回退缓存（忽略 ?v= 查询串）。
   版本常量升一位，activate 时清理所有旧版 kuhai-music-* 缓存。
   新增于 2026-12-17（music-save）；2026-12-17 追加桌面首页静态壳（v2）；
   2026-12-17 19:10 补 workbench 资源（v3）；19:16 默认首页定为简约版，/workbench 为复杂版（v4）；
   19:35 简约版版面自适应 + 图标 4×2 两页，刷新静态壳（v5）；
   2026-12-18 01:50 简约版文件夹拆散为 16 组两页排满、添加图标移到分页栏（v6）；
   2026-12-18 02:05 收缩桌面端文件夹方块横向间隙（v7）；
   2026-12-18 02:09 16 组文件夹并入单页 4×4 排满，添加按钮独立（v8）；
   2026-12-18 02:25 简约版文件夹与抽屉图标支持按住拖动自定义排列（v9）；
   2026-12-18 02:45 简约版桌面文件夹改为每排最多 6 格（16 组 6+6+4 三排）、Dock 固定在视口底部（v10）。
   2026-12-18 02:55 复杂版 /workbench 支持鼠标滚轮切换分类（AI/编程/设计/摸鱼/影音/主页，v11）。
   2026-12-18 11:30 两版改版：右侧模式栏（主页/学习/二次元/娱乐/办公/生活/AI/工具，原地切换）+ 紧凑排版 + 壁纸随机/自定义（v12）。
   2027-01-02：首页壁纸库体系并修复站内入口（v20）；滑动引导改为左右+上滑双轨迹光点拖尾（v22）。
   ============================================================ */

const VERSION = 'v22';
const CACHE_PREFIX = 'kuhai-music-';
const CACHE = CACHE_PREFIX + VERSION;

/* 音乐页静态壳：路径白名单，查询串（?v=）不影响匹配 */
const SHELL_PATHS = [
  '/music',
  '/music.css',
  '/music-playlists.js',
  '/spotify.js',
  '/music-save.js',
  '/music-save.css',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

/* 简约版静态壳（2026-12-17 追加）：/ 为默认首页，/desktop 为同页别名 */
const DESKTOP_SHELL_PATHS = [
  '/',
  '/desktop',
  '/desktop.css',
  '/desktop.js',
  '/desktop-data.js',
  '/desktop-wall.js',
  '/home-app.js',
  '/home-app.css',
  '/home-extra.js',
  '/home-extra.css',
  '/home-anime.css',
  '/home-look.js',
  '/manifest-desktop.webmanifest',
  '/accelerator',
  '/external',
];
/* 复杂版静态壳（2026-12-17 19:10 追加）：/workbench */
const WORKBENCH_SHELL_PATHS = [
  '/workbench',
  '/workbench.css',
  '/workbench.js',
];
const ALL_SHELL_PATHS = [...SHELL_PATHS, ...DESKTOP_SHELL_PATHS, ...WORKBENCH_SHELL_PATHS];
const SHELL = new Set(ALL_SHELL_PATHS);

/* 安装期预热：逐个 add 且允许个别失败，避免一个资源 404 拖垮整个 SW */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(ALL_SHELL_PATHS.map((u) => cache.add(u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE)
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 非 GET 一律不拦
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 跨域、非同源不拦
  if (url.origin !== self.location.origin) return;

  // 后端接口永不缓存、永不拦截（包括带查询串的情况）
  if (url.pathname.startsWith('/api/')) return;

  // 白名单之外（含所有旧页、common.js、vendor、CF beacon 等）一律不拦
  if (!SHELL.has(url.pathname)) return;

  event.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    // 只缓存同源基本响应，避免把 opaque / 重定向响应写进壳
    if (res && res.ok && res.type === 'basic') {
      try { await cache.put(req, res.clone()); } catch (e) { /* 配额不足等情况忽略 */ }
    }
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return new Response('离线，且这个页面还没有缓存。联网打开一次 /music 即可。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}
