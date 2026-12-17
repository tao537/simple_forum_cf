// ================================================================
//  /api/proxy — 桌面门户真实外部数据白名单代理
//  --------------------------------------------------------------
//  只做「白名单目标 GET 转发 + 分级缓存 + CORS」，不含任何业务逻辑：
//    · 不读 DB / KV / 密钥，不写任何数据，不记录目标 URL 日志
//    · 只允许下方 ALLOW_HOSTS 里的 host，禁止任意 URL 开放代理
//    · 只支持 GET；模拟常规浏览器 UA；透传上游 Content-Type
//    · 失败统一返回 JSON 错误，前端自行降级到缓存/本地徽章
//  新增于 2026-12-17（desktop-os-v2）。
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';

const routes = new Hono<Env>();

// 项目 tsconfig 的 lib 只有 ESNext，没有 Workers/DOM 运行时类型（既有模块因此有 78 条同类诊断）。
// 这里通过 globalThis 取运行时全局，保持「tsc 诊断不增加」。
const G = globalThis as any;

/** 严格 host 白名单：只有这些目标可被转发（精确匹配，不做后缀通配） */
const ALLOW_HOSTS = new Set([
  '60s.viki.moe',        // 60s 开源 API：热搜（weibo/zhihu/douyin）、天气、每日 60 秒
  '60api.09cdn.xyz',     // 60s 备用域名（部分链路 TLS 不通，保留给 Workers 环境）
  'uapis.cn',            // 天气备用（/api/v1/misc/weather）
  'wttr.in',             // 天气补充：最高/最低温（format=j1）
  'api.iowen.cn',        // 站点图标备用
  'favicon.im',          // 站点真实 favicon
  'a.favicon.im',        // favicon.im 的静态资源域名（其 302 目标）
]);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_BYTES = 2 * 1024 * 1024; // 上游响应上限 2MB，避免被当成大文件管道

/** 按 host + 路径决定 Cache-Control：热搜 5 分钟 / 天气 30 分钟 / 图标 7 天 */
function cacheControl(host: string, path: string): string {
  const icon = host === 'favicon.im' || host === 'a.favicon.im' || host === 'api.iowen.cn';
  if (icon) return 'public, max-age=604800, stale-while-revalidate=86400';
  const hot = path.includes('/hotboard') || path.startsWith('/v2/weibo') || path.startsWith('/v2/zhihu') || path.startsWith('/v2/douyin');
  if (hot) return 'public, max-age=300, stale-while-revalidate=120';
  const weather = host === 'wttr.in' || path.includes('/weather');
  if (weather) return 'public, max-age=1800, stale-while-revalidate=600';
  return 'public, max-age=300, stale-while-revalidate=120';
}

function fail(c: any, status: number, error: string, message: string) {
  return c.json({ error, message }, status);
}

routes.get('/api/proxy', async (c) => {
  const raw = String(c.req.query('target') || '').trim();
  if (!raw) return fail(c, 400, 'missing_target', '缺少 target 参数');
  if (raw.length > 1024) return fail(c, 400, 'target_too_long', '目标地址过长');

  let url: any;
  try {
    url = new G.URL(raw);
  } catch {
    return fail(c, 400, 'bad_target', '目标地址不合法');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return fail(c, 400, 'bad_scheme', '只支持 http/https');
  }
  if (url.username || url.password) {
    return fail(c, 400, 'bad_target', '目标地址不合法');
  }
  if (!ALLOW_HOSTS.has(url.hostname.toLowerCase())) {
    return fail(c, 403, 'host_not_allowed', '目标 host 不在白名单内');
  }

  let upstream: any;
  try {
    upstream = await G.fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: G.AbortSignal.timeout(8000),
      headers: {
        'User-Agent': UA,
        'Accept': 'application/json,image/avif,image/webp,image/png,image/svg+xml,text/plain,*/*',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        // 少数上游对来源站有校验，按目标 host 给一个常规 Referer（不含任何本机信息）
        'Referer': url.origin + '/',
      },
    });
  } catch {
    return fail(c, 502, 'upstream_unreachable', '上游暂时无法访问');
  }
  if (!upstream.ok) {
    return fail(c, 502, 'upstream_status', '上游返回 ' + upstream.status);
  }

  let body: ArrayBuffer;
  try {
    body = await upstream.arrayBuffer();
  } catch {
    return fail(c, 502, 'upstream_body_error', '上游响应读取失败');
  }
  if (body.byteLength > MAX_BYTES) {
    return fail(c, 502, 'upstream_too_large', '上游响应过大');
  }

  const headers = new G.Headers();
  headers.set('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
  headers.set('Cache-Control', cacheControl(url.hostname.toLowerCase(), url.pathname));
  headers.set('Access-Control-Allow-Origin', 'https://kuhai.de5.net');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new G.Response(body, { status: 200, headers });
});

// 非 GET 一律拒绝，避免被当作任意请求的转发口
routes.on(['POST', 'PUT', 'PATCH', 'DELETE'], '/api/proxy', (c) =>
  fail(c, 405, 'method_not_allowed', '代理只支持 GET'));

export default routes;
