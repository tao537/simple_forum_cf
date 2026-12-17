/* ============================================================
   desktop.js — 手机桌面式导航实验页专用脚本，仅 /desktop 引用。
   原生 ES module，无任何 import、fetch、外部依赖、外部字体或 CDN。
   数据来源：页面内静态目录 #dkDir（无 JS 时链接本身已可用）。
   新增于 2026-12-17。
   ============================================================ */

const $ = (id) => document.getElementById(id);
const THEME_KEY = 'dk_theme_v1';
const THEMES = [
  { key: 'warm', label: '暖白' },
  { key: 'deep', label: '深空' },
  { key: 'minimal', label: '极简' },
];
const QUOTES = [
  '苦海无涯，回头是岸。',
  '不必着急，好工具都藏在后面。',
  '把今天的难，写成明天的模板。',
  '万事尽头，终将如意；若不如意，说明还没到尽头。',
  '你不是在摸鱼，你是在给灵魂充电。',
  '慢一点没关系，页面是静态的，不会跑。',
  '今天宜：整理一个速查表，顺手点开一局 2048。',
];

/* ---------- 数据：从静态目录读取 ---------- */
const groups = [...document.querySelectorAll('.dk-dir-group')].map((g) => ({
  key: g.dataset.folder,
  title: g.dataset.title || g.querySelector('h3')?.textContent || '文件夹',
  items: [...g.querySelectorAll('li a')].map((a) => ({
    name: a.dataset.name || a.textContent.trim(),
    icon: a.dataset.icon || '🔗',
    kw: a.dataset.kw || '',
    href: a.getAttribute('href'),
    ext: a.target === '_blank',
  })),
}));
const groupByKey = Object.fromEntries(groups.map((g) => [g.key, g]));

/* ---------- 主题 ---------- */
let themeIndex = 0;
function applyTheme(key, save) {
  const i = Math.max(0, THEMES.findIndex((t) => t.key === key));
  themeIndex = i;
  document.documentElement.setAttribute('data-dk-theme', THEMES[i].key);
  $('dkTheme').textContent = THEMES[i].label + ' ▾';
  $('dkTheme').setAttribute('aria-label', '切换桌面主题，当前：' + THEMES[i].label);
  if (save) {
    try { localStorage.setItem(THEME_KEY, THEMES[i].key); } catch (e) { /* 隐私模式忽略 */ }
  }
}
(function initTheme() {
  let saved = '';
  try { saved = localStorage.getItem(THEME_KEY) || ''; } catch (e) { /* 忽略 */ }
  applyTheme(saved || 'warm', false);
  $('dkTheme').addEventListener('click', () => {
    applyTheme(THEMES[(themeIndex + 1) % THEMES.length].key, true);
    tap($('dkTheme'));
  });
})();

/* ---------- 状态栏时钟 ---------- */
(function initClock() {
  const el = $('dkClock');
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  const tick = () => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    el.textContent = `${hh}:${mm} · ${d.getMonth() + 1}/${d.getDate()} 周${WEEK[d.getDay()]}`;
    el.title = d.toLocaleDateString('zh-CN');
  };
  tick();
  setInterval(tick, 30000);
})();

/* ---------- 每日一句 ---------- */
(function initQuote() {
  const q = $('dkQuote');
  if (q) q.textContent = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];
})();

/* ---------- 点击反馈 ---------- */
function tap(el) {
  if (!el) return;
  el.classList.add('dk-tap');
  setTimeout(() => el.classList.remove('dk-tap'), 170);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('.dk-icon, .dk-item, .dk-dock a');
  if (t) tap(t);
});

/* ---------- 文件夹子屏 ---------- */
const view = $('dkFolderView');
let openKey = '';

function buildFolder(key) {
  const g = groupByKey[key];
  const grid = $('dkFolderGrid');
  grid.textContent = '';
  if (!g) return;
  $('dkFolderTitle').textContent = `${g.title}`;
  $('dkFolderCount').textContent = `${g.items.length} 项`;
  g.items.forEach((it) => {
    const a = document.createElement('a');
    a.className = 'dk-item';
    a.href = it.href;
    a.dataset.name = it.name;
    a.dataset.kw = it.kw;
    if (it.ext) { a.target = '_blank'; a.rel = 'noopener'; }
    const ico = document.createElement('span');
    ico.className = 'dk-ico';
    ico.setAttribute('aria-hidden', 'true');
    ico.textContent = it.icon;
    const lab = document.createElement('span');
    lab.className = 'dk-label';
    lab.textContent = it.name;
    a.append(ico, lab);
    grid.appendChild(a);
  });
}

function openFolder(key) {
  if (!groupByKey[key]) return;
  openKey = key;
  buildFolder(key);
  view.hidden = false;
  $('dkScreen').setAttribute('aria-hidden', 'true');
  applyFilter($('dkKw').value);
  $('dkFolderGrid').scrollTop = 0;
  $('dkBack').focus({ preventScroll: true });
}
function closeFolder() {
  openKey = '';
  view.hidden = true;
  $('dkScreen').removeAttribute('aria-hidden');
  applyFilter($('dkKw').value);
}
$('dkGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-open]');
  if (btn) { e.preventDefault(); openFolder(btn.dataset.open); }
});
$('dkBack').addEventListener('click', closeFolder);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openKey) { closeFolder(); $('dkKw').focus(); }
});

/* ---------- 搜索过滤 ---------- */
function hay(el) {
  return ((el.dataset.name || '') + ' ' + (el.dataset.kw || '') + ' ' + (el.textContent || '')).toLowerCase();
}
function applyFilter(raw) {
  const k = String(raw || '').trim().toLowerCase();
  let hits = 0;
  const scan = (els) => {
    els.forEach((el) => {
      const ok = !k || hay(el).includes(k);
      el.classList.toggle('dk-hidden', !ok);
      el.classList.toggle('dk-hit', !!k && ok);
      if (k && ok) hits++;
    });
  };
  scan([...$('dkGrid').querySelectorAll('.dk-icon')]);
  scan([...document.querySelectorAll('.dk-dock a')]);
  if (openKey) scan([...$('dkFolderGrid').querySelectorAll('.dk-item')]);
  const hint = $('dkSearchHint');
  hint.textContent = k ? (hits ? `${hits} 个结果` : '无匹配') : '';
  $('dkFolderCount').textContent = k
    ? (groupByKey[openKey] ? `${hits} / ${groupByKey[openKey].items.length} 项` : '')
    : (groupByKey[openKey] ? `${groupByKey[openKey].items.length} 项` : '');
  return hits;
}
function firstHit() {
  if (openKey) return $('dkFolderGrid').querySelector('.dk-item:not(.dk-hidden)');
  return $('dkGrid').querySelector('.dk-icon:not(.dk-hidden)') ||
    document.querySelector('.dk-dock a:not(.dk-hidden)');
}
function openTarget(el) {
  if (!el) return;
  if (el.dataset.open) { openFolder(el.dataset.open); return; }
  const href = el.getAttribute('href');
  if (!href) return;
  if (el.target === '_blank') window.open(href, '_blank', 'noopener');
  else window.location.href = href;
}
$('dkKw').addEventListener('input', () => applyFilter($('dkKw').value));
$('dkKw').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (!$('dkKw').value.trim()) return;
    const el = firstHit();
    if (el) { tap(el); openTarget(el); }
  }
});
$('dkClear').addEventListener('click', () => {
  $('dkKw').value = '';
  applyFilter('');
  $('dkKw').focus();
});

/* ---------- 随手打开 ---------- */
$('dkRandom').addEventListener('click', () => {
  const pool = [...(groupByKey.tools?.items || []), ...(groupByKey.games?.items || [])]
    .filter((it) => !it.ext);
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  $('dkSearchHint').textContent = '即将打开：' + pick.name;
  tap($('dkRandom'));
  window.location.href = pick.href;
});
