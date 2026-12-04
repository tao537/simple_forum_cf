// ================================================================
//  博客域：文章列表 / 详情 / 发文 / 编辑 / 删除
//  --------------------------------------------------------------
//  与论坛帖子（posts）独立：博客面向「成篇文章」，有摘要、封面、分类；
//  正文存纯文本（前端渲染时统一 escapeHtml），不做服务端 HTML 放行。
//  权限口径与 posts 一致：作者本人或管理员可改可删；浏览无需登录。
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';
import { getAuth, isAdmin } from '../lib/auth';

const routes = new Hono<Env>();

/** 封面图白名单：只允许站内 KV 图片（与 posts 的 IMG_RE 口径一致，防存储型 XSS） */
const COVER_RE = /^(\/img\/|https:\/\/api\.kuhai\.de5\.net\/img\/)[A-Za-z0-9._-]{1,120}$/;

function safeCover(input: unknown): string {
  return typeof input === 'string' && COVER_RE.test(input.trim()) ? input.trim() : '';
}

function clampText(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

// ==================== 博客列表 ====================
routes.get('/api/blogs', async (c) => {
  const db = c.env.DB;
  const page = Math.max(1, Number(c.req.query('page')) || 1);
  const size = Math.min(Number(c.req.query('size')) || 12, 100);
  const offset = (page - 1) * size;
  const keyword = clampText(c.req.query('keyword'), 60);
  const category = clampText(c.req.query('category'), 20);
  const sort = c.req.query('sort') || 'new';

  const where: string[] = [];
  const binds: any[] = [];
  if (category) { where.push('b.category = ?'); binds.push(category); }
  if (keyword) {
    where.push('(b.title LIKE ? OR b.content LIKE ? OR b.summary LIKE ?)');
    const kw = `%${keyword}%`;
    binds.push(kw, kw, kw);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';

  // 博客暂无点赞表，热度按浏览量排；new 按最新更新时间
  const order = sort === 'hot' ? 'b.views DESC, b.id DESC' : 'b.id DESC';

  const { results } = await db
    .prepare(
      `SELECT b.id, b.title, b.summary, b.cover, b.category, b.views,
              b.created_at, b.updated_at,
              u.id AS author_id, u.username AS author_name, u.nickname AS author_nickname
         FROM blogs b JOIN users u ON u.id = b.author_id
         ${whereSql}
         ORDER BY ${order} LIMIT ? OFFSET ?`
    )
    .bind(...binds, size, offset)
    .all();

  const total = await db
    .prepare(`SELECT COUNT(*) AS n FROM blogs b ${whereSql}`)
    .bind(...binds)
    .first<{ n: number }>();

  return c.json({ rows: results, page, size, total: total?.n ?? 0 });
});

// ==================== 博客详情 ====================
routes.get('/api/blogs/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ message: '文章不存在' }, 404);
  const db = c.env.DB;

  const post = await db
    .prepare(
      `SELECT b.*, u.id AS author_id, u.username AS author_name, u.nickname AS author_nickname
         FROM blogs b JOIN users u ON u.id = b.author_id
        WHERE b.id = ?`
    )
    .bind(id)
    .first<any>();

  if (!post) return c.json({ message: '文章不存在' }, 404);

  // 浏览量 +1（详情页打开即计数，失败不阻断返回）
  await db.prepare('UPDATE blogs SET views = views + 1 WHERE id = ?').bind(id).run();
  post.views = (post.views ?? 0) + 1;

  return c.json(post);
});

// ==================== 发文 ====================
routes.post('/api/blogs', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const title = clampText(body.title, 120);
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const summary = clampText(body.summary, 200);
  const cover = safeCover(body.cover);
  const category = clampText(body.category, 20) || '随笔';

  if (!title || !content) return c.json({ message: '标题和正文不能为空' }, 400);

  // 摘要没填就从正文截一段兜底
  const autoSummary = summary || content.replace(/\s+/g, ' ').slice(0, 120);

  const result = await c.env.DB
    .prepare(
      `INSERT INTO blogs (title, summary, content, cover, category, author_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(title, autoSummary, content, cover, category, payload.id)
    .run();

  return c.json({ id: result.meta.last_row_id, title }, 201);
});

// ==================== 编辑 ====================
routes.put('/api/blogs/:id', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);

  const id = Number(c.req.param('id'));
  const db = c.env.DB;
  const post = await db
    .prepare('SELECT author_id FROM blogs WHERE id = ?')
    .bind(id)
    .first<{ author_id: number }>();
  if (!post) return c.json({ message: '文章不存在' }, 404);

  if (post.author_id !== payload.id && !(await isAdmin(c, payload.id))) {
    return c.json({ message: '无权修改' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const title = clampText(body.title, 120);
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const summary = clampText(body.summary, 200);
  const cover = safeCover(body.cover);
  const category = clampText(body.category, 20) || '随笔';
  if (!title || !content) return c.json({ message: '标题和正文不能为空' }, 400);

  const autoSummary = summary || content.replace(/\s+/g, ' ').slice(0, 120);

  await db
    .prepare(
      `UPDATE blogs
          SET title = ?, summary = ?, content = ?, cover = ?, category = ?,
              updated_at = datetime('now','localtime')
        WHERE id = ?`
    )
    .bind(title, autoSummary, content, cover, category, id)
    .run();

  const updated = await db
    .prepare(
      `SELECT b.*, u.id AS author_id, u.username AS author_name, u.nickname AS author_nickname
         FROM blogs b JOIN users u ON u.id = b.author_id
        WHERE b.id = ?`
    )
    .bind(id)
    .first<any>();

  return c.json(updated);
});

// ==================== 删除 ====================
routes.delete('/api/blogs/:id', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);

  const id = Number(c.req.param('id'));
  const db = c.env.DB;
  const post = await db
    .prepare('SELECT author_id FROM blogs WHERE id = ?')
    .bind(id)
    .first<{ author_id: number }>();
  if (!post) return c.json({ message: '文章不存在' }, 404);

  if (post.author_id !== payload.id && !(await isAdmin(c, payload.id))) {
    return c.json({ message: '无权删除' }, 403);
  }

  await db.prepare('DELETE FROM blogs WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default routes;
