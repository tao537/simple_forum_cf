#!/usr/bin/env node
/**
 * smoke-template-api.mjs — 模板投稿与发布最小闭环冒烟断言
 * --------------------------------------------------------------
 * 默认跑本地 wrangler dev（需先起 `cd backend && npx wrangler dev --local --port 8787`），
 * 本地 D1 已执行 schema.sql + migrate-template-submissions.sql 时会自建两个测试账号。
 * 也可指向线上只读断言：BASE=https://api.kuhai.de5.net SKIP_SETUP=1 node scripts/smoke-template-api.mjs
 *
 * 断言覆盖：401/403、pending、审核通过/拒绝后的可见性、改稿回 pending、删除、危险内容拒绝、
 * 每日上限、分类白名单、旧模板中心接口不回归。
 */
import { spawnSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const SKIP_SETUP = process.env.SKIP_SETUP === '1';
const PREFIX = 'smoke' + Date.now().toString(36);
const authorName = PREFIX + '_a';
const adminName = PREFIX + '_m';
const otherName = PREFIX + '_o';
const password = 'SmokeTest#2026';

let pass = 0, fail = 0;
function ok(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); }
}
async function req(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(BASE + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data };
}
function localSql(sql) {
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'forum-db', '--local', '--command', sql],
    { cwd: new URL('../backend/', import.meta.url).pathname, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('本地 D1 执行失败：' + (r.stderr || '').slice(0, 300));
}

async function main() {
  console.log('BASE = ' + BASE);
  let authorToken = '', adminToken = '', otherToken = '';
  if (!SKIP_SETUP) {
    const a = await req('POST', '/api/auth/register',
      { body: { username: authorName, password, nickname: '冒烟作者' } });
    ok('注册作者账号 201', a.status === 201, JSON.stringify(a.data).slice(0, 160));
    authorToken = a.data?.token || '';

    const m = await req('POST', '/api/auth/register',
      { body: { username: adminName, password, nickname: '冒烟管理员' } });
    ok('注册管理员账号 201', m.status === 201, JSON.stringify(m.data).slice(0, 160));
    adminToken = m.data?.token || '';
    const o = await req('POST', '/api/auth/register',
      { body: { username: otherName, password, nickname: '冒烟路人' } });
    ok('注册第三个普通账号 201', o.status === 201);
    otherToken = o.data?.token || '';
    localSql(`UPDATE users SET role='admin' WHERE username='${adminName}'`);
    console.log('  · 本地 D1 已把 ' + adminName + ' 提升为 admin');
  } else {
    adminToken = process.env.ADMIN_TOKEN || '';
    authorToken = process.env.AUTHOR_TOKEN || '';
  }

  const good = {
    title: '冒烟测试模板：一周学习计划',
    category: '学习计划',
    summary: '用于验证投稿与审核闭环的示例模板',
    content: '# 一周学习计划\n\n- 周一：整理资料\n- 周三：复盘进度\n\n这是一段用于冒烟断言的正文，长度足够通过校验。',
  };

  console.log('\n[鉴权]');
  ok('未登录提交 → 401', (await req('POST', '/api/templates', { body: good })).status === 401);
  ok('未登录访问审核列表 → 403', (await req('GET', '/api/admin/templates?status=pending')).status === 403);
  if (authorToken) {
    ok('普通用户访问审核列表 → 403',
      (await req('GET', '/api/admin/templates?status=pending', { token: authorToken })).status === 403);
    ok('普通用户 PATCH 审核 → 403',
      (await req('PATCH', '/api/admin/templates/1', { token: authorToken, body: { action: 'approve' } })).status === 403);
  }

  if (!authorToken) { console.log('\n（未提供作者 token，跳过写入类断言）'); return; }

  console.log('\n[投稿与校验]');
  const created = await req('POST', '/api/templates', { token: authorToken, body: good });
  ok('提交成功 201 且 status=pending', created.status === 201 && created.data?.status === 'pending',
    JSON.stringify(created.data).slice(0, 160));
  const id = created.data?.id;
  if (!id) { console.log('  ! 未拿到 id，后续断言中止'); return; }

  ok('分类白名单外 → 400',
    (await req('POST', '/api/templates', { token: authorToken, body: { ...good, category: '乱填' } })).status === 400);
  ok('正文含 <script> → 400',
    (await req('POST', '/api/templates', { token: authorToken, body: { ...good, content: '<script>alert(1)</script>' + good.content } })).status === 400);
  ok('正文含 javascript: → 400',
    (await req('POST', '/api/templates', { token: authorToken, body: { ...good, content: '[x](javascript:alert(1))' + good.content } })).status === 400);
  ok('正文含 onload= → 400',
    (await req('POST', '/api/templates', { token: authorToken, body: { ...good, content: '<img onload=alert(1)>' + good.content } })).status === 400);

  const mine = await req('GET', '/api/templates/my', { token: authorToken });
  ok('我的提交含该条且 pending', mine.status === 200 &&
    (mine.data?.rows || []).some((r) => r.id === id && r.status === 'pending'));
  ok('公开列表不含 pending', !((await req('GET', '/api/templates')).data?.rows || []).some((r) => r.id === id));
  ok('未登录看不到 pending 详情 → 404', (await req('GET', `/api/templates/${id}`)).status === 404);
  ok('作者可见 pending 详情', (await req('GET', `/api/templates/${id}`, { token: authorToken })).status === 200);

  console.log('\n[改稿]');
  const edited = await req('PUT', `/api/templates/${id}`, {
    token: authorToken, body: { ...good, title: '冒烟测试模板（已改稿）' },
  });
  ok('作者改稿 200 且回 pending', edited.status === 200 && edited.data?.status === 'pending');
  ok('改稿后标题生效', (await req('GET', `/api/templates/${id}`, { token: authorToken })).data?.title === '冒烟测试模板（已改稿）');
  ok('他人改稿 403', (await req('PUT', `/api/templates/${id}`, { token: adminToken, body: good })).status === 403);

  if (adminToken) {
    console.log('\n[审核闭环]');
    const ap = await req('PATCH', `/api/admin/templates/${id}`, { token: adminToken, body: { action: 'approve', note: '可用' } });
    ok('管理员通过 → approved', ap.status === 200 && ap.data?.status === 'approved');
    ok('通过后公开列表可见', ((await req('GET', '/api/templates')).data?.rows || []).some((r) => r.id === id));
    ok('通过后未登录详情可读', (await req('GET', `/api/templates/${id}`)).status === 200);
    ok('审核后内容未被改动', (await req('GET', `/api/templates/${id}`)).data?.title === '冒烟测试模板（已改稿）');
    ok('已通过模板不能再改 → 409', (await req('PUT', `/api/templates/${id}`, { token: authorToken, body: good })).status === 409);

    const rj = await req('PATCH', `/api/admin/templates/${id}`, { token: adminToken, body: { action: 'reject', note: '下架整理' } });
    ok('管理员拒绝/下架 → rejected', rj.status === 200 && rj.data?.status === 'rejected');
    ok('拒绝后公开列表不含', !((await req('GET', '/api/templates')).data?.rows || []).some((r) => r.id === id));
    ok('拒绝后未登录详情 404', (await req('GET', `/api/templates/${id}`)).status === 404);
    ok('拒绝后作者仍可见', (await req('GET', `/api/templates/${id}`, { token: authorToken })).status === 200);
    ok('审核列表 status=pending 可筛', (await req('GET', '/api/admin/templates?status=pending', { token: adminToken })).status === 200);
  }

  console.log('\n[删除与回归]');
  ok('其它普通用户删除 403', (await req('DELETE', `/api/templates/${id}`, { token: otherToken })).status === 403);
  ok('作者删除 pending 200', (await req('DELETE', `/api/templates/${id}`, { token: authorToken })).status === 200);
  ok('删除后详情 404', (await req('GET', `/api/templates/${id}`, { token: authorToken })).status === 404);
  const center = await req('GET', '/api/templates?scope=post');
  ok('旧模板中心 scope 接口不回归', center.status === 200 && Array.isArray(center.data?.templates));
  const centerAdmin = await req('GET', '/api/admin/templates', { token: adminToken });
  ok('旧模板中心 admin 接口不回归', centerAdmin.status === 200 && Array.isArray(centerAdmin.data?.templates));
  for (const p of ['/api/blogs', '/api/posts', '/api/settings', '/']) {
    ok('旧接口 ' + p + ' 200', (await req('GET', p)).status === 200);
  }

  console.log('\n[每日 5 条上限]');
  const bulk = [];
  for (let i = 0; i < 5; i++) {
    const r = await req('POST', '/api/templates', {
      token: authorToken, body: { ...good, title: '上限测试模板 ' + (i + 1) },
    });
    if (r.data?.id) bulk.push(r.data.id);
  }
  ok('连续 5 条均可提交', bulk.length === 5, '实际 ' + bulk.length);
  ok('第 6 条 → 429', (await req('POST', '/api/templates', { token: authorToken, body: good })).status === 429);
  for (const bid of bulk) await req('DELETE', `/api/templates/${bid}`, { token: authorToken });

  console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
  process.exitCode = fail ? 1 : 0;
}

main().catch((e) => { console.error('冒烟异常：', e); process.exitCode = 1; });
