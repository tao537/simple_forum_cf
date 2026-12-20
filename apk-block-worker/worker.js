// Cloudflare Worker —— 拦截已下架的苦海阅读 APK 分片直链，统一返回 404。
// 背景：2026-12-20 GSC 站点级「安全问题」警告，APK 分片已从站内移除并改由 GitHub Releases 分发，
// 但旧 URL 在 CDN 缓存层仍返回 200（ur 带查询串才 404）。用 Worker 路由在缓存之前拦截，确保彻底 404。
// 只处理 /download/parts/*，其余请求透传（正常不会命中该路由）。
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/download/parts/')) {
      return new Response('404 Not Found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    return fetch(request);
  },
};
