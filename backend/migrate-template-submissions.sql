-- ============================================================
-- 迁移：模板投稿与发布最小闭环（template_submissions）
-- 只加表、只加索引，不删数据、不改任何已有表。
-- 幂等：CREATE TABLE / CREATE INDEX 均带 IF NOT EXISTS，可重复执行。
--
-- 对线上库执行一次：
--   cd backend
--   npx wrangler d1 execute forum-db --remote --file=migrate-template-submissions.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS template_submissions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  title        TEXT    NOT NULL,
  category     TEXT    NOT NULL DEFAULT '其他',
  summary      TEXT    NOT NULL DEFAULT '',
  content      TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'pending',
  review_note  TEXT    NOT NULL DEFAULT '',
  reviewed_by  INTEGER,
  reviewed_at  TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_tplsub_status   ON template_submissions(status);
CREATE INDEX IF NOT EXISTS idx_tplsub_user     ON template_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_tplsub_created  ON template_submissions(created_at);
