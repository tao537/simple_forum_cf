/* home-app.js — 口嗨桌面首页（手机端仿 iOS 桌面）
   数据源：desktop-data.js（与 /desktop 旧版桌面共用入口数据）
   状态存本机 localStorage：hm_state_v1（桌面分页/文件夹）、dk_hidden_items_v1（移除的默认注入项）、dk_usage_v1 等由 home-extra.js 管理。 */
import { FOLDERS, FOLDER_GROUPS } from './desktop-data.js';

const $ = (id) => document.getElementById(id);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 隐私模式忽略 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
const PROXY = 'https://api.kuhai.de5.net/api/proxy';
const proxyUrl = (u) => PROXY + '?target=' + encodeURIComponent(u);
const state = { cfg: { guideEnabled: true, reinjectEnabled: false, reinjectDays: 7 } };

/* ============ 通知 ============ */
function toast(msg) {
  const t = $('hmToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 1700);
}

/* ============ 从共享数据里挑选默认软件 ============ */
const ALL_ITEMS = [];
for (const f of FOLDERS) for (const it of (f.items || [])) ALL_ITEMS.push(it);
const byUrl = (u) => ALL_ITEMS.find((it) => it.u === u);
const byName = (n) => ALL_ITEMS.find((it) => it.n === n);

function appOf(src, extra) {
  return Object.assign({ t: 'app', n: src.n, u: src.u, e: src.e || (src.n || '•').slice(0, 1), c1: src.c1, c2: src.c2, domain: src.domain, ext: src.ext }, extra || {});
}
function pickApp(u, fallback) {
  const it = byUrl(u);
  if (it) return appOf(it, { u });
  return appOf(Object.assign({ n: fallback[0], u, e: fallback[1], c1: fallback[2], c2: fallback[3] }, {}));
}
const INJECTED_READER = appOf({ n: '口嗨阅读器', u: '/download/', e: '📖', c1: '#8f7be8', c2: '#5b4ea8' });
const INJECTED_ACCEL = appOf({ n: '口嗨加速器', u: '/accelerator', e: '⚡', c1: '#f2a65a', c2: '#d9782d' }, { injected: true });
const INJECTED_EXTERNAL = appOf({ n: '外网', u: '/external', e: '🌐', c1: '#5fb3d1', c2: '#2d7f9e' }, { injected: true });

function hiddenInjected() {
  const m = LS.get('dk_hidden_items_v1', {});
  const out = (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
  if (state.cfg.reinjectEnabled) {
    const due = Math.max(1, Number(state.cfg.reinjectDays) || 7) * 86400000;
    let changed = false;
    for (const k of Object.keys(out)) {
      if (Date.now() - Number(out[k] || 0) > due) { delete out[k]; changed = true; }
    }
    if (changed) LS.set('dk_hidden_items_v1', out);
  }
  return out;
}

function defaultApps() {
  const hid = hiddenInjected();
  const list = [];
  list.push(INJECTED_READER);
  if (!hid[INJECTED_ACCEL.u]) list.push(INJECTED_ACCEL);
  if (!hid[INJECTED_EXTERNAL.u]) list.push(INJECTED_EXTERNAL);
  [
    ['/forum', ['口嗨论坛', '💬', '#3f5f9e', '#1e2f5e']],
    ['/music', ['口嗨音乐', '🎵', '#2f5fa8', '#152a5c']],
    ['/tools', ['口嗨工具箱', '🧰', '#7c91a8', '#40536b']],
    ['/video', ['口嗨影视', '🎬', '#a8698f', '#6b3557']],
    ['/novel', ['公版书库', '📚', '#a9763f', '#6b3f22']],
    ['/nav', ['站点导航', '🧭', '#4d9c93', '#225b55']],
    ['/templates', ['模板广场', '📋', '#e08a45', '#a85426']],
    ['/games', ['街机游戏', '🕹️', '#7b4fd0', '#3d2385']],
    ['/blog', ['口嗨博客', '✎', '#6f87d8', '#33478f']],
  ].forEach(([u, fb]) => list.push(pickApp(u, fb)));
  [
    ['知乎', ['知乎', '知', '#3b7ddd', '#1d4e9e']],
    ['哔哩哔哩', ['哔哩哔哩', '📺', '#e58bb5', '#b8507e']],
    ['DeepSeek', ['DeepSeek', '🐳', '#5a8bc4', '#2b4f80']],
    ['豆包', ['豆包', '🫘', '#e0a34a', '#a86a1d']],
    ['GitHub', ['GitHub', '🐙', '#6d7c99', '#333f57']],
    ['豆瓣', ['豆瓣', '豆', '#4a9c6d', '#27623f']],
  ].forEach(([n, fb]) => {
    const it = byName(n);
    if (it) list.push(appOf(it));
    else list.push(appOf({ n: fb[0], u: n === '哔哩哔哩' ? 'https://www.bilibili.com' : n === '知乎' ? 'https://www.zhihu.com' : n === 'DeepSeek' ? 'https://chat.deepseek.com' : n === '豆包' ? 'https://www.doubao.com/chat/' : n === 'GitHub' ? 'https://github.com' : 'https://www.douban.com', e: fb[1], c1: fb[2], c2: fb[3] }, { ext: true }));
  });
  return list;
}

function defaultFavs() {
  return [
    pickApp('/forum', ['口嗨论坛', '💬', '#3f5f9e', '#1e2f5e']),
    pickApp('/music', ['口嗨音乐', '🎵', '#2f5fa8', '#152a5c']),
    pickApp('/tools', ['口嗨工具箱', '🧰', '#7c91a8', '#40536b']),
  ];
}
function defaultFolderIcons() {
  const map = new Map(FOLDERS.map((f) => [f.id, f]));
  const folders = FOLDER_GROUPS.map((g) => {
    const items = g.items || g.ids.flatMap((id) => (map.get(id) && map.get(id).items) || []);
    return { t: 'folder', id: 'f-' + g.id, name: g.name, items: items.map((it) => appOf(it)) };
  });
  return [
    { t: 'folder', id: 'myfav', name: '我喜欢的', items: defaultFavs() },
    ...folders,
  ];
}
function buildDefaultState() {
  return { v: 1, pages: [{ icons: defaultApps() }, { icons: defaultFolderIcons() }] };
}

/* ============ 状态存取 ============ */
const STATE_KEY = 'hm_state_v1';
let desktop = loadState();
function loadState() {
  const s = LS.get(STATE_KEY, null);
  if (s && Array.isArray(s.pages) && s.pages.length && s.pages.every((p) => Array.isArray(p.icons))) return s;
  return buildDefaultState();
}
function saveState() { LS.set(STATE_KEY, desktop); }
function findFolderInState(id) {
  for (const pg of desktop.pages) for (const ic of pg.icons) if (ic.t === 'folder' && ic.id === id) return ic;
  return null;
}

/* ============ 自家应用统一线性图标（内联 SVG，无外链；按站内路径取，兼容已存进 hm_state_v1 的旧数据） ============ */
const APP_ICON_PATHS = {
  '/download/': '<path d="M12 6.5C10.4 5.2 8.4 4.6 5.5 4.6 4.7 4.6 4 5.2 4 6v11.6c0 .8.7 1.4 1.5 1.4 2.9 0 4.9.6 6.5 1.9 1.6-1.3 3.6-1.9 6.5-1.9.8 0 1.5-.6 1.5-1.4V6c0-.8-.7-1.4-1.5-1.4-2.9 0-4.9.6-6.5 1.9Z"/><path d="M12 6.5v14.4"/>',
  '/accelerator': '<path d="M13.4 2.6 5.4 13.4h5.7l-1.2 8 8.1-10.8h-5.8Z"/>',
  '/external': '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2"/><path d="M12 3.4c2.6 2.4 3.9 5.3 3.9 8.6s-1.3 6.2-3.9 8.6c-2.6-2.4-3.9-5.3-3.9-8.6S9.4 5.8 12 3.4Z"/>',
  '/forum': '<path d="M4 5h16a1.6 1.6 0 0 1 1.6 1.6v8.8A1.6 1.6 0 0 1 20 17h-7.2L7 21v-4H4a1.6 1.6 0 0 1-1.6-1.6V6.6A1.6 1.6 0 0 1 4 5Z"/><circle cx="8.3" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="15.7" cy="11" r="1" fill="currentColor" stroke="none"/>',
  '/music': '<path d="M9 17.5V6.2l10-2v11.3"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  '/tools': '<rect x="3" y="7.5" width="18" height="12" rx="2.2"/><path d="M8.5 7.5V5.8A1.8 1.8 0 0 1 10.3 4h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7"/><path d="M3 12.6h18"/><path d="M10.4 12.6v2.2h3.2v-2.2"/>',
  '/video': '<rect x="2.8" y="4.6" width="18.4" height="14.8" rx="2.6"/><path d="M10 8.6 15.4 12 10 15.4Z"/>',
  '/novel': '<path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7.5A2.5 2.5 0 0 1 5 17.5Z"/><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H19"/><path d="M9.5 4.5v6l2-1.4 2 1.4v-6"/>',
  '/nav': '<circle cx="12" cy="12" r="8.6"/><path d="m15.4 8.6-2 5-5 2 2-5Z"/>',
  '/templates': '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="2.6"/><path d="M3.2 9.4h17.6M9.4 9.4v11.4"/>',
  '/games': '<path d="M7.2 7.5h9.6a4.6 4.6 0 0 1 4.5 3.7l.6 4.1a2.8 2.8 0 0 1-4.9 2.3l-1.6-1.9H8.6l-1.6 1.9a2.8 2.8 0 0 1-4.9-2.3l.6-4.1a4.6 4.6 0 0 1 4.5-3.7Z"/><path d="M8.2 10.6v3.4M6.5 12.3h3.4"/><circle cx="15.6" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13" r=".9" fill="currentColor" stroke="none"/>',
  '/game': '<path d="M7.2 7.5h9.6a4.6 4.6 0 0 1 4.5 3.7l.6 4.1a2.8 2.8 0 0 1-4.9 2.3l-1.6-1.9H8.6l-1.6 1.9a2.8 2.8 0 0 1-4.9-2.3l.6-4.1a4.6 4.6 0 0 1 4.5-3.7Z"/><path d="M8.2 10.6v3.4M6.5 12.3h3.4"/><circle cx="15.6" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13" r=".9" fill="currentColor" stroke="none"/>',
  '/blog': '<path d="M4 20l1-4.2L16.4 4.4a2.1 2.1 0 0 1 3 3L8.2 19 4 20Z"/><path d="M14.4 6.6l3 3"/>',
};
function iconPathsFor(u) {
  if (!u) return '';
  let p = String(u).trim();
  const cut = p.search(/[?#]/);
  if (cut >= 0) p = p.slice(0, cut);
  if (!p.startsWith('/')) return '';
  if (APP_ICON_PATHS[p]) return APP_ICON_PATHS[p];
  const alt = p.endsWith('/') ? p.slice(0, -1) : p + '/';
  return APP_ICON_PATHS[alt] || '';
}
function makeSvgIcon(paths, cls) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = paths;
  return s;
}

/* ============ 图标元素 ============ */
function makeIconInner(ic, big) {
  const ico = document.createElement('span');
  ico.className = 'hm-ico' + (ic.t === 'folder' ? ' hm-ico-folder' + (big ? ' big' : '') : '');
  if (ic.t === 'folder') {
    const items = ic.items || [];
    for (let k = 0; k < 4; k++) {
      const m = document.createElement('span');
      m.className = 'hm-mini' + (items[k] ? '' : ' hm-mini-empty');
      const it = items[k];
      if (it) {
        m.style.setProperty('--i1', it.c1 || '#8b7be0');
        m.style.setProperty('--i2', it.c2 || '#5b4ea8');
        const svgPaths = iconPathsFor(it.u);
        if (it.domain) {
          // 外站入口：优先真实 favicon，加载失败就保留底下的首字 / 自家 SVG
          const img = document.createElement('img');
          img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
          img.addEventListener('load', () => { img.classList.add('on'); }, { once: true });
          img.addEventListener('error', () => img.remove(), { once: true });
          img.src = proxyUrl('https://favicon.im/' + it.domain);
          if (svgPaths) m.appendChild(makeSvgIcon(svgPaths, 'hm-mini-svg'));
          else m.textContent = it.e || (it.n || '•').slice(0, 1);
          m.appendChild(img);
        } else if (svgPaths) {
          m.appendChild(makeSvgIcon(svgPaths, 'hm-mini-svg'));
        } else {
          m.textContent = it.e || (it.n || '•').slice(0, 1);
        }
      }
      ico.appendChild(m);
    }
  } else {
    ico.style.setProperty('--i1', ic.c1 || '#8b7be0');
    ico.style.setProperty('--i2', ic.c2 || '#5b4ea8');
    const svgPaths = ic.domain ? '' : iconPathsFor(ic.u);
    if (svgPaths) ico.appendChild(makeSvgIcon(svgPaths, 'hm-svg'));
    else ico.textContent = ic.e || (ic.n || '•').slice(0, 1);
    if (ic.domain) {
      const img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      img.className = 'hm-fav';
      img.addEventListener('load', () => img.classList.add('on'), { once: true });
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = proxyUrl('https://favicon.im/' + ic.domain);
      ico.appendChild(img);
    }
  }
  return ico;
}

function makeIconEl(ic, ctx) {
  const wrap = document.createElement('div');
  wrap.className = 'hm-icon' + (ic.t === 'folder' ? ' hm-icon-folder' : '');
  wrap.setAttribute('role', 'button');
  wrap.tabIndex = 0;
  wrap.setAttribute('aria-label', ic.t === 'folder' ? `${ic.name}，${(ic.items || []).length} 个入口` : ic.n);
  wrap._ic = ic;
  wrap._ctx = ctx;
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'hm-del'; del.textContent = '×';
  del.setAttribute('aria-label', '移除 ' + (ic.t === 'folder' ? ic.name : ic.n));
  del.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); deleteIcon(ctx, ic); });
  wrap.appendChild(del);
  wrap.appendChild(makeIconInner(ic));
  const name = document.createElement('span');
  name.className = 'hm-name';
  name.textContent = ic.t === 'folder' ? ic.name : ic.n;
  wrap.appendChild(name);
  wrap.addEventListener('click', (ev) => {
    if (suppressClick) { ev.preventDefault(); ev.stopPropagation(); return; }
    // 编辑模式：点图标打开快捷菜单（加入我喜欢的 / 移除），不直接跳转
    if (document.body.classList.contains('hm-editing') && ctx.type === 'desktop') {
      ev.preventDefault(); ev.stopPropagation();
      openDesktopIconSheet(ic, ctx);
      return;
    }
    if (ic.t === 'folder') { openFolder(ic, ctx); return; }
    openApp(ic, ev);
  });
  wrap.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); wrap.click(); }
  });
  return wrap;
}

function openApp(item, ev) {
  if (!item || !item.u) return;
  const isExt = item.ext || /^https?:\/\//i.test(item.u);
  if (ev) ev.preventDefault();
  if (isExt) { window.open(item.u, '_blank', 'noopener'); return; }
  // 站内入口（/forum、/music、/video、/download/ 等）：当前标签直接跳转
  if (/^\/(?!\/)/.test(item.u)) { window.location.href = item.u; return; }
  if (/^[\w-]+(\.[\w-]+)+/.test(item.u)) { window.open('https://' + item.u, '_blank', 'noopener'); return; }
  window.location.href = item.u;
}

/* ============ 分页渲染 ============ */
const PAGE_SIZE = 20;
let suppressClick = false;
let currentPage = 0;

function renderPager() {
  const pager = $('hmPager');
  pager.textContent = '';
  desktop.pages.forEach((pg, pi) => {
    const pageEl = document.createElement('div');
    pageEl.className = 'hm-page';
    pageEl.dataset.page = String(pi);
    pg.icons.forEach((ic, ii) => pageEl.appendChild(makeIconEl(ic, { type: 'desktop', pi, ii })));
    pager.appendChild(pageEl);
  });
  renderDots();
  if (pager._bound !== true) {
    pager._bound = true;
    pager.addEventListener('scroll', () => {
      const w = pager.clientWidth || 1;
      const idx = Math.round(pager.scrollLeft / w);
      if (idx !== currentPage) { currentPage = idx; renderDots(); }
    }, { passive: true });
  }
  // 保持当前页位置
  requestAnimationFrame(() => {
    const w = pager.clientWidth || 1;
    if (currentPage >= desktop.pages.length) currentPage = desktop.pages.length - 1;
    pager.scrollLeft = currentPage * w;
  });
}

function renderDots() {
  const dots = $('hmDots');
  dots.textContent = '';
  desktop.pages.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hm-dot' + (i === currentPage ? ' on' : '');
    b.setAttribute('aria-label', `第 ${i + 1} 页`);
    b.setAttribute('aria-current', String(i === currentPage));
    b.addEventListener('click', () => gotoPage(i));
    dots.appendChild(b);
  });
}
function gotoPage(i) {
  const pager = $('hmPager');
  const w = pager.clientWidth || 1;
  currentPage = Math.max(0, Math.min(desktop.pages.length - 1, i));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  pager.scrollTo({ left: currentPage * w, behavior: reduce ? 'auto' : 'smooth' });
  renderDots();
}

/* ============ Dock（常用软件） ============ */
function renderDock() {
  const dock = $('hmDock');
  dock.textContent = '';
  const list = [
    INJECTED_READER,
    pickApp('/forum', ['口嗨论坛', '💬', '#3f5f9e', '#1e2f5e']),
    pickApp('/music', ['口嗨音乐', '🎵', '#2f5fa8', '#152a5c']),
    pickApp('/tools', ['口嗨工具箱', '🧰', '#7c91a8', '#40536b']),
  ];
  for (const item of list) {
    const el = document.createElement('div');
    el.className = 'hm-icon';
    el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.setAttribute('aria-label', item.n);
    el.appendChild(makeIconInner(appOf(item)));
    const nm = document.createElement('span');
    nm.className = 'hm-name'; nm.textContent = item.n;
    el.appendChild(nm);
    el.addEventListener('click', (ev) => openApp(item, ev));
    el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); el.click(); } });
    dock.appendChild(el);
  }
}

/* ============ 文件夹浮层 ============ */
let openFolderState = null;
function openFolder(folder, ctx) {
  openFolderState = { folder, ctx };
  $('hmFolderTitle').textContent = folder.name + ' · ' + (folder.items || []).length + ' 个入口';
  $('hmFolderTip').textContent = folder.id === 'myfav' ? '把常用网址拖进来，或按住图标整理' : '按住图标可整理';
  renderFolderGrid();
  $('hmFolderMask').hidden = false;
  $('hmFolderView').hidden = false;
}
function closeFolder() {
  openFolderState = null;
  $('hmFolderMask').hidden = true;
  $('hmFolderView').hidden = true;
}
function renderFolderGrid() {
  const grid = $('hmFolderGrid');
  if (!openFolderState) return;
  const folder = openFolderState.folder;
  grid.textContent = '';
  if (!folder.items || !folder.items.length) {
    const p = document.createElement('p');
    p.className = 'hm-folder-empty';
    p.textContent = folder.id === 'myfav'
      ? '还没有喜欢的网址。回到桌面长按图标，把它拖进「我喜欢的」，或在文件夹里长按图标点「加入我喜欢的」。'
      : '这个文件夹暂时是空的';
    grid.appendChild(p);
    return;
  }
  folder.items.forEach((it, idx) => {
    const el = makeIconEl(it, { type: 'folder', folderId: folder.id, idx });
    let timer = 0, moved = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      sx = ev.clientX; sy = ev.clientY; moved = false;
      timer = setTimeout(() => {
        if (moved) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 600);
        openItemSheet(folder, idx);
      }, 480);
    });
    el.addEventListener('pointermove', (ev) => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) { moved = true; clearTimeout(timer); } });
    el.addEventListener('pointerup', () => clearTimeout(timer));
    el.addEventListener('pointercancel', () => clearTimeout(timer));
    el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); openItemSheet(folder, idx); });
    const origClick = el.onclick;
    el.addEventListener('click', (ev) => {
      if (suppressClick) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
    grid.appendChild(el);
  });
}
function openItemSheet(folder, idx) {
  const item = folder.items[idx];
  if (!item) return;
  const inFav = favFolderHas(item.u);
  const actions = [];
  if (!(folder.id === 'myfav' && inFav)) {
    actions.push({ label: inFav ? '★ 已在「我喜欢的」' : '☆ 加入「我喜欢的」', fn: () => { if (addToFav(item)) toast('已加入「我喜欢的」'); renderFolderGrid(); } });
  }
  if (folder.id === 'myfav') {
    actions.push({ label: '从「我喜欢的」移除', cls: 'danger', fn: () => { removeFromFav(item.u); renderFolderGrid(); toast('已移除'); } });
  } else {
    actions.push({ label: '从文件夹移除', cls: 'danger', fn: () => { folder.items.splice(idx, 1); saveState(); renderFolderGrid(); renderPager(); toast('已移除'); } });
  }
  showSheet(item.n || folder.name, actions);
}
function favFolder() {
  let fav = findFolderInState('myfav');
  if (!fav) {
    fav = { t: 'folder', id: 'myfav', name: '我喜欢的', items: [] };
    const last = desktop.pages[desktop.pages.length - 1];
    last.icons.unshift(fav);
  }
  return fav;
}
function favFolderHas(u) { const f = findFolderInState('myfav'); return !!(f && (f.items || []).some((x) => x.u === u)); }
function addToFav(item) {
  const fav = favFolder();
  if (!Array.isArray(fav.items)) fav.items = [];
  if (fav.items.some((x) => x.u === item.u)) return false;
  fav.items.push(appOf(item));
  saveState();
  renderPager();
  return true;
}
function removeFromFav(u) {
  const fav = findFolderInState('myfav');
  if (!fav) return;
  fav.items = (fav.items || []).filter((x) => x.u !== u);
  saveState();
  renderPager();
}

function openDesktopIconSheet(ic, ctx) {
  const actions = [];
  if (ic.t === 'app') {
    const inFav = favFolderHas(ic.u);
    actions.push({ label: inFav ? '★ 已在「我喜欢的」' : '☆ 加入「我喜欢的」', fn: () => { if (addToFav(ic)) toast('已加入「我喜欢的」'); } });
    actions.push({ label: '移除「' + ic.n + '」', cls: 'danger', fn: () => deleteIcon(ctx, ic) });
  } else {
    actions.push({ label: '打开「' + ic.name + '」', fn: () => openFolder(ic, ctx) });
    actions.push({ label: '移除「' + ic.name + '」', cls: 'danger', fn: () => deleteIcon(ctx, ic) });
  }
  showSheet(ic.t === 'folder' ? ic.name : ic.n, actions);
}

/* ============ 整理：删除 / 合并 / 添加 / 恢复默认 ============ */
function deleteIcon(ctx, ic) {
  if (ctx.type === 'folder') {
    const folder = openFolderState && openFolderState.folder;
    if (!folder) return;
    const i = (folder.items || []).indexOf(ic);
    if (i >= 0) folder.items.splice(i, 1);
    saveState(); renderFolderGrid(); renderPager();
    toast('已从「' + folder.name + '」移除');
    return;
  }
  if (ctx.type === 'desktop') {
    desktop.pages[ctx.pi].icons.splice(ctx.ii, 1);
    if (ic.t === 'app' && ic.injected) {
      const m = LS.get('dk_hidden_items_v1', {});
      const map = (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
      map[ic.u] = Date.now();
      LS.set('dk_hidden_items_v1', map);
    }
    saveState();
    renderPager();
    toast('已移除「' + (ic.t === 'folder' ? ic.name : ic.n) + '」，可在 ⋯ 恢复默认');
  }
}
function mergeFolders(target, source) {
  const seen = new Set((target.items || []).map((x) => x.u));
  target.items = (target.items || []).concat((source.items || []).filter((x) => !seen.has(x.u)));
}
function removeIconFromPages(ic) {
  for (const pg of desktop.pages) {
    const i = pg.icons.indexOf(ic);
    if (i >= 0) { pg.icons.splice(i, 1); return true; }
  }
  return false;
}
function createFolder(a, b, name) {
  return { t: 'folder', id: 'f-' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: name || '文件夹', items: [appOf(a), appOf(b)] };
}
function addAppToPage(pi, app) {
  while (desktop.pages.length <= pi) desktop.pages.push({ icons: [] });
  const pg = desktop.pages[pi] || desktop.pages[0];
  if (pg.icons.length < PAGE_SIZE) pg.icons.push(app);
  else desktop.pages[desktop.pages.length - 1].icons.push(app);
}

function toggleEdit(on) {
  const edit = typeof on === 'boolean' ? on : !document.body.classList.contains('hm-editing');
  document.body.classList.toggle('hm-editing', edit);
  $('hmEditBtn').setAttribute('aria-pressed', String(edit));
  $('hmEditBar').hidden = !edit;
  if (edit) toast('按住图标拖动排序；拖到另一个图标上可合并为文件夹');
}

/* ============ 弹窗 / 菜单 ============ */
function showSheet(title, actions) {
  const sheet = $('hmSheet');
  sheet.textContent = '';
  if (title) {
    const t = document.createElement('div');
    t.className = 'hm-sheet-title'; t.textContent = title;
    sheet.appendChild(t);
  }
  for (const act of actions) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = act.label;
    if (act.cls) b.className = act.cls;
    b.addEventListener('click', () => { hideSheet(); act.fn(); });
    sheet.appendChild(b);
  }
  const cancel = document.createElement('button');
  cancel.type = 'button'; cancel.textContent = '取消';
  cancel.addEventListener('click', hideSheet);
  sheet.appendChild(cancel);
  $('hmSheetMask').hidden = false;
  sheet.hidden = false;
}
function hideSheet() { $('hmSheetMask').hidden = true; $('hmSheet').hidden = true; }

/* ============ 拖拽引擎 ============ */
let drag = null;
const LONG_PRESS = 420;
let suppressTimer = 0;

function activateDrag() {
  if (!drag || drag.active) return;
  const el = drag.el;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ghost = el.cloneNode(true);
  ghost.classList.remove('hm-icon'); // 避免重复命中
  ghost.classList.add('hm-drag-ghost');
  ghost.style.width = rect.width + 'px';
  ghost.style.height = rect.height + 'px';
  ghost.querySelectorAll('.hm-del').forEach((n) => n.remove());
  ghost.querySelectorAll('img').forEach((i) => { i.draggable = false; });
  document.body.appendChild(ghost);
  drag.ghost = ghost;
  drag.active = true;
  el.classList.add('hm-drag-src');
  document.body.classList.add('hm-dragging');
  placeGhost(drag.x, drag.y);
  try { if (navigator.vibrate) navigator.vibrate(10); } catch { /* ignore */ }
  updateDropHint(drag.x, drag.y);
}
function placeGhost(x, y) {
  if (!drag || !drag.ghost) return;
  drag.ghost.style.left = x + 'px';
  drag.ghost.style.top = y + 'px';
}
function findDropTarget(x, y) {
  if (!drag) return null;
  const under = document.elementFromPoint(x, y);
  if (!under) return null;
  const el = under.closest('.hm-icon');
  if (!el || el === drag.el || !el._ic) return null;
  if (el._ctx && drag.el._ctx && el._ctx.type === 'desktop' && drag.el._ctx.type === 'desktop') return el;
  return null;
}
function updateDropHint(x, y) {
  document.querySelectorAll('.hm-drop-target,.hm-drop-merge').forEach((n) => n.classList.remove('hm-drop-target', 'hm-drop-merge'));
  const t = findDropTarget(x, y);
  if (!t) return;
  const a = drag.el._ic, b = t._ic;
  t.classList.add(a.t === 'app' && b.t === 'app' ? 'hm-drop-merge' : 'hm-drop-target');
}

function onDragDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target.closest && e.target.closest('.hm-del')) return;
  const el = e.target.closest ? e.target.closest('.hm-icon') : null;
  if (!el || !el._ctx || el._ctx.type !== 'desktop') return;
  const edit = document.body.classList.contains('hm-editing');
  drag = {
    el, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
    pointerId: e.pointerId, timer: 0, active: false, moved: false,
    longPressAllowed: true,
  };
  if (e.pointerType === 'mouse' && !edit) {
    // 鼠标：按住移动才拖，未移动直接点击
  } else {
    drag.timer = setTimeout(() => { if (drag && !drag.moved) activateDrag(); }, LONG_PRESS);
  }
  window.addEventListener('pointermove', onDragMove);
  window.addEventListener('pointerup', onDragUp);
  window.addEventListener('pointercancel', onDragCancel);
}
function onDragMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  drag.x = e.clientX; drag.y = e.clientY;
  const dist = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
  if (!drag.active) {
    if (dist > 8) {
      drag.moved = true;
      clearTimeout(drag.timer);
      const edit = document.body.classList.contains('hm-editing');
      if (e.pointerType === 'mouse') {
        // 鼠标按住拖过头 8px 直接开始拖；触摸则是翻页/滚动，不进入拖拽
        activateDrag();
      }
    }
    return;
  }
  if (e.cancelable) e.preventDefault();
  placeGhost(drag.x, drag.y);
  updateDropHint(drag.x, drag.y);
}
function onDragUp(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  clearTimeout(drag.timer);
  const d = drag;
  cleanupDragListeners();
  if (!d.active) { drag = null; return; }
  finishDrag(d, e.clientX, e.clientY);
}
function onDragCancel(e) {
  if (!drag || (e && e.pointerId !== drag.pointerId)) return;
  clearTimeout(drag.timer);
  const d = drag;
  cleanupDragListeners();
  cancelDrag(d);
}
function cleanupDragListeners() {
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragUp);
  window.removeEventListener('pointercancel', onDragCancel);
}
function cancelDrag(d) {
  if (d.ghost) d.ghost.remove();
  if (d.el) d.el.classList.remove('hm-drag-src');
  document.body.classList.remove('hm-dragging');
  document.querySelectorAll('.hm-drop-target,.hm-drop-merge').forEach((n) => n.classList.remove('hm-drop-target', 'hm-drop-merge'));
  drag = null;
}
function finishDrag(d, x, y) {
  const el = d.el, ic = el._ic, ctx = el._ctx;
  const targetEl = findDropTarget(x, y);
  const pageIdx = ctx.pi;
  const wasGhost = d.ghost;
  const targetIc = targetEl ? targetEl._ic : null;
  const targetCtx = targetEl ? targetEl._ctx : null;

  if (wasGhost) wasGhost.remove();
  el.classList.remove('hm-drag-src');
  document.body.classList.remove('hm-dragging');
  document.querySelectorAll('.hm-drop-target,.hm-drop-merge').forEach((n) => n.classList.remove('hm-drop-target', 'hm-drop-merge'));
  drag = null;
  suppressClick = true;
  clearTimeout(suppressTimer);
  suppressTimer = setTimeout(() => { suppressClick = false; }, 380);

  if (targetIc) {
    if (ic.t === 'app' && targetIc.t === 'folder') {
      if (!Array.isArray(targetIc.items)) targetIc.items = [];
      if (!targetIc.items.some((it) => it.u === ic.u)) targetIc.items.push(appOf(ic));
      removeIconFromPages(ic);
      saveState(); renderPager();
      toast('已加入「' + targetIc.name + '」');
      return;
    }
    if (ic.t === 'folder' && targetIc.t === 'folder') {
      mergeFolders(targetIc, ic);
      removeIconFromPages(ic);
      saveState(); renderPager();
      toast('已合并为「' + targetIc.name + '」');
      return;
    }
    if (ic.t === 'app' && targetIc.t === 'app') {
      const folder = createFolder(targetIc, ic, '文件夹');
      const tpi = targetCtx.pi, tii = targetCtx.ii;
      desktop.pages[tpi].icons[tii] = folder;
      removeIconFromPages(ic);
      saveState(); renderPager();
      toast('已合并为文件夹，点开可继续整理');
      return;
    }
    if (ic.t === 'folder' && targetIc.t === 'app') {
      if (!Array.isArray(ic.items)) ic.items = [];
      if (!ic.items.some((it) => it.u === targetIc.u)) ic.items.push(appOf(targetIc));
      removeIconFromPages(targetIc);
      saveState(); renderPager();
      toast('已加入「' + ic.name + '」');
      return;
    }
  }

  // 拖到同一位置或空白：按指针位置重排（可跨页）
  const pager = $('hmPager');
  const w = pager.clientWidth || 1;
  let tpi = Math.round(pager.scrollLeft / w);
  const pageAtPoint = document.elementFromPoint(x, y)?.closest?.('.hm-page');
  if (pageAtPoint) tpi = Number(pageAtPoint.dataset.page || tpi);
  tpi = Math.max(0, Math.min(desktop.pages.length - 1, tpi));

  const sourcePage = desktop.pages[ctx.pi];
  const sourcePos = sourcePage.icons.indexOf(ic);
  if (sourcePos < 0) return;
  const sameIconPos = sourcePos;
  // 先计算落点在目标页剩余图标中的插入位置（先把拖拽项从源页移除再算，页面 DOM 尚未重绘）
  const pageEl = pager.children[tpi];
  const siblings = pageEl ? [...pageEl.querySelectorAll('.hm-icon')].filter((n) => n !== el && n._ic) : [];
  let insertAt = siblings.length;
  if (siblings.length) {
    insertAt = siblings.length;
    for (let k = 0; k < siblings.length; k++) {
      const r = siblings[k].getBoundingClientRect();
      const cx = r.left + r.width / 2;
      if (y < r.bottom) {
        if (x < cx) { insertAt = k; break; }
        // 同一行右侧：继续找下一个；下一行则插在本行之后
        const next = siblings[k + 1];
        if (!next || next.getBoundingClientRect().top > r.top + 4) { insertAt = k + 1; break; }
      }
    }
  }
  sourcePage.icons.splice(sourcePos, 1);
  if (tpi === ctx.pi) {
    // 同页：移除后，若插入点在源位置之后，索引已自然左移
    const arr = sourcePage.icons;
    const at = Math.max(0, Math.min(arr.length, insertAt));
    arr.splice(at, 0, ic);
  } else {
    const arr = desktop.pages[tpi].icons;
    arr.splice(Math.max(0, Math.min(arr.length, insertAt)), 0, ic);
  }
  saveState();
  renderPager();
  if (tpi !== ctx.pi) { currentPage = tpi; gotoPage(tpi); }
}

/* ============ 顶部状态栏时间 ============ */
function renderTopTime() {
  const now = new Date();
  const p = (n) => String(n).padStart(2, '0');
  $('hmStatusTime').textContent = `${p(now.getHours())}:${p(now.getMinutes())}`;
}

/* ============ 小组件：真实数据 ============ */
async function getJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(proxyUrl(url), { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) throw new Error('proxy ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
const WEATHER_EMOJI = [['晴', '☀️'], ['云', '☁️'], ['阴', '🌥️'], ['雨', '🌧️'], ['雪', '❄️'], ['雾', '🌫️'], ['雷', '⛈️'], ['风', '💨']];
function weatherEmoji(w) { for (const [k, e] of WEATHER_EMOJI) if (String(w || '').includes(k)) return e; return '🌤️'; }
function normalizeCity(raw) {
  let city = String(raw || '').replace(/市$/, '');
  if (city === 'Hong Kong') city = '香港';
  else if (city === 'Macau' || city === 'Macao') city = '澳门';
  else if (city === 'Taipei') city = '台北';
  return city;
}
async function resolveCity() {
  const pref = LS.get('dk_city_v2', '__auto');
  if (pref && pref !== '__auto') return pref;
  const cache = LS.get('dk_geo_v1', null);
  if (cache && cache.city && Date.now() - Number(cache.ts || 0) < 12 * 3600000) return normalizeCity(cache.city);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch('https://ipwho.is/', { signal: ctrl.signal });
    clearTimeout(timer);
    const d = await r.json();
    if (!d || d.success === false || !d.city) throw new Error('no city');
    const city = normalizeCity(d.city);
    LS.set('dk_geo_v1', { city, ts: Date.now() });
    return city;
  } catch { return '北京'; }
}
async function loadWeather() {
  const city = await resolveCity();
  const sel = $('hmCity');
  if (![...sel.options].some((o) => o.value === city)) {
    const opt = document.createElement('option'); opt.value = city; opt.textContent = city; sel.appendChild(opt);
  }
  sel.value = city;
  try {
    const d = await getJson('https://uapis.cn/api/v1/misc/weather?city=' + encodeURIComponent(city) + '&extended=true&forecast=true');
    if (typeof d.temperature !== 'number') throw new Error('bad weather');
    $('hmTemp').innerHTML = Math.round(d.temperature) + '<small>℃</small>';
    $('hmWeatherIcon').textContent = weatherEmoji(d.weather);
    $('hmAqi').textContent = (typeof d.aqi === 'number') ? `AQI ${d.aqi} · ${d.aqi_category || ''}` : 'AQI 暂无数据';
    $('hmTempRange').textContent = `${d.weather || '—'} 最低${typeof d.temp_min === 'number' ? Math.round(d.temp_min) : '--'}° 最高${typeof d.temp_max === 'number' ? Math.round(d.temp_max) : '--'}°`;
    const m = String(d.report_time || '').match(/\d{2}:\d{2}/);
    $('hmWeatherTime').textContent = m ? m[0] : '';
  } catch {
    $('hmTemp').innerHTML = '--<small>℃</small>';
    $('hmAqi').textContent = '暂时无法获取';
    $('hmTempRange').textContent = '天气接口暂不可用';
    $('hmWeatherTime').textContent = '';
  }
}

const HOT_LABEL = { weibo: '微博热搜', zhihu: '知乎热榜', douyin: '抖音热榜', baidu: '百度热搜', bilibili: 'B站热门', toutiao: '今日头条' };
function fmtUpdate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const b = new Date(d.getTime() + 8 * 3600000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(b.getUTCMonth() + 1)}-${p(b.getUTCDate())} ${p(b.getUTCHours())}:${p(b.getUTCMinutes())}`;
}
function renderHot(data, label, cached) {
  const list = (data && Array.isArray(data.list)) ? data.list.slice(0, 8) : [];
  const ol = $('hmHotList');
  ol.textContent = '';
  if (!list.length) throw new Error('empty hot list');
  list.forEach((it, i) => {
    const li = document.createElement('li');
    const num = document.createElement('span');
    num.className = 'hm-hot-num'; num.textContent = String(it.index || i + 1);
    const a = document.createElement('a');
    a.href = it.url || '#'; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = it.title || '';
    li.append(num, a);
    ol.appendChild(li);
  });
  const t = data.update_time ? fmtUpdate(data.update_time) : '';
  $('hmHotTime').textContent = (cached ? '缓存 ' : '') + (t || '');
}
async function loadHot() {
  const platform = LS.get('dk_hot_platform_v2', 'weibo');
  $('hmHotPlatform').value = platform;
  $('hmHotList').innerHTML = '<li class="hm-hot-wait">正在获取真实热榜…</li>';
  try {
    const data = await getJson('https://uapis.cn/api/v1/misc/hotboard?type=' + encodeURIComponent(platform));
    LS.set('dk_hot_cache_v2', { ts: Date.now(), platform, data });
    renderHot(data, HOT_LABEL[platform] || platform, false);
  } catch {
    const cache = LS.get('dk_hot_cache_v2', null);
    if (cache && cache.data && cache.platform === platform) {
      try { renderHot(cache.data, HOT_LABEL[platform] || platform, true); }
      catch { $('hmHotList').innerHTML = '<li class="hm-hot-wait">暂时无法获取实时热搜，稍后自动重试</li>'; }
    } else $('hmHotList').innerHTML = '<li class="hm-hot-wait">暂时无法获取实时热搜，稍后自动重试</li>';
  }
}

const p2 = (n) => String(n).padStart(2, '0');
function dayOfYear(d) { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
function weekOfYear(d) { return Math.ceil((dayOfYear(d) + new Date(d.getFullYear(), 0, 1).getDay()) / 7); }
function lunarText(d) {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
    const m = parts.find((x) => x.type === 'month');
    const n = Number(parts.find((x) => x.type === 'day')?.value || 0);
    const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const day = !n ? '' : n <= 10 ? '初' + (n === 10 ? '十' : CN[n]) : n < 20 ? '十' + CN[n - 10] : n === 20 ? '二十' : n < 30 ? '廿' + CN[n - 20] : '三十';
    return `农历 ${m ? m.value : ''}${day}`;
  } catch { return '农历'; }
}
function renderCalendar() {
  const now = new Date();
  $('hmCalMonth').textContent = `${now.getFullYear()}年${now.getMonth() + 1}月`;
  $('hmCalDay').textContent = now.getDate();
  $('hmCalWeek').textContent = `第${dayOfYear(now)}天 第${weekOfYear(now)}周`;
  $('hmCalLunar').textContent = lunarText(now);
}
function nextTarget(kind, now) {
  const d = new Date(now);
  const at = (y, m, day, h = 0) => new Date(y, m, day, h, 0, 0);
  if (kind === 'offwork') { const t = at(d.getFullYear(), d.getMonth(), d.getDate(), 18); return t > now ? t : at(d.getFullYear(), d.getMonth(), d.getDate() + 1, 18); }
  if (kind === 'weekend') { const diff = (6 - d.getDay() + 7) % 7 || 7; return at(d.getFullYear(), d.getMonth(), d.getDate() + diff); }
  if (kind === 'payday') { const t = at(d.getFullYear(), d.getMonth(), 15); return t > now ? t : at(d.getFullYear(), d.getMonth() + 1, 15); }
  if (kind === 'newyear') return at(d.getFullYear() + 1, 0, 1);
  if (kind === 'gaokao') { const t = at(d.getFullYear(), 5, 7, 9); return t > now ? t : at(d.getFullYear() + 1, 5, 7, 9); }
  return at(d.getFullYear(), d.getMonth(), d.getDate() + 1);
}
const COUNT_LABEL = { offwork: '距离下班还有', weekend: '距离周末还有', payday: '距离发薪日还有', newyear: '距离元旦还有', gaokao: '距离高考还有' };
function renderCount() {
  const kind = LS.get('dk_count_v2', 'offwork');
  const sel = $('hmCountTarget');
  sel.value = kind;
  $('hmCountLabel').textContent = COUNT_LABEL[kind] || '距离目标还有';
  const now = new Date();
  const diff = Math.max(0, nextTarget(kind, now) - now);
  const totalH = Math.floor(diff / 3600000);
  const mm = Math.floor(diff / 60000) % 60;
  const ss = Math.floor(diff / 1000) % 60;
  $('hmCountDigits').textContent = totalH > 99 ? `${Math.floor(totalH / 24)}天${p2(totalH % 24)} : ${p2(mm)} : ${p2(ss)}` : `${p2(totalH)} : ${p2(mm)} : ${p2(ss)}`;
}
function renderSince() {
  const start = LS.get('dk_since_v2', '1993-10-05');
  $('hmSinceInput').value = start;
  const s = new Date(start + 'T00:00:00');
  const days = isNaN(s.getTime()) ? 0 : Math.max(0, Math.floor((new Date() - s) / 86400000));
  $('hmSinceDays').innerHTML = days + '<small>天</small>';
}
let FISH_AUDIO_CTX = null;
function playFishSound() {
  if (LS.get('dk_fish_mute_v1', false)) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!FISH_AUDIO_CTX) FISH_AUDIO_CTX = new AC();
    const ctx = FISH_AUDIO_CTX;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.2);
    const osc2 = ctx.createOscillator(); const gain2 = ctx.createGain();
    osc2.type = 'sine'; osc2.frequency.setValueAtTime(1760, now);
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.exponentialRampToValueAtTime(0.12, now + 0.004);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc2.connect(gain2).connect(ctx.destination);
    osc2.start(now); osc2.stop(now + 0.09);
  } catch { /* 静默降级 */ }
}
function renderFish() {
  $('hmFishCount').textContent = `已敲 ${LS.get('dk_fish_v2', 0)} 次`;
  const muted = LS.get('dk_fish_mute_v1', false);
  const b = $('hmFishMute');
  b.textContent = muted ? '🔇' : '🔊';
  b.setAttribute('aria-pressed', String(!muted));
  b.title = muted ? '点击开启木鱼音效' : '点击静音';
}

/* ============ 配置（引导 / 重新出现策略） ============ */
async function loadConfig() {
  try {
    const r = await fetch('https://api.kuhai.de5.net/api/desktop-config', { cache: 'no-store' });
    const d = await r.json();
    if (d && d.config) {
      Object.assign(state.cfg, d.config);
      window.DK_DESKTOP_CFG = state.cfg;
      window.dispatchEvent(new CustomEvent('dk-config', { detail: state.cfg }));
      applyReinject();
    }
  } catch { window.DK_DESKTOP_CFG = state.cfg; }
}
function applyReinject() {
  if (!state.cfg.reinjectEnabled) return;
  const m = LS.get('dk_hidden_items_v1', {});
  if (!m || typeof m !== 'object') return;
  const due = Math.max(1, Number(state.cfg.reinjectDays) || 7) * 86400000;
  const page0 = desktop.pages[0];
  let changed = false;
  for (const u of Object.keys(m)) {
    if (Date.now() - Number(m[u] || 0) <= due) continue;
    delete m[u];
    changed = true;
    const app = u === INJECTED_ACCEL.u ? INJECTED_ACCEL : u === INJECTED_EXTERNAL.u ? INJECTED_EXTERNAL : null;
    if (app && !page0.icons.some((ic) => ic.t === 'app' && ic.u === u)) page0.icons.unshift(appOf(app, { injected: true }));
  }
  if (changed) { LS.set('dk_hidden_items_v1', m); saveState(); renderPager(); }
}

/* ============ PWA 安装 ============ */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});
function showInstallAsk() {
  const ask = $('hmInstAsk');
  $('hmInstText').textContent = deferredPrompt
    ? '点「立即安装」，把口嗨桌面装到手机主屏，像软件一样全屏打开。'
    : '在浏览器菜单里选「添加到主屏幕」或「安装应用」，开屏就是你的软件桌面。';
  ask.hidden = false;
}
async function doInstall() {
  $('hmInstAsk').hidden = true;
  if (deferredPrompt) {
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch { /* ignore */ }
    deferredPrompt = null;
  } else {
    toast('请用浏览器菜单「添加到主屏幕」安装');
  }
}

/* ============ 绑定事件 ============ */
function bind() {
  $('hmEditBtn').addEventListener('click', () => toggleEdit());
  $('hmEditDone').addEventListener('click', () => toggleEdit(false));
  $('hmEditBar').addEventListener('click', (e) => { if (e.target === $('hmEditBar')) toggleEdit(false); });

  $('hmMenuBtn').addEventListener('click', () => {
    showSheet('口嗨桌面', [
      { label: '🎨 桌面设置（壁纸 / 深浅色 / 小组件）', fn: () => { if (window.DK && window.DK.openSettings) window.DK.openSettings(); } },
      { label: '＋ 添加图标', fn: () => openAddModal() },
      { label: '恢复默认桌面', fn: () => { LS.del(STATE_KEY); LS.del('dk_hidden_items_v1'); desktop = buildDefaultState(); saveState(); currentPage = 0; renderPager(); toast('已恢复默认桌面'); } },
      { label: '整理桌面（排序 / 合并 / 删除）', fn: () => toggleEdit(true) },
      { label: '安装到主屏', fn: showInstallAsk },
      { label: '旧版桌面（电脑风格）', fn: () => { location.href = '/desktop'; } },
      { label: '工作台', fn: () => { location.href = '/workbench'; } },
    ]);
  });

  // 添加图标
  const openAddModal = () => { $('hmAddMask').hidden = false; $('hmAddModal').hidden = false; $('hmAddMsg').textContent = ''; $('hmAddName').focus(); };
  window.__hmOpenAdd = openAddModal;
  $('hmAddBtn').addEventListener('click', () => openAddModal());
  $('hmAddCancel').addEventListener('click', () => { $('hmAddMask').hidden = true; $('hmAddModal').hidden = true; });
  $('hmAddMask').addEventListener('click', () => { $('hmAddMask').hidden = true; $('hmAddModal').hidden = true; });
  $('hmAddSave').addEventListener('click', () => {
    const name = $('hmAddName').value.trim().slice(0, 12);
    const raw = $('hmAddUrl').value.trim();
    if (!name) { $('hmAddMsg').textContent = '请填名称'; return; }
    let u, ext = false;
    if (raw.startsWith('/')) u = raw;
    else {
      try { const url = new URL(raw); if (!/^https?:$/.test(url.protocol)) throw 0; u = url.href; ext = true; }
      catch { $('hmAddMsg').textContent = '网址格式不正确（http/https 或站内 / 开头路径）'; return; }
    }
    const app = appOf({ n: name, u, e: name.slice(0, 1), domain: ext ? new URL(u).hostname : undefined, c1: '#8f7be8', c2: '#5b4ea8' }, { ext });
    addAppToPage(currentPage, app);
    saveState(); renderPager();
    $('hmAddMask').hidden = true; $('hmAddModal').hidden = true;
    $('hmAddName').value = ''; $('hmAddUrl').value = '';
    toast('已添加「' + name + '」');
  });

  // 恢复默认（编辑条）
  $('hmResetBtn').addEventListener('click', () => {
    if (!window.confirm('恢复默认桌面？自定义的排序、文件夹和添加的图标会被清空。')) return;
    LS.del(STATE_KEY); LS.del('dk_hidden_items_v1');
    desktop = buildDefaultState(); saveState(); currentPage = 0; renderPager(); toggleEdit(false); toast('已恢复默认桌面');
  });

  // 文件夹浮层
  $('hmFolderBack').addEventListener('click', closeFolder);
  $('hmFolderMask').addEventListener('click', closeFolder);

  // 菜单遮罩
  $('hmSheetMask').addEventListener('click', hideSheet);

  // 拖拽：在 pager 上代理 pointerdown
  $('hmPager').addEventListener('pointerdown', onDragDown);
  // 触摸快速滑动时：阻止拖动中的页面滚动
  window.addEventListener('touchmove', (e) => {
    if (drag && drag.active && e.cancelable) e.preventDefault();
  }, { passive: false });

  // 搜索
  $('hmSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('hmSearchInput').value.trim();
    if (!q) return;
    if (/^(https?:\/\/|\/)/i.test(q)) { window.open(q, q.startsWith('/') ? '_self' : '_blank', q.startsWith('/') ? undefined : 'noopener'); return; }
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q) && !/\s/.test(q)) { window.open('https://' + q, '_blank', 'noopener'); return; }
    window.open('https://www.bing.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
    toast('已在 Bing 打开搜索');
  });
  $('hmAiAskBtn').addEventListener('click', () => {
    showSheet('选择一个 AI 助手', [
      { label: '🫘 豆包', fn: () => window.open('https://www.doubao.com/chat/', '_blank', 'noopener') },
      { label: '💠 元宝', fn: () => window.open('https://yuanbao.tencent.com', '_blank', 'noopener') },
      { label: '🌀 通义千问', fn: () => window.open('https://chat.qwen.ai', '_blank', 'noopener') },
      { label: '🐳 DeepSeek', fn: () => window.open('https://chat.deepseek.com', '_blank', 'noopener') },
      { label: '🌙 Kimi', fn: () => window.open('https://kimi.moonshot.cn', '_blank', 'noopener') },
    ]);
  });

  // 安装
  $('hmInstallBtn').addEventListener('click', showInstallAsk);
  $('hmInstClose').addEventListener('click', () => { $('hmInstAsk').hidden = true; });
  $('hmInstLater').addEventListener('click', () => { $('hmInstAsk').hidden = true; });
  $('hmInstOk').addEventListener('click', doInstall);

  // 小组件绑定
  $('hmCity').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__auto') { LS.set('dk_city_v2', '__auto'); try { localStorage.removeItem('dk_geo_v1'); } catch { /* ignore */ } }
    else LS.set('dk_city_v2', v);
    loadWeather();
  });
  $('hmHotPlatform').addEventListener('change', (e) => { LS.set('dk_hot_platform_v2', e.target.value); loadHot(); });
  $('hmCountTarget').addEventListener('change', (e) => { LS.set('dk_count_v2', e.target.value); renderCount(); });
  $('hmFishBtn').addEventListener('click', () => {
    const n = LS.get('dk_fish_v2', 0) + 1;
    LS.set('dk_fish_v2', n);
    renderFish();
    playFishSound();
    const b = $('hmFishBtn');
    b.classList.add('hm-hit');
    setTimeout(() => b.classList.remove('hm-hit'), 160);
  });
  $('hmFishMute').addEventListener('click', () => {
    const muted = !LS.get('dk_fish_mute_v1', false);
    LS.set('dk_fish_mute_v1', muted);
    renderFish();
    if (!muted) playFishSound();
  });
  $('hmSinceInput').addEventListener('change', (e) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    LS.set('dk_since_v2', e.target.value);
    renderSince();
    toast('纪念日已保存');
  });

  // Esc 关闭浮层
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('hmFolderView').hidden) closeFolder();
    if (!$('hmSheet').hidden) hideSheet();
    $('hmAddMask').hidden = true; $('hmAddModal').hidden = true;
    $('hmInstAsk').hidden = true;
    if (document.body.classList.contains('hm-editing')) toggleEdit(false);
  });
  // 左右方向键翻页
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if (!$('hmFolderView').hidden || !$('hmSheet').hidden || !$('hmAddModal').hidden) return;
    if (e.key === 'ArrowLeft') gotoPage(currentPage - 1);
    if (e.key === 'ArrowRight') gotoPage(currentPage + 1);
  });
  window.addEventListener('resize', () => {
    const pager = $('hmPager');
    pager.scrollLeft = currentPage * (pager.clientWidth || 1);
  });
  // 页面重新可见时刷新天气时间敏感信息
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderCount(); renderTopTime(); } });
}

/* ============ 启动 ============ */
function boot() {
  window.DK = { toast, LS, openItem: openApp };
  renderPager();
  renderDock();
  renderTopTime();
  renderCalendar();
  renderCount();
  renderSince();
  renderFish();
  bind();
  loadHot();
  loadWeather();
  loadConfig();
  setInterval(renderTopTime, 15000);
  setInterval(renderCount, 1000);
  setInterval(renderCalendar, 60000);
  setInterval(() => { if ($('hmHotList').textContent.includes('暂时无法获取')) loadHot(); }, 120000);
}
boot();
