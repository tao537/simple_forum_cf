-- ============================================================
-- 迁移脚本：把「已有部署」的 D1 数据库升级到最新表结构
-- 新部署（从未建过表）直接执行 schema.sql 即可，无需本脚本。
--
-- 对已有库执行一次：
--   cd backend
--   npx wrangler d1 execute forum-db --remote --file migrate.sql
-- ============================================================

-- posts 增加分类列（前端发帖/筛选依赖）
ALTER TABLE posts ADD COLUMN category TEXT NOT NULL DEFAULT '';

-- notifications 增加「触发者」和「关联帖子」列（通知体系依赖）
ALTER TABLE notifications ADD COLUMN from_user_id INTEGER;
ALTER TABLE notifications ADD COLUMN post_id INTEGER;

-- 帖子点赞表（前端帖子点赞功能依赖）
CREATE TABLE IF NOT EXISTS post_likes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id    INTEGER NOT NULL,
  user_id    INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 常用查询索引
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_featured ON posts(is_featured);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- 站点设置表（管理员后台「界面显示设置」依赖）
CREATE TABLE IF NOT EXISTS site_settings (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  data       TEXT    NOT NULL DEFAULT '{}',
  updated_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
INSERT OR IGNORE INTO site_settings (id, data) VALUES (1, '{}');

-- ============================================================
-- users 表补列（安全加固后的代码依赖 email/role/is_banned/avatar）
-- 线上旧库若缺这些列，登录/注册/管理后台会 500（no such column）。
-- ⚠️ 执行前先 PRAGMA table_info(users) 确认缺哪些列，缺哪列补哪列；
--    已存在的列不要再补（SQLite ADD COLUMN 没有 IF NOT EXISTS）。
--    补完 role 后，把真正的管理员账号设为 admin：
--    UPDATE users SET role='admin' WHERE username='你的管理员用户名';
-- ============================================================
ALTER TABLE users ADD COLUMN email TEXT;
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE users ADD COLUMN is_banned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT '';

-- ==================== 博客文章表（独立于论坛帖子）====================
CREATE TABLE IF NOT EXISTS blogs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  summary    TEXT    NOT NULL DEFAULT '',
  content    TEXT    NOT NULL,
  cover      TEXT    NOT NULL DEFAULT '',
  category   TEXT    NOT NULL DEFAULT '随笔',
  author_id  INTEGER NOT NULL,
  views      INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_blogs_category ON blogs(category);
CREATE INDEX IF NOT EXISTS idx_blogs_updated ON blogs(updated_at);

-- ==================== AI 每日额度（音乐页「情绪点歌 DJ」）====================
CREATE TABLE IF NOT EXISTS ai_usage (
  day  TEXT PRIMARY KEY,
  used INTEGER NOT NULL DEFAULT 0
);

-- ==================== Spotify 歌单广场（音乐页「歌单广场」）====================
-- 用户分享的 Spotify 链接，全站可见；(stype, sid) 唯一，重复分享只更新标题/推荐语
CREATE TABLE IF NOT EXISTS spotify_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  stype      TEXT    NOT NULL,
  sid        TEXT    NOT NULL,
  title      TEXT    NOT NULL DEFAULT '',
  cover      TEXT    NOT NULL DEFAULT '',
  note       TEXT    NOT NULL DEFAULT '',
  author_id  INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (stype, sid),
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_spotify_created ON spotify_items(created_at);