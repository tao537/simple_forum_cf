// ================================================================
//  模板投稿与发布最小闭环（UGC）
//  --------------------------------------------------------------
//  · 存储：D1 表 template_submissions（见 backend/migrate-template-submissions.sql）
//  · 状态：pending → approved / rejected；作者改稿后回到 pending
//  · 公开只读 approved；审核动作只改状态，不改作者内容
//  · 正文存纯文本：入库前拒绝任何 HTML/脚本痕迹，前端渲染一律 escapeHtml + 白名单 Markdown
//  · 与「模板中心」（site_settings.templates，站长维护的写作模板）是两套数据：
//    旧 /api/templates?scope= 与 /api/admin/templates（无 status）仍由 templates.ts 处理，
//    本模块通过 templates.ts 里的 next() 分发接管 UGC 路径，旧业务逻辑零改动。
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';
import { getAuth, isAdmin } from '../lib/auth';
import { addNotification } from '../lib/notify';

const routes = new Hono<Env>();

/** 分类白名单：只接受这几个，避免自由输入变成垃圾数据 */
const CATEGORIES = ['学习计划', '错题整理', '活动方案', '读书笔记', '工作清单', '其他'] as const;
const MAX = { title: 80, category: 20, summary: 200, content: 8000, note: 200 };
const DAILY_LIMIT = 5;

/** 危险内容特征：正文只收纯文本/Markdown，不允许任何自定义 HTML/CSS/JS */
const DANGER = [
  /<\s*script/i, /<\s*\/\s*script/i, /javascript\s*:/i, /vbscript\s*:/i,
  /data\s*:\s*text\/html/i, /<\s*iframe/i, /<\s*style/i, /<\s*link/i,
  /<\s*meta/i, /<\s*object/i, /<\s*embed/i, /<\s*svg/i, /<\s*img/i,
  /\bon[a-z]+\s*=/i, /expression\s*\(/i, /<\s*!--/i,
];

function txt(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

function looksDangerous(s: string): boolean {
  return DANGER.some((r) => r.test(s));
}

function clampPage(v: unknown): number { return Math.max(1, Number(v) || 1); }
function clampSize(v: unknown): number { return Math.min(Math.max(1, Number(v) || 12), 50); }

/** 列表返回的字段（不含 review_note / reviewed_by 等管理信息） */
const PUBLIC_COLS = `s.id, s.user_id, s.title, s.category, s.summary, s.status,
       s.created_at, s.updated_at,
       u.username AS author_name, u.nickname AS author_nickname`;

function withAuthor(db: any, extra: string, binds: any[]): Promise<any[]> {
  return db.prepare(
    `SELECT ${PUBLIC_COLS} FROM template_submissions s
       LEFT JOIN users u ON u.id = s.user_id ${extra}`
  ).bind(...binds).all().then((r: any) => r.results || []);
}

async function requireAdmin(c: any): Promise<boolean> {
  const payload = await getAuth(c);
  return !!payload && (await isAdmin(c, payload.id));
}

// ==================== 公开：approved 列表 ====================
routes.get('/api/templates', async (c) => {
  const db: any = c.env.DB;
  const page = clampPage(c.req.query('page'));
  const size = clampSize(c.req.query('size'));
  const category = txt(c.req.query('category'), MAX.category);

  const where: string[] = ['s.status = ?'];
  const binds: any[] = ['approved'];
  if (category) { where.push('s.category = ?'); binds.push(category); }
  const whereSql = 'WHERE ' + where.join(' AND ');

  const rows = await withAuthor(db,
    `${whereSql} ORDER BY s.id DESC LIMIT ? OFFSET ?`,
    [...binds, size, (page - 1) * size]);
  const total = await db.prepare(
    `SELECT COUNT(*) AS n FROM template_submissions s ${whereSql}`
  ).bind(...binds).first();

  return c.json({ rows, page, size, total: total?.n ?? 0 });
});

// ==================== 登录：我的提交（必须注册在 :id 之前）====================
routes.get('/api/templates/my', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  const rows = await withAuthor(c.env.DB,
    'WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 100', [payload.id]);
  return c.json({ rows });
});

// ==================== 公开：详情（approved 公开；其余仅作者/管理员）====================
routes.get('/api/templates/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ message: '模板不存在' }, 404);
  const db: any = c.env.DB;
  const row = await db.prepare(
    `SELECT s.*, u.username AS author_name, u.nickname AS author_nickname
       FROM template_submissions s LEFT JOIN users u ON u.id = s.user_id
      WHERE s.id = ?`
  ).bind(id).first();
  if (!row) return c.json({ message: '模板不存在' }, 404);

  if (row.status !== 'approved') {
    const payload = await getAuth(c);
    const allowed = payload && (payload.id === row.user_id || (await isAdmin(c, payload.id)));
    if (!allowed) return c.json({ message: '模板不存在或暂不可见' }, 404);
  }
  return c.json(row);
});

// ==================== 登录：投稿 ====================
routes.post('/api/templates', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const title = txt(body.title, MAX.title);
  const category = txt(body.category, MAX.category);
  const summary = txt(body.summary, MAX.summary);
  const content = txt(body.content, MAX.content);

  if (!title || !content) return c.json({ message: '标题和正文不能为空' }, 400);
  if (title.length < 2) return c.json({ message: '标题太短' }, 400);
  if (content.length < 20) return c.json({ message: '正文至少 20 字' }, 400);
  if (!(CATEGORIES as readonly string[]).includes(category)) {
    return c.json({ message: '分类不在允许范围内' }, 400);
  }
  if ([title, summary, content].some(looksDangerous)) {
    return c.json({ message: '内容不允许包含 HTML 标签、脚本或事件属性' }, 400);
  }

  const db: any = c.env.DB;
  const day = await db.prepare(
    `SELECT COUNT(*) AS n FROM template_submissions
      WHERE user_id = ? AND substr(created_at, 1, 10) = date('now','localtime')`
  ).bind(payload.id).first();
  if ((day?.n ?? 0) >= DAILY_LIMIT) {
    return c.json({ message: `每天最多提交 ${DAILY_LIMIT} 条，明天再来` }, 429);
  }

  const result = await db.prepare(
    `INSERT INTO template_submissions (user_id, title, category, summary, content, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`
  ).bind(payload.id, title, category, summary, content).run();

  return c.json({ id: result.meta.last_row_id, status: 'pending' }, 201);
});

// ==================== 作者：改稿（仅 pending/rejected，改后回 pending）====================
routes.put('/api/templates/:id', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  const id = Number(c.req.param('id'));
  const db: any = c.env.DB;
  const row = await db.prepare('SELECT user_id, status FROM template_submissions WHERE id = ?')
    .bind(id).first();
  if (!row) return c.json({ message: '模板不存在' }, 404);
  if (row.user_id !== payload.id) return c.json({ message: '无权修改' }, 403);
  if (row.status === 'approved') return c.json({ message: '已通过的模板需先下架才能修改' }, 409);

  const body = await c.req.json().catch(() => ({}));
  const title = txt(body.title, MAX.title);
  const category = txt(body.category, MAX.category);
  const summary = txt(body.summary, MAX.summary);
  const content = txt(body.content, MAX.content);
  if (!title || !content) return c.json({ message: '标题和正文不能为空' }, 400);
  if (content.length < 20) return c.json({ message: '正文至少 20 字' }, 400);
  if (!(CATEGORIES as readonly string[]).includes(category)) {
    return c.json({ message: '分类不在允许范围内' }, 400);
  }
  if ([title, summary, content].some(looksDangerous)) {
    return c.json({ message: '内容不允许包含 HTML 标签、脚本或事件属性' }, 400);
  }

  await db.prepare(
    `UPDATE template_submissions
        SET title = ?, category = ?, summary = ?, content = ?, status = 'pending',
            updated_at = datetime('now','localtime')
      WHERE id = ?`
  ).bind(title, category, summary, content, id).run();
  return c.json({ ok: true, status: 'pending' });
});

// ==================== 作者/管理员：删除 ====================
routes.delete('/api/templates/:id', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  const id = Number(c.req.param('id'));
  const db: any = c.env.DB;
  const row = await db.prepare('SELECT user_id FROM template_submissions WHERE id = ?')
    .bind(id).first();
  if (!row) return c.json({ message: '模板不存在' }, 404);
  if (row.user_id !== payload.id && !(await isAdmin(c, payload.id))) {
    return c.json({ message: '无权删除' }, 403);
  }
  await db.prepare('DELETE FROM template_submissions WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ==================== 管理员：审核列表 ====================
routes.get('/api/admin/templates', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ message: '需要管理员权限' }, 403);
  const status = txt(c.req.query('status'), 20);
  const where: string[] = [];
  const binds: any[] = [];
  if (status === 'pending' || status === 'approved' || status === 'rejected') {
    where.push('s.status = ?'); binds.push(status);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const rows = await withAuthor(c.env.DB,
    `${whereSql} ORDER BY s.id DESC LIMIT 200`, binds);
  return c.json({ rows, total: rows.length });
});

// ==================== 管理员：通过/拒绝（只改状态）====================
routes.patch('/api/admin/templates/:id', async (c) => {
  const payload = await getAuth(c);
  if (!payload) return c.json({ message: '请先登录' }, 401);
  if (!(await isAdmin(c, payload.id))) return c.json({ message: '需要管理员权限' }, 403);

  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const action = String(body.action || '').trim();
  const note = txt(body.note, MAX.note);
  if (action !== 'approve' && action !== 'reject') {
    return c.json({ message: 'action 只能是 approve 或 reject' }, 400);
  }
  if (looksDangerous(note)) return c.json({ message: '备注含不允许的内容' }, 400);

  const db: any = c.env.DB;
  const row = await db.prepare('SELECT user_id, status, title FROM template_submissions WHERE id = ?')
    .bind(id).first();
  if (!row) return c.json({ message: '模板不存在' }, 404);
  const status = action === 'approve' ? 'approved' : 'rejected';

  // 只改状态与审核元信息，不碰 title/category/summary/content
  await db.prepare(
    `UPDATE template_submissions
        SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = datetime('now','localtime'),
            updated_at = datetime('now','localtime')
      WHERE id = ?`
  ).bind(status, note, payload.id, id).run();

  // 可选：给作者一条站内通知（失败不阻断审核结果）
  try {
    await addNotification(db, {
      to: row.user_id, from: payload.id, type: 'template_review',
      postId: null as any,
      content: action === 'approve'
        ? `你提交的模板「${row.title}」已通过审核`
        : `你提交的模板「${row.title}」未通过审核${note ? '：' + note : ''}`,
    });
  } catch { /* 通知失败不影响状态 */ }

  return c.json({ ok: true, status });
});

export default routes;
