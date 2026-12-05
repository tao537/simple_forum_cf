// ================================================================
//  Spotify 歌单广场（spotify）
//  --------------------------------------------------------------
//  用户贴一条 Spotify 链接 → Worker 归一成 type/id + 抓官方 oEmbed 的
//  标题与封面 → 存 D1；全站用户都能在音乐页「歌单广场」看到并内嵌点开。
//
//  为什么不做 OAuth / Web Playback SDK：那套要 Premium 账号 + 后台登记
//  redirect URI + 客户端密钥，本站在浏览器端跑，密钥无处可放。
//  官方 embed 只需要一个公开链接，够用且零密钥。
//
//  权限：浏览公开；新增需登录；删除仅作者本人或管理员。
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';
import { getAuth, isAdmin } from '../lib/auth';

const routes = new Hono<Env>();

const TYPES = ['playlist', 'track', 'album', 'artist', 'episode', 'show'];
const LABEL: Record<string, string> = {
  playlist: '歌单',
  track: '单曲',
  album: '专辑',
  artist: '艺人',
  episode: '播客单集',
  show: '播客',
};
const TITLE_MAX = 80;
const NOTE_MAX = 140;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

function clampText(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

/** 把各种形态的 Spotify 输入归一成 { type, id }（与前端 spotify.js 规则一致） */
function parseSpotify(input: string): { type: string; id: string } | null {
  const s = String(input || '').trim();
  if (!s) return null;
  const uri = s.match(/^spotify:([a-z]+):([A-Za-z0-9]+)$/);
  if (uri && TYPES.includes(uri[1])) return { type: uri[1], id: uri[2] };
  const url = s.match(/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?([a-z]+)\/([A-Za-z0-9]+)/);
  if (url && TYPES.includes(url[1])) return { type: url[1], id: url[2] };
  return null;
}

/** 只按已知 type 拼规范链接，绝不回显用户原始字符串（防 javascript: 之类注入） */
function canonicalUrl(type: string, id: string): string {
  return `https://open.spotify.com/${type}/${id}`;
}

/** 取官方 oEmbed 的标题/封面；失败就返回空，让用户自己填标题 */
async function oembed(type: string, id: string): Promise<{ title: string; cover: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const target = encodeURIComponent(canonicalUrl(type, id));
    const resp = await fetch(`https://open.spotify.com/oembed?url=${target}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!resp.ok) return { title: '', cover: '' };
    const data = (await resp.json()) as any;
    return {
      title: clampText(data?.title, TITLE_MAX),
      cover: /^https:\/\/i\.scdn\.co\//.test(String(data?.thumbnail_url || ''))
        ? String(data.thumbnail_url)
        : '',
    };
  } catch {
    return { title: '', cover: '' };
  } finally {
    clearTimeout(timer);
  }
}

// D1 免费版允许建表；线上若没跑迁移，这里按需补建（每个 isolate 只尝试一次）
let ensured = false;
async function ensureTable(db: D1Database): Promise<void> {
  if (ensured) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS spotify_items (
         id         INTEGER PRIMARY KEY AUTOINCREMENT,
         stype      TEXT    NOT NULL,
         sid        TEXT    NOT NULL,
         title      TEXT    NOT NULL DEFAULT '',
         cover      TEXT    NOT NULL DEFAULT '',
         note       TEXT    NOT NULL DEFAULT '',
         author_id  INTEGER NOT NULL,
         created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
         UNIQUE (stype, sid)
       )`
    )
    .run();
  ensured = true;
}

// ==================== 列表（公开） ====================
routes.get('/api/spotify', async (c) => {
  const db = c.env.DB;
  try {
    await ensureTable(db);
  } catch (e: any) {
    return c.json({ message: '歌单表不可用: ' + (e?.message || e) }, 503);
  }

  const page = Math.max(1, Number(c.req.query('page')) || 1);
  const size = Math.min(Math.max(Number(c.req.query('size')) || 24, 1), 60);
  const offset = (page - 1) * size;
  const keyword = clampText(c.req.query('keyword'), 40);
  const whereSql = keyword ? 'WHERE s.title LIKE ? OR s.note LIKE ?' : '';
  const binds: any[] = keyword ? [`%${keyword}%`, `%${keyword}%`] : [];

  const { results } = await db
    .prepare(
      `SELECT s.id, s.stype, s.sid, s.title, s.cover, s.note, s.created_at,
              s.author_id, u.username AS author_name, u.nickname AS author_nickname
         FROM spotify_items s JOIN users u ON u.id = s.author_id
         ${whereSql}
         ORDER BY s.id DESC LIMIT ? OFFSET ?`
    )
    .bind(...binds, size, offset)
    .all();

  const total = await db
    .prepare(`SELECT COUNT(*) AS n FROM spotify_items s ${whereSql}`)
    .bind(...binds)
    .first<{ n: number }>();

  const rows = (results || []).map((r: any) => ({ ...r, url: canonicalUrl(r.stype, r.sid) }));
  return c.json({ rows, page, size, total: total?.n ?? 0 });
});

// ==================== 分享（需登录） ====================
routes.post('/api/spotify', async (c) => {
  const me = await getAuth(c);
  if (!me) return c.json({ message: '请先登录再分享歌单' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const parsed = parseSpotify(clampText(body.url, 300));
  if (!parsed) {
    return c.json({ message: '没认出这是 Spotify 链接，支持 open.spotify.com/playlist|track|album|artist/… 或 spotify:type:id' }, 400);
  }

  const db = c.env.DB;
  try {
    await ensureTable(db);
  } catch (e: any) {
    return c.json({ message: '歌单表不可用: ' + (e?.message || e) }, 503);
  }

  const meta = await oembed(parsed.type, parsed.id);
  const title = clampText(body.title, TITLE_MAX) || meta.title || `${LABEL[parsed.type] || parsed.type} ${parsed.id.slice(0, 6)}…`;
  const note = clampText(body.note, NOTE_MAX);

  await db
    .prepare(
      `INSERT INTO spotify_items (stype, sid, title, cover, note, author_id)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(stype, sid) DO UPDATE SET
         title = CASE WHEN excluded.title <> '' THEN excluded.title ELSE spotify_items.title END,
         note  = CASE WHEN excluded.note  <> '' THEN excluded.note  ELSE spotify_items.note  END`
    )
    .bind(parsed.type, parsed.id, title, meta.cover, note, me.id)
    .run();

  const row = await db
    .prepare(
      `SELECT s.id, s.stype, s.sid, s.title, s.cover, s.note, s.created_at,
              s.author_id, u.username AS author_name, u.nickname AS author_nickname
         FROM spotify_items s JOIN users u ON u.id = s.author_id
        WHERE s.stype = ? AND s.sid = ?`
    )
    .bind(parsed.type, parsed.id)
    .first<any>();

  return c.json({ ...row, url: canonicalUrl(parsed.type, parsed.id) }, 201);
});

// ==================== 删除（作者或管理员） ====================
routes.delete('/api/spotify/:id', async (c) => {
  const me = await getAuth(c);
  if (!me) return c.json({ message: '请先登录' }, 401);

  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ message: '歌单不存在' }, 404);

  const db = c.env.DB;
  const row = await db
    .prepare('SELECT author_id FROM spotify_items WHERE id = ?')
    .bind(id)
    .first<{ author_id: number }>();
  if (!row) return c.json({ message: '歌单不存在' }, 404);

  if (row.author_id !== me.id && !(await isAdmin(c, me.id))) {
    return c.json({ message: '只能删自己分享的' }, 403);
  }

  await db.prepare('DELETE FROM spotify_items WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default routes;
