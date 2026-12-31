import { Hono } from 'hono';
import type { Env } from '../types';
import { readSettings, writeSettings } from '../lib/settings';
import { getAuth, isAdmin } from '../lib/auth';

// 界面显示设置的默认值
const DEFAULT_SETTINGS = {
  cardSize: 'large',        // large | medium | small
  density: 'comfortable',   // comfortable | compact
  imageMaxWidth: 1280,      // 图片最大宽度 px
  imageQuality: 0.8,        // 压缩质量 0.3-1
  thumbnailSize: 300,       // 缩略图尺寸 px
};

const DEFAULT_CATEGORIES = ['壁纸', '资源', '求助', '闲聊'];

const DEFAULT_SITE_CONTENT = {
  bannerTitle: '金榜题名 · 高考必胜',
  bannerSubtitle: '苦海无涯，学海作舟 —— 乾坤未定，你我皆是黑马',
  announcement: '',
  footerText: '',
};

/** 站点设置读入口：存储值叠加显示默认值（唯一入口，避免各路由各读一遍） */
async function getSiteSettings(db: D1Database): Promise<any> {
  const stored = await readSettings(db);
  return { ...DEFAULT_SETTINGS, ...stored };
}

// 公开字段白名单：site_settings.data 与显示设置同住一行，里面还有门禁密码哈希等敏感字段，
// 公开接口必须逐字段挑出来，绝不能整包回给前端（历史版本真的这么漏过）
const PUBLIC_SETTING_KEYS = ['cardSize', 'density', 'imageMaxWidth', 'imageQuality', 'thumbnailSize'] as const;

function pickPublicSettings(settings: any): Record<string, any> {
  const out: Record<string, any> = {};
  for (const k of PUBLIC_SETTING_KEYS) out[k] = settings[k];
  return out;
}

const routes = new Hono<Env>();

// ==================== 界面显示设置 ====================

// 公开：前端读取显示设置（无需登录）——只回显示相关字段
routes.get('/api/settings', async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ settings: pickPublicSettings(settings) });
});

// 管理员：更新设置（非法值一律回落到当前值，避免前端把坏配置写进来）
routes.put('/api/settings', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const body = await c.req.json();
  const incoming = (body?.settings ?? {}) as Record<string, any>;
  const current = await getSiteSettings(c.env.DB);
  const merged: any = { ...current, ...incoming };

  if (!['large', 'medium', 'small'].includes(merged.cardSize)) merged.cardSize = current.cardSize;
  if (!['comfortable', 'compact'].includes(merged.density)) merged.density = current.density;

  merged.imageMaxWidth = Number(merged.imageMaxWidth);
  if (![640, 768, 800, 1024, 1280, 1600, 1920].includes(merged.imageMaxWidth)) {
    merged.imageMaxWidth = current.imageMaxWidth;
  }
  merged.imageQuality = Number(merged.imageQuality);
  if (Number.isNaN(merged.imageQuality) || merged.imageQuality < 0.3 || merged.imageQuality > 1) {
    merged.imageQuality = current.imageQuality;
  }

  await writeSettings(c.env.DB, merged);
  return c.json({ ok: true, settings: pickPublicSettings(merged) });
});

// ==================== 分类管理 ====================

routes.get('/api/admin/categories', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const settings = await getSiteSettings(c.env.DB);
  return c.json({ categories: Array.isArray(settings.categories) ? settings.categories : DEFAULT_CATEGORIES });
});

routes.put('/api/admin/categories', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const { categories } = await c.req.json();
  const list = Array.isArray(categories)
    ? categories.map((x: any) => String(x || '').trim().slice(0, 20)).filter(Boolean).slice(0, 30)
    : [];
  const settings = await getSiteSettings(c.env.DB);
  settings.categories = list;
  // 只改 categories，其余字段原样写回（site_settings 只有一行，必须整行回写）
  await writeSettings(c.env.DB, settings);
  return c.json({ ok: true, categories: list });
});

// ==================== 站点文案（banner 标语 / 公告 / 页脚）====================

routes.get('/api/admin/site-content', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const settings = await getSiteSettings(c.env.DB);
  return c.json({ content: { ...DEFAULT_SITE_CONTENT, ...(settings.siteContent || {}) } });
});

routes.put('/api/admin/site-content', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const { content } = await c.req.json();
  const merged = { ...DEFAULT_SITE_CONTENT, ...(content || {}) };
  merged.bannerTitle = String(merged.bannerTitle || '').slice(0, 60);
  merged.bannerSubtitle = String(merged.bannerSubtitle || '').slice(0, 120);
  merged.announcement = String(merged.announcement || '').slice(0, 500);
  merged.footerText = String(merged.footerText || '').slice(0, 300);

  const settings = await getSiteSettings(c.env.DB);
  settings.siteContent = merged;
  await writeSettings(c.env.DB, settings);
  return c.json({ ok: true, content: merged });
});

// 公开读取站点文案 + 分类（前端渲染 banner / 公告 / 页脚 / 分类）
routes.get('/api/site-content', async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({
    content: { ...DEFAULT_SITE_CONTENT, ...(settings.siteContent || {}) },
    categories: Array.isArray(settings.categories) ? settings.categories : DEFAULT_CATEGORIES,
  });
});

// ==================== 游戏站面板排布 ====================
// 面板可显隐、可换顺序、可改标题；快捷入口可增删。
// 存 site_settings.data.gameLayout，公开接口只回这份非敏感配置。

const DEFAULT_GAME_QUICK_LINKS = [
  { icon: '⌬', name: '苦海论坛', href: '/forum.html' },
  { icon: '📚', name: '苦海书院', href: '/novel.html' },
  { icon: '⚡', name: '黑客工具箱', href: '/tools.html' },
  { icon: '🎵', name: '音乐电台', href: '/music.html' },
  { icon: '🎬', name: '苦海影视', href: '/video.html' },
];

const DEFAULT_GAME_LAYOUT = {
  order: ['hero', 'quickLinks', 'featuredWall', 'toolbar', 'grid'],
  hero: { visible: true, title: '次元游戏库', subtitle: '发现 · 分享 · 交流 —— 你的二次元游戏集散地' },
  quickLinks: { visible: true, links: DEFAULT_GAME_QUICK_LINKS },
  featuredWall: { visible: true, title: '⭐ 精选推荐' },
  toolbar: { visible: true },
  grid: { visible: true },
};

/** 面板名有限集合，顺序数组里出现未知值会被丢弃 */
const PANEL_KEYS = DEFAULT_GAME_LAYOUT.order;

function safeHref(v: unknown): string {
  const s = String(v || '').trim().slice(0, 200);
  // 只放行站内路径与 http(s)，挡住 javascript: 之类
  return /^(\/[A-Za-z0-9._~\-/?=&%#]*|https?:\/\/[^\s"'<>]+)$/.test(s) ? s : '';
}

export function normalizeGameLayout(input: any) {
  const src = input && typeof input === 'object' ? input : {};
  const base: any = JSON.parse(JSON.stringify(DEFAULT_GAME_LAYOUT));

  const order = Array.isArray(src.order)
    ? src.order.filter((k: any) => PANEL_KEYS.includes(String(k)))
    : [];
  // 漏掉的面板按默认顺序补在后面，保证面板不会凭空消失
  for (const k of PANEL_KEYS) if (!order.includes(k)) order.push(k);

  const hero = src.hero && typeof src.hero === 'object' ? src.hero : {};
  const ql = src.quickLinks && typeof src.quickLinks === 'object' ? src.quickLinks : {};
  const fw = src.featuredWall && typeof src.featuredWall === 'object' ? src.featuredWall : {};
  const tb = src.toolbar && typeof src.toolbar === 'object' ? src.toolbar : {};
  const gd = src.grid && typeof src.grid === 'object' ? src.grid : {};

  const links = Array.isArray(ql.links)
    ? ql.links
        .map((x: any) => ({
          icon: String(x?.icon || '🔗').trim().slice(0, 4),
          name: String(x?.name || '').trim().slice(0, 12),
          href: safeHref(x?.href),
        }))
        .filter((x: any) => x.name && x.href)
        .slice(0, 12)
    : base.quickLinks.links;

  return {
    order,
    hero: {
      visible: hero.visible !== false,
      title: String(hero.title ?? base.hero.title).trim().slice(0, 30) || base.hero.title,
      subtitle: String(hero.subtitle ?? base.hero.subtitle).trim().slice(0, 60),
    },
    quickLinks: { visible: ql.visible !== false, links },
    featuredWall: {
      visible: fw.visible !== false,
      title: String(fw.title ?? base.featuredWall.title).trim().slice(0, 20) || base.featuredWall.title,
    },
    toolbar: { visible: tb.visible !== false },
    grid: { visible: gd.visible !== false },
  };
}

routes.get('/api/game/layout', async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ layout: normalizeGameLayout(settings.gameLayout) });
});

routes.get('/api/admin/game-layout', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ layout: normalizeGameLayout(settings.gameLayout) });
});

routes.put('/api/admin/game-layout', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  let body: any = {};
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '请求体必须是 JSON' }, 400);
  }

  const layout = normalizeGameLayout(body.layout ?? body);
  const settings = await getSiteSettings(c.env.DB);
  settings.gameLayout = layout;
  await writeSettings(c.env.DB, settings);
  return c.json({ ok: true, layout });
});


// ==================== 口嗨桌面运营配置（公开只读 + 管理员可改） ====================
// 存 site_settings.data.desktop，前端首页读取：引导开关、使用时长阈值、推荐形式配比、
// 口嗨加速器/外网重新出现策略。仅非敏感运营字段，公开接口只回这一份。
const DEFAULT_DESKTOP_CONFIG = {
  guideEnabled: true,        // 新用户三步引导
  usageThresholdMin: 30,     // 累计使用时长阈值（分钟）
  recommendBanner: 1,        // 推荐形式配比：横幅
  recommendModal: 1,         // 推荐形式配比：弹窗
  recommendGuide: 1,         // 推荐形式配比：引导页
  reinjectEnabled: false,    // 用户删除「口嗨加速器 / 外网」后是否重新出现
  reinjectDays: 7,           // 删除后多少天重新出现在首页
};

function normalizeDesktopConfig(raw: any): typeof DEFAULT_DESKTOP_CONFIG {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const int = (v: any, min: number, max: number, fallback: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  return {
    guideEnabled: src.guideEnabled !== false,
    usageThresholdMin: int(src.usageThresholdMin, 1, 1440, DEFAULT_DESKTOP_CONFIG.usageThresholdMin),
    recommendBanner: int(src.recommendBanner, 0, 100, DEFAULT_DESKTOP_CONFIG.recommendBanner),
    recommendModal: int(src.recommendModal, 0, 100, DEFAULT_DESKTOP_CONFIG.recommendModal),
    recommendGuide: int(src.recommendGuide, 0, 100, DEFAULT_DESKTOP_CONFIG.recommendGuide),
    reinjectEnabled: src.reinjectEnabled === true,
    reinjectDays: int(src.reinjectDays, 1, 365, DEFAULT_DESKTOP_CONFIG.reinjectDays),
  };
}

routes.get('/api/desktop-config', async (c) => {
  const stored = await readSettings(c.env.DB);
  return c.json({ config: normalizeDesktopConfig(stored.desktop) });
});

routes.get('/api/admin/desktop-config', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);
  const stored = await readSettings(c.env.DB);
  return c.json({ config: normalizeDesktopConfig(stored.desktop) });
});

routes.put('/api/admin/desktop-config', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);
  let body: any = {};
  try { body = await c.req.json(); } catch { return c.json({ message: '请求体必须是 JSON' }, 400); }
  const config = normalizeDesktopConfig(body.config ?? body);
  const cur = await readSettings(c.env.DB);
  cur.desktop = config;
  await writeSettings(c.env.DB, cur);
  return c.json({ ok: true, config });
});

export { DEFAULT_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_SITE_CONTENT, DEFAULT_GAME_LAYOUT, getSiteSettings };
export default routes;
