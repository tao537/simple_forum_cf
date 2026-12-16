// ================================================================
//  模板中心
//  --------------------------------------------------------------
//  站长在后台维护「可复用的写作模板」，前台发帖 / 写博客 / 分享游戏时
//  一键套用，省得每次从空白开始。
//  · 存储：site_settings.data.templates（数组，最多 100 条）
//  · scope：post（论坛帖子）/ blog（博客）/ game（游戏分享）
//  · 公开接口只回内容字段，不含内部时间戳以外的任何管理信息
//  · 模板是纯文本，前端渲染一律走 escapeHtml，不做 HTML 放行
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';
import { getAuth, isAdmin } from '../lib/auth';
import { readSettings, patchSettings } from '../lib/settings';

const routes = new Hono<Env>();

export const TEMPLATE_SCOPES = ['post', 'blog', 'game'] as const;
export type TemplateScope = (typeof TEMPLATE_SCOPES)[number];

const MAX_TEMPLATES = 100;

export type TemplateItem = {
  id: string;
  scope: TemplateScope;
  name: string;
  title: string;
  category: string;
  content: string;
  createdAt: string;
};

function normScope(v: unknown): TemplateScope {
  const s = String(v || '').trim();
  return (TEMPLATE_SCOPES as readonly string[]).includes(s) ? (s as TemplateScope) : 'post';
}

function clamp(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

/** 生成一个短 id（不依赖 crypto，够用且稳定可读） */
function newId(): string {
  return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** 读模板列表；脏数据自动跳过，保证接口永远返回数组 */
export async function loadTemplates(db: D1Database): Promise<TemplateItem[]> {
  const settings = await readSettings(db);
  const raw = Array.isArray(settings.templates) ? settings.templates : [];
  const out: TemplateItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const name = clamp((item as any).name, 40);
    if (!name) continue;
    out.push({
      id: clamp((item as any).id, 40) || newId(),
      scope: normScope((item as any).scope),
      name,
      title: clamp((item as any).title, 120),
      category: clamp((item as any).category, 20),
      content: String((item as any).content ?? '').slice(0, 20000),
      createdAt: clamp((item as any).createdAt, 30),
    });
  }
  return out;
}

async function requireAdmin(c: any): Promise<boolean> {
  const payload = await getAuth(c);
  return !!payload && (await isAdmin(c, payload.id));
}

async function saveTemplates(
  db: D1Database,
  mutate: (list: TemplateItem[]) => TemplateItem[]
): Promise<TemplateItem[]> {
  let next: TemplateItem[] = [];
  await patchSettings(db, (current) => {
    const list = Array.isArray(current.templates)
      ? (current.templates as any[]).filter((x) => x && typeof x === 'object')
      : [];
    next = mutate(list as TemplateItem[]).slice(0, MAX_TEMPLATES);
    current.templates = next;
  });
  return next;
}

// ==================== 公开：按场景取模板 ====================
routes.get('/api/templates', async (c, next) => {
  const scope = String(c.req.query('scope') || '').trim();
  // 不带 scope 的公开列表交给「模板投稿」模块（UGC approved 列表）；
  // 带 scope 时保持本模块原有「站长写作模板」行为不变。
  if (!scope) return next();
  const list = await loadTemplates(c.env.DB);
  const rows = scope ? list.filter((t) => t.scope === normScope(scope)) : list;
  return c.json({
    templates: rows.map((t) => ({
      id: t.id,
      scope: t.scope,
      name: t.name,
      title: t.title,
      category: t.category,
      content: t.content,
    })),
  });
});

// ==================== 管理：列表 ====================
routes.get('/api/admin/templates', async (c, next) => {
  // 带 status 的审核列表交给「模板投稿」模块；无 status 保持模板中心原有行为不变。
  if (c.req.query('status') !== undefined) return next();
  if (!(await requireAdmin(c))) return c.json({ message: '需要管理员权限' }, 403);
  const list = await loadTemplates(c.env.DB);
  return c.json({ templates: list });
});

// ==================== 管理：新建 ====================
routes.post('/api/admin/templates', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ message: '需要管理员权限' }, 403);

  const body = await c.req.json().catch(() => ({}));
  const name = clamp(body.name, 40);
  if (!name) return c.json({ message: '模板名称不能为空' }, 400);

  const item: TemplateItem = {
    id: newId(),
    scope: normScope(body.scope),
    name,
    title: clamp(body.title, 120),
    category: clamp(body.category, 20),
    content: String(body.content ?? '').slice(0, 20000),
    createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
  };

  const existing = await loadTemplates(c.env.DB);
  if (existing.length >= MAX_TEMPLATES) {
    return c.json({ message: `模板最多 ${MAX_TEMPLATES} 个，请先删除一些` }, 400);
  }

  await saveTemplates(c.env.DB, (cur) => [item, ...cur]);
  return c.json({ ok: true, template: item }, 201);
});

// ==================== 管理：修改 ====================
routes.put('/api/admin/templates/:id', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ message: '需要管理员权限' }, 403);

  const id = String(c.req.param('id') || '').trim();
  const body = await c.req.json().catch(() => ({}));
  const list = await loadTemplates(c.env.DB);
  const idx = list.findIndex((t) => t.id === id);
  if (idx < 0) return c.json({ message: '模板不存在' }, 404);

  const cur = list[idx];
  const name = body.name !== undefined ? clamp(body.name, 40) : cur.name;
  const updated: TemplateItem = {
    ...cur,
    name: name || cur.name,
    scope: body.scope !== undefined ? normScope(body.scope) : cur.scope,
    title: body.title !== undefined ? clamp(body.title, 120) : cur.title,
    category: body.category !== undefined ? clamp(body.category, 20) : cur.category,
    content: body.content !== undefined ? String(body.content ?? '').slice(0, 20000) : cur.content,
  };

  await saveTemplates(c.env.DB, (rows) => rows.map((t) => (t.id === id ? updated : t)));
  return c.json({ ok: true, template: updated });
});

// ==================== 管理：删除 ====================
routes.delete('/api/admin/templates/:id', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ message: '需要管理员权限' }, 403);

  const id = String(c.req.param('id') || '').trim();
  const list = await loadTemplates(c.env.DB);
  if (!list.some((t) => t.id === id)) return c.json({ message: '模板不存在' }, 404);

  await saveTemplates(c.env.DB, (rows) => rows.filter((t) => t.id !== id));
  return c.json({ ok: true });
});

export default routes;
