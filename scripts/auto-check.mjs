#!/usr/bin/env node
/**
 * auto-check.mjs — traffic-phase1b 只读巡检脚本
 * ------------------------------------------------
 * 用途：检查一组关键线上 URL 的 HTTP 状态，输出日志到 logs/auto/YYYY-MM-DD.md
 * 并生成待人工确认清单。严格只读：
 *   - 不修改任何已有文件（只新建当天的日志）
 *   - 不 git push / 不 wrangler deploy / 不碰密钥 / D1 / KV
 *   - 不调用任何写接口
 *
 * 用法：
 *   node scripts/auto-check.mjs            # 正常巡检：检查 + 写日志
 *   node scripts/auto-check.mjs --dry-run  # 只检查并打印，不写文件
 */
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dir, '..');
const DRY = process.argv.includes('--dry-run');

// 关键 URL 清单（只读 GET）
const URLS = [
  ['/', '首页'],
  ['/forum', '论坛'],
  ['/games', '游戏列表'],
  ['/games/daily', '每日一题'],
  ['/games/memory', '记忆翻牌'],
  ['/games/reaction', '反应测试'],
  ['/games/typing-test', '打字测试'],
  ['/tools', '工具箱'],
  ['/tools/json', 'JSON 工具'],
  ['/tools/text', '文本清洗'],
  ['/tools/hash', '文本哈希'],
  ['/cheatsheets/linux', 'Linux 速查'],
  ['/sitemap.xml', '站点地图'],
  ['/robots.txt', 'robots'],
];

const BASE = 'https://kuhai.de5.net';
const TIMEOUT_MS = 12000;

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function now() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

async function check(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(BASE + url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'kuhai-auto-check/1.0 (readonly)' },
    });
    return { code: res.status, ok: res.status === 200 };
  } catch (e) {
    return { code: 'ERR', ok: false, err: String(e && e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const results = [];
  for (const [url, name] of URLS) {
    const r = await check(url);
    results.push({ url, name, ...r });
  }
  const bad = results.filter((r) => !r.ok);
  const good = results.length - bad.length;

  const lines = [];
  lines.push(`# 只读巡检 ${today()}`);
  lines.push('');
  lines.push(`- 时间：${now()}`);
  lines.push(`- 模式：${DRY ? 'dry-run（未写文件）' : '正常巡检'}`);
  lines.push(`- 结果：${good}/${results.length} 正常，${bad.length} 异常`);
  lines.push('');
  lines.push('| URL | 名称 | 状态 |');
  lines.push('|---|---|---|');
  for (const r of results) {
    lines.push(`| ${r.url} | ${r.name} | ${r.ok ? '✅ ' + r.code : '❌ ' + r.code}${r.err ? ' ' + r.err : ''} |`);
  }
  lines.push('');
  lines.push('## 待人工确认清单');
  if (!bad.length) {
    lines.push('- 无异常 URL。');
  } else {
    for (const r of bad) lines.push(`- [ ] ${r.url}（${r.name}）返回 ${r.code}，需人工复核`);
  }
  lines.push('- [ ] 复查是否有陌生页面或内容被改动');
  lines.push('- [ ] 若生成了草稿分支 auto/YYYY-MM，审核后再决定是否合并（本脚本不合并）');
  const report = lines.join('\n') + '\n';

  if (DRY) {
    console.log(report);
    console.log('（--dry-run：以上为预览，未写入任何文件）');
  } else {
    const dir = resolve(ROOT, 'logs', 'auto');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const file = resolve(dir, `${today()}.md`);
    writeFileSync(file, report, 'utf-8');
    console.log(`巡检完成：${good}/${results.length} 正常，${bad.length} 异常`);
    console.log(`日志：${file}`);
    if (bad.length) {
      console.log('异常 URL：');
      bad.forEach((r) => console.log(`  - ${r.url} -> ${r.code}`));
    }
  }
  process.exit(bad.length ? 2 : 0);
}

main();
