/* ============================================================
   desktop.js — 口嗨桌面（个人起始页 / 个人 OS），仅 /desktop 引用。
   原生 ES module，无框架、无外部字体图片 CDN、不改 common.js。
   真实数据：热搜 / 天气 / 站点图标一律经后端白名单代理 /api/proxy。
   重做于 2026-12-17（desktop-os-v2）。
   ============================================================ */

import { L, X, RESTORED_GROUPS, AI, FOLDERS, RECOMMEND, FOLDER_GROUPS } from './desktop-data.js?v=20270101a';

const PROXY = 'https://api.kuhai.de5.net/api/proxy';
const proxyUrl = (u) => PROXY + '?target=' + encodeURIComponent(u);
const $ = (id) => document.getElementById(id);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 隐私模式忽略 */ } },
};


/* ---------- 图标：外站真实 favicon 优先，失败回退本地彩色徽章 ---------- */
function makeIcon(item, cls) {
  const el = document.createElement('span');
  el.className = cls || 'dk-ic';
  el.style.setProperty('--i1', item.c1 || '#8b7be0');
  el.style.setProperty('--i2', item.c2 || '#5b4ea8');
  const fb = item.e || (item.n || '•').slice(0, 1);
  el.textContent = fb;
  if (item.domain) {
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    /* 首字常驻，favicon 加载成功才盖上去；失败或挂起都保留文字，不再出现深色空块 */
    img.className = 'dk-favicon';
    img.addEventListener('load', () => { img.classList.add('dk-favicon-on'); el.title = item.n; }, { once: true });
    img.addEventListener('error', () => { img.remove(); }, { once: true });
    img.src = proxyUrl('https://favicon.im/' + item.domain);
    el.appendChild(img);
    el.title = item.n;
  }
  return el;
}

function toast(msg) {
  const t = $('dkToast');
  t.textContent = msg;
  t.classList.add('dk-show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('dk-show'), 1600);
}

function remember(item) {
  const list = LS.get('dk_recent_v2', []);
  const next = [item, ...list.filter((x) => x.u !== item.u)].slice(0, 8);
  LS.set('dk_recent_v2', next);
  renderDock();
}

function openItem(item, ev) {
  remember(item);
  if (item.ext) {
    if (ev) ev.preventDefault();
    window.open(item.u, '_blank', 'noopener');
  }
}

function appLink(item) {
  const a = document.createElement('a');
  a.className = 'dk-app';
  a.dataset.sortKey = item.u;
  a.href = item.u;
  if (item.ext) { a.target = '_blank'; a.rel = 'noopener'; }
  a.appendChild(makeIcon(item));
  const n = document.createElement('span');
  /* 用独立类名，避免与菜单栏 .dk-app-name 撞车（手机端菜单栏规则会 display:none） */
  n.className = 'dk-link-name';
  n.textContent = item.n;
  a.appendChild(n);
  const s = document.createElement('span');
  s.className = 'dk-app-ext';
  s.textContent = item.ext ? '外链 ↗' : '站内';
  a.appendChild(s);
  a.addEventListener('click', (ev) => openItem(item, ev));
  return a;
}

function dockIcon(item) {
  const a = document.createElement('a');
  a.className = 'dk-dock-ic';
  a.href = item.u;
  a.title = item.n;
  if (item.ext) { a.target = '_blank'; a.rel = 'noopener'; }
  a.style.setProperty('--i1', item.c1 || '#8b7be0');
  a.style.setProperty('--i2', item.c2 || '#5b4ea8');
  const fb = item.e || (item.n || '•').slice(0, 1);
  a.textContent = fb;
  if (item.domain) {
    const img = document.createElement('img');
    img.alt = item.n;
    img.loading = 'lazy';
    img.className = 'dk-favicon';
    img.addEventListener('load', () => img.classList.add('dk-favicon-on'), { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = proxyUrl('https://favicon.im/' + item.domain);
    a.appendChild(img);
  }
  a.addEventListener('click', (ev) => openItem(item, ev));
  return a;
}

/* ---------- 文件夹网格 / 抽屉 ---------- */
/* 展示层适度拆散：原始 FOLDERS 不动，把 25 个原始分组整理成 16 组（核心/街机、阅读/漫画分别拆开），
   每页 16 格（4 列 × 4 行）一页正好排满 16 组；「添加图标」放在网格下方。 */
/* ---------- 口嗨桌面：默认软件 / 我喜欢的 / 可删除 / 合并文件夹 ---------- */
const HIDDEN_FOLDER_KEY = 'dk_hidden_v1';   // { 文件夹id: 删除时间戳 }
const MERGED_KEY = 'dk_merged_v1';          // { 被合并文件夹id: 目标文件夹id }
const HIDDEN_ITEM_KEY = 'dk_hidden_items_v1'; // { 入口url: 删除时间戳 }（默认注入软件可移除）
const FAV_KEY = 'dk_fav_v1';
const DEFAULT_APPS = [
  { n: '口嗨阅读器', u: '/download/', e: '📖', c1: '#8f7be8', c2: '#5b4ea8' },
  { n: '口嗨加速器', u: '/accelerator', e: '⚡', c1: '#f2a65a', c2: '#d9782d', injected: true },
  { n: '外网', u: '/external', e: '🌐', c1: '#5fb3d1', c2: '#2d7f9e', injected: true },
  { n: '口嗨论坛', u: '/forum', e: '💬', c1: '#8d9bb8', c2: '#515f80' },
  { n: '口嗨音乐', u: '/music', e: '🎵', c1: '#e58bb5', c2: '#b8507e' },
  { n: '口嗨工具箱', u: '/tools', e: '🧰', c1: '#6fa9a0', c2: '#2e6b62' },
];
const FAV_DEFAULTS = [
  { n: '口嗨论坛', u: '/forum', e: '💬', c1: '#8d9bb8', c2: '#515f80', ext: undefined },
  { n: '口嗨音乐', u: '/music', e: '🎵', c1: '#e58bb5', c2: '#b8507e' },
  { n: '口嗨工具箱', u: '/tools', e: '🧰', c1: '#6fa9a0', c2: '#2e6b62' },
];
let DK_DESKTOP_CFG = { guideEnabled: true, usageThresholdMin: 30, recommendBanner: 1, recommendModal: 1, recommendGuide: 1, reinjectEnabled: false, reinjectDays: 7 };
function injectedHiddenMap() {
  const m = LS.get(HIDDEN_ITEM_KEY, {});
  if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
  /* 运营开启「重新出现」且超过天数：到期自动清除隐藏记录 */
  const due = DK_DESKTOP_CFG.reinjectEnabled ? DK_DESKTOP_CFG.reinjectDays * 86400000 : 0;
  let changed = false;
  if (due > 0) for (const k of Object.keys(m)) { if (Date.now() - Number(m[k] || 0) > due) { delete m[k]; changed = true; } }
  if (changed) LS.set(HIDDEN_ITEM_KEY, m);
  return m;
}
function hiddenFolders() {
  const m = LS.get(HIDDEN_FOLDER_KEY, {});
  const out = (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
  /* 运营开启「重新出现」后，被删除的默认软件文件夹到期恢复，位置回到首页 */
  if (DK_DESKTOP_CFG.reinjectEnabled && out.defaults && Date.now() - Number(out.defaults || 0) > DK_DESKTOP_CFG.reinjectDays * 86400000) {
    delete out.defaults;
    LS.set(HIDDEN_FOLDER_KEY, out);
  }
  return out;
}
function defaultApps() { const hid = injectedHiddenMap(); return DEFAULT_APPS.filter((it) => !(it.injected && hid[it.u])); }
function favItems() {
  const v = LS.get(FAV_KEY, null);
  return Array.isArray(v) ? v : FAV_DEFAULTS.slice();
}
function allFolders() {
  const map = new Map(FOLDERS.map((f) => [f.id, f]));
  const hidden = hiddenFolders();
  const list = FOLDER_GROUPS.map((g) => ({
    id: g.id, name: g.name,
    tint: (map.get(g.ids[0]) && map.get(g.ids[0]).tint) || ['#7b8fd0', '#3f528f'],
    items: g.ids.flatMap((id) => (map.get(id) && map.get(id).items) || []),
  }));
  /* 默认软件（靠前位置）与「我喜欢的」（后页顶部）：都可移除，可由后台配置重新出现 */
  if (!hidden.defaults) list.unshift({ id: 'defaults', name: '默认软件', special: true, tint: ['#7f6ee0', '#4f41a8'], items: defaultApps() });
  const custom = LS.get('dk_custom_v2', []);
  if (custom.length) list.push({ id: 'custom', name: '我的添加', special: true, tint: ['#6fa9a0', '#2e6b62'], items: custom });
  if (!hidden.myfav) list.push({ id: 'myfav', name: '我喜欢的', special: true, tint: ['#f0a5b8', '#c95f86'], items: favItems() });
  /* 恢复资源：抽屉内按原栏目分组展示（150 条），不占额外文件夹格 */
  const restored = list.find((x) => x.id === 'restored');
  if (restored) {
    restored.items = RESTORED_GROUPS.flatMap((g) => g.items);
    restored.subgroups = RESTORED_GROUPS.map((g) => ({ name: g.name.replace(' · 恢复', ''), items: g.items }));
  }
  /* 合并文件夹：被拖到一起的文件夹，入口并入目标文件夹 */
  const merged = LS.get(MERGED_KEY, {});
  if (merged && typeof merged === 'object' && !Array.isArray(merged)) {
    for (const src of Object.keys(merged)) {
      const tgt = list.find((x) => x.id === merged[src]);
      const from = list.find((x) => x.id === src);
      if (!tgt || !from) continue;
      const seen = new Set(tgt.items.map((it) => it.u));
      tgt.items = tgt.items.concat(from.items.filter((it) => !seen.has(it.u)));
      const idx = list.indexOf(from);
      if (idx >= 0) list.splice(idx, 1);
    }
  }
  /* 用户自定义排列：文件夹组顺序（dk_folder_order_v2）与抽屉内图标顺序（dk_item_order_v2） */
  for (const f of list) { if (!f.subgroups) f.items = applyItemOrder(f.items, f.id); }
  const ordered = applyFolderOrder(list);
  /* 新增的「默认软件」固定靠前、「我喜欢的」固定后页顶部（用户没手动排过它们时） */
  const saved = savedFolderIds();
  if (!saved.includes('defaults')) {
    const i = ordered.findIndex((f) => f.id === 'defaults');
    if (i > 0) ordered.unshift(ordered.splice(i, 1)[0]);
  }
  if (!saved.includes('myfav')) {
    const i = ordered.findIndex((f) => f.id === 'myfav');
    if (i >= 0) {
      const fav = ordered.splice(i, 1)[0];
      const ri = ordered.findIndex((f) => f.id === 'restored');
      if (ri >= 0) ordered.splice(ri, 0, fav); // 放在后页顶部
      else ordered.push(fav);
    }
  }
  return ordered;
}

/* ---------- 自定义排列：像手机桌面一样按住拖动换位，数据只存本机 ---------- */
const FOLDER_ORDER_KEY = 'dk_folder_order_v2';
const ITEM_ORDER_KEY = 'dk_item_order_v2';
let CURRENT_DRAWER = null;
let folderSort = null;
function savedFolderIds() {
  const v = LS.get(FOLDER_ORDER_KEY, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
}
function savedItemOrder() {
  const v = LS.get(ITEM_ORDER_KEY, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}
function applyItemOrder(items, folderId) {
  const ids = savedItemOrder()[folderId];
  if (!Array.isArray(ids) || !ids.length) return items;
  const rank = new Map(ids.map((u, i) => [u, i]));
  const big = ids.length;
  return items.map((it, i) => ({ it, r: rank.has(it.u) ? rank.get(it.u) : big + i }))
    .sort((a, b) => a.r - b.r).map((x) => x.it);
}
function applyFolderOrder(list) {
  const ids = savedFolderIds();
  if (!ids.length) return list;
  const rank = new Map(ids.map((id, i) => [id, i]));
  const big = ids.length;
  return list.map((f, i) => ({ f, r: rank.has(f.id) ? rank.get(f.id) : big + i }))
    .sort((a, b) => a.r - b.r).map((x) => x.f);
}
function hasCustomOrder() {
  if (savedFolderIds().length) return true;
  return Object.values(savedItemOrder()).some((v) => Array.isArray(v) && v.length);
}
function updateOrderUi() {
  const btn = $('dkResetOrder');
  if (btn) btn.hidden = !hasCustomOrder();
}
function saveFolderOrderDom() {
  const ids = folderEntries().map((e) => e.f.id);
  const domIds = [...$('dkFolderGrid').querySelectorAll('.dk-folder')].map((n) => n.dataset.sortKey).filter(Boolean);
  const start = FOLDER_PAGE.idx * FOLDER_PAGE.size;
  for (let i = 0; i < domIds.length; i++) ids[start + i] = domIds[i];
  LS.set(FOLDER_ORDER_KEY, ids);
  updateOrderUi();
}
function saveDrawerOrderDom(folderId) {
  const domKeys = [...$('dkDrawerGrid').querySelectorAll('.dk-app')].map((n) => n.dataset.sortKey).filter(Boolean);
  const map = savedItemOrder();
  map[folderId] = domKeys;
  LS.set(ITEM_ORDER_KEY, map);
  updateOrderUi();
}

/* 通用指针拖拽排序：鼠标按住移动即开始；触摸需长按 320ms 激活（与滑动翻页/滚动错开）
   拖动时克隆一个浮层跟随指针，原格留半透明占位；经过的格子用 FLIP 平滑让位 */
function makeSortable(container, opts) {
  const state = { pending: null, drag: null, timer: 0, raf: 0, lastX: 0, lastY: 0, suppressClick: false, supTimer: 0, scroller: null };
  const LONG_PRESS = 320;
  const keyOf = (el) => el.dataset.sortKey || '';
  const items = () => [...container.querySelectorAll(opts.itemSelector)];
  const clearPending = () => { clearTimeout(state.timer); state.pending = null; };

  function onDown(e) {
    if (state.drag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if (opts.canSort && !opts.canSort()) return;
    const item = e.target.closest ? e.target.closest(opts.itemSelector) : null;
    if (!item || !container.contains(item)) return;
    clearPending();
    state.lastX = e.clientX; state.lastY = e.clientY;
    state.pending = { item, pointerId: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType };
    if (e.pointerType !== 'mouse') {
      state.timer = setTimeout(() => {
        if (state.pending) beginDrag(state.pending, state.lastX, state.lastY);
      }, LONG_PRESS);
    }
  }
  function onMove(e) {
    if (state.drag) {
      if (e.pointerId !== state.drag.pointerId) return;
      state.lastX = e.clientX; state.lastY = e.clientY;
      return;
    }
    const p = state.pending;
    if (!p || e.pointerId !== p.pointerId) return;
    state.lastX = e.clientX; state.lastY = e.clientY;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 6) return;
    if (p.type === 'mouse') {
      clearTimeout(state.timer);
      beginDrag(p, e.clientX, e.clientY);
    } else {
      clearPending(); // 触摸：先移动说明是滚动或翻页，取消长按
    }
  }
  function onUp(e) {
    if (state.drag) {
      if (e.pointerId === state.drag.pointerId) endDrag();
      return;
    }
    if (state.pending && e.pointerId === state.pending.pointerId) clearPending();
  }
  function findScroller(el) {
    let n = el.parentElement;
    while (n && n !== document.body && n !== document.documentElement) {
      const oy = getComputedStyle(n).overflowY;
      if (/(auto|scroll)/.test(oy) && n.scrollHeight > n.clientHeight + 2) return n;
      n = n.parentElement;
    }
    return null;
  }
  function placeGhost(x, y) {
    const d = state.drag;
    if (!d) return;
    d.ghost.style.transform = 'translate3d(' + (x - d.offX) + 'px,' + (y - d.offY) + 'px,0)';
  }
  function autoScroll(y) {
    const sc = state.scroller;
    if (!sc) return;
    const r = sc.getBoundingClientRect(), pad = 46;
    if (y < r.top + pad) sc.scrollTop -= Math.min(12, Math.ceil((r.top + pad - y) / 4));
    else if (y > r.bottom - pad) sc.scrollTop += Math.min(12, Math.ceil((y - (r.bottom - pad)) / 4));
  }
  function reorderAt(x, y) {
    const d = state.drag;
    const under = document.elementFromPoint(x, y);
    const target = under && under.closest ? under.closest(opts.itemSelector) : null;
    if (!target || target === d.item || !container.contains(target)) return;
    const list = items();
    const from = list.indexOf(d.item), to = list.indexOf(target);
    if (opts.onMerge && from >= 0 && to >= 0 && from !== to) {
      if (d.hoverTarget !== target) { d.hoverTarget = target; d.hoverAt = performance.now(); }
      else if (performance.now() - d.hoverAt > 650 && !d.merging) {
        d.merging = true;
        opts.onMerge(keyOf(d.item), keyOf(target));
        endDrag();
        return;
      }
    } else { d.hoverTarget = null; }
    if (from < 0 || to < 0 || from === to) return;
    const before = new Map(list.map((n) => [n, n.getBoundingClientRect()]));
    if (from < to) container.insertBefore(d.item, target.nextSibling);
    else container.insertBefore(d.item, target);
    d.moved = true;
    /* FLIP：其他格子从旧位置平滑滑到新槽位 */
    for (const n of items()) {
      if (n === d.item) continue;
      const b = before.get(n); if (!b) continue;
      const a = n.getBoundingClientRect();
      const dx = b.left - a.left, dy = b.top - a.top;
      if (!dx && !dy) continue;
      try {
        n.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'translate(0,0)' }], { duration: 180, easing: 'ease-out' });
      } catch { /* 老浏览器直接换位 */ }
    }
  }
  function tick() {
    if (!state.drag) return;
    placeGhost(state.lastX, state.lastY);
    autoScroll(state.lastY);
    reorderAt(state.lastX, state.lastY);
    state.raf = requestAnimationFrame(tick);
  }
  function beginDrag(p, cx, cy) {
    const item = p.item;
    const rect = item.getBoundingClientRect();
    state.pending = null;
    if (!rect.width || !rect.height) return;
    const ghost = item.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    ghost.querySelectorAll('img').forEach((img) => { img.draggable = false; });
    ghost.classList.add('dk-drag-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = rect.width + 'px';
    ghost.style.height = rect.height + 'px';
    document.body.appendChild(ghost);
    state.drag = {
      item, ghost, pointerId: p.pointerId,
      offX: cx - rect.left, offY: cy - rect.top,
      moved: false, startOrder: items().map(keyOf).join('|'),
    };
    state.scroller = findScroller(item);
    state.lastX = cx; state.lastY = cy;
    item.classList.add('dk-drag-src');
    container.classList.add('dk-sorting');
    document.body.classList.add('dk-drag-lock');
    placeGhost(cx, cy);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* 忽略 */ }
    state.raf = requestAnimationFrame(tick);
  }
  function endDrag() {
    const d = state.drag;
    if (!d) return;
    state.drag = null;
    cancelAnimationFrame(state.raf);
    /* 浮层落回原槽位（现已换到新位置）并淡出 */
    const rect = d.item.getBoundingClientRect();
    const g = d.ghost;
    g.style.transition = 'transform 160ms ease, opacity 160ms ease';
    g.style.transform = 'translate3d(' + rect.left + 'px,' + rect.top + 'px,0)';
    g.style.opacity = '0';
    setTimeout(() => g.remove(), 220);
    d.item.classList.remove('dk-drag-src');
    container.classList.remove('dk-sorting');
    document.body.classList.remove('dk-drag-lock');
    /* 拖完不放行这次 click，避免松手时误开抽屉/误跳转；350ms 后自动恢复 */
    state.suppressClick = true;
    clearTimeout(state.supTimer);
    state.supTimer = setTimeout(() => { state.suppressClick = false; }, 350);
    const changed = d.moved && items().map(keyOf).join('|') !== d.startOrder;
    if (changed && opts.onReorder) opts.onReorder();
  }
  function onTouchMove(e) { if (state.drag && e.cancelable) e.preventDefault(); }
  function onClick(e) {
    if (!state.suppressClick) return;
    state.suppressClick = false;
    clearTimeout(state.supTimer);
    e.preventDefault();
    e.stopPropagation();
  }
  function onCtx(e) { if (state.drag || state.pending) e.preventDefault(); }
  function onDragStart(e) { if (e.target.closest && e.target.closest(opts.itemSelector)) e.preventDefault(); }
  function onBlur() { if (state.drag) endDrag(); clearPending(); }

  container.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  container.addEventListener('click', onClick, true);
  container.addEventListener('contextmenu', onCtx);
  container.addEventListener('dragstart', onDragStart);
  /* 触摸翻页判断用：仅在“正在拖动 / 刚拖完防误触”时避开滑动（普通按住未移动不算） */
  return { isBusy: () => !!(state.drag || state.suppressClick) };
}

/* ---------- 文件夹翻页：4 列 × 4 行，每页 16 格，共 1 页（16 组正好排满） ---------- */
const FOLDER_PAGE = { idx: 0, size: 16 };
function folderEntries() {
  return allFolders().map((f) => ({ type: 'folder', f }));
}
function folderPageCount() { return Math.max(1, Math.ceil(folderEntries().length / FOLDER_PAGE.size)); }
function renderPager() {
  const nav = $('dkPager'), total = folderPageCount();
  if (!nav) return;
  nav.hidden = total <= 1;
  const dots = $('dkPageDots');
  dots.textContent = '';
  for (let i = 0; i < total; i++) {
    const d = document.createElement('button');
    d.className = 'dk-page-dot'; d.type = 'button';
    d.setAttribute('aria-label', '第 ' + (i + 1) + ' 页');
    d.setAttribute('aria-current', String(i === FOLDER_PAGE.idx));
    d.addEventListener('click', () => setFolderPage(i));
    dots.appendChild(d);
  }
  $('dkPagePrev').disabled = FOLDER_PAGE.idx === 0;
  $('dkPageNext').disabled = FOLDER_PAGE.idx >= total - 1;
  $('dkPageHint').textContent = '第 ' + (FOLDER_PAGE.idx + 1) + ' / ' + total + ' 页';
}
function setFolderPage(i) {
  const total = folderPageCount();
  const next = Math.max(0, Math.min(total - 1, i));
  if (next === FOLDER_PAGE.idx) return;
  FOLDER_PAGE.idx = next;
  renderFolders();
}
function renderFolders() {
  const total = folderPageCount();
  if (FOLDER_PAGE.idx > total - 1) FOLDER_PAGE.idx = total - 1;
  const grid = $('dkFolderGrid');
  grid.textContent = '';
  const list = folderEntries().slice(FOLDER_PAGE.idx * FOLDER_PAGE.size, (FOLDER_PAGE.idx + 1) * FOLDER_PAGE.size);
  for (const entry of list) {
    const wrap = document.createElement('div');
    wrap.className = 'dk-folder';
    wrap.dataset.sortKey = entry.f.id;
    const box = document.createElement('button');
    box.className = 'dk-folder-box';
    box.type = 'button';
    const f = entry.f;
    box.setAttribute('aria-label', f.name + '，' + f.items.length + ' 个入口');
    for (const item of f.items.slice(0, 4)) box.appendChild(makeIcon(item));
    /* 每次打开都按最新顺序取文件夹，拖动图标后重开抽屉立即生效（闭包里的 f 是旧顺序） */
    box.addEventListener('click', () => openDrawer(allFolders().find((x) => x.id === f.id) || f));
    const name = document.createElement('span');
    name.className = 'dk-folder-name';
    name.textContent = f.name;
    wrap.appendChild(box);
    wrap.appendChild(name);
    if (f.special) {
      const del = document.createElement('button');
      del.className = 'dk-folder-del';
      del.type = 'button';
      del.setAttribute('aria-label', '移除文件夹 ' + f.name);
      del.title = '从桌面移除「' + f.name + '」';
      del.textContent = '×';
      del.addEventListener('click', (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (!window.confirm('从桌面移除「' + f.name + '」？')) return;
        const m = hiddenFolders(); m[f.id] = Date.now(); LS.set(HIDDEN_FOLDER_KEY, m);
        FOLDER_PAGE.idx = 0; renderFolders();
        toast('已移除「' + f.name + '」');
      });
      wrap.appendChild(del);
    }
    grid.appendChild(wrap);
  }
  renderPager();
  updateOrderUi();
}

function drawerCell(item, folder) {
  const wrap = document.createElement('div');
  wrap.className = 'dk-app-wrap';
  wrap.appendChild(appLink(item));
  const favs = favItems();
  const inFav = favs.some((x) => x.u === item.u);
  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'dk-favbtn' + (inFav ? ' dk-favbtn-on' : '');
  star.title = inFav ? '从「我喜欢的」移除' : '加入「我喜欢的」';
  star.setAttribute('aria-label', star.title);
  star.textContent = inFav ? '★' : '☆';
  star.addEventListener('click', (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    let list = favItems();
    if (list.some((x) => x.u === item.u)) list = list.filter((x) => x.u !== item.u);
    else list = list.concat([{ n: item.n, u: item.u, e: item.e, domain: item.domain, c1: item.c1, c2: item.c2, ext: item.ext }]);
    LS.set(FAV_KEY, list);
    star.classList.toggle('dk-favbtn-on', inFav ? false : true);
    star.textContent = star.classList.contains('dk-favbtn-on') ? '★' : '☆';
    star.title = star.classList.contains('dk-favbtn-on') ? '从「我喜欢的」移除' : '加入「我喜欢的」';
    toast(star.classList.contains('dk-favbtn-on') ? '已加入「我喜欢的」' : '已从「我喜欢的」移除');
    if (folder && folder.id === 'myfav') { const cur = allFolders().find((x) => x.id === 'myfav'); if (cur) openDrawer(cur); }
  });
  wrap.appendChild(star);
  if (item.injected) {
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'dk-app-del';
    del.title = '从桌面移除';
    del.setAttribute('aria-label', '从桌面移除 ' + item.n);
    del.textContent = '×';
    del.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      if (!window.confirm('从桌面移除「' + item.n + '」？')) return;
      const m = injectedHiddenMap(); m[item.u] = Date.now(); LS.set(HIDDEN_ITEM_KEY, m);
      const cur = allFolders().find((x) => x.id === 'defaults');
      if (cur) openDrawer(cur); else closeDrawer();
      renderFolders();
      toast('已移除「' + item.n + '」');
    });
    wrap.appendChild(del);
  }
  return wrap;
}
function openDrawer(f) {
  CURRENT_DRAWER = f;
  $('dkDrawerTitle').textContent = f.name + ' · ' + f.items.length + ' 个入口';
  const tip = $('dkDrawerTip');
  if (tip) tip.textContent = f.subgroups ? '点击图标打开（外链新窗口）' : '点击打开 · 按住拖动可调整顺序';
  const g = $('dkDrawerGrid');
  g.textContent = '';
  if (f.subgroups && f.subgroups.length) {
    /* 恢复资源：按原栏目分组渲染，组内每格仍是一行链接入口 */
    g.style.gridTemplateColumns = '1fr';
    for (const sg of f.subgroups) {
      const box = document.createElement('div');
      box.className = 'dk-restore-group';
      const hd = document.createElement('div');
      hd.className = 'dk-restore-hd';
      hd.textContent = sg.name + ' · ' + sg.items.length;
      const grid = document.createElement('div');
      grid.className = 'dk-drawer-grid dk-restore-grid';
      for (const item of sg.items) grid.appendChild(appLink(item));
      box.append(hd, grid);
      g.appendChild(box);
    }
  } else {
    g.style.gridTemplateColumns = '';
    for (const item of f.items) g.appendChild(drawerCell(item, f));
  }
  $('dkMask').hidden = false;
  $('dkDrawer').hidden = false;
}
function closeDrawer() { CURRENT_DRAWER = null; $('dkMask').hidden = true; $('dkDrawer').hidden = true; }

function renderDock() {
  const recent = $('dkRecent');
  recent.textContent = '';
  const list = LS.get('dk_recent_v2', []);
  if (!list.length) {
    const s = document.createElement('span');
    s.className = 'dk-dock-empty';
    s.textContent = '点几个图标试试';
    recent.appendChild(s);
  } else for (const item of list.slice(0, 6)) recent.appendChild(dockIcon(item));
  const rec = $('dkRecommend');
  rec.textContent = '';
  for (const item of RECOMMEND) rec.appendChild(dockIcon(item));
}

/* ---------- 真实数据：热搜 ---------- */
const HOT_LABEL = { weibo: '微博热搜', zhihu: '知乎热榜', douyin: '抖音热榜', baidu: '百度热搜', bilibili: 'B站热门', toutiao: '今日头条' };

async function getJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000); // 上游慢时降级，不无限等待
  try {
    const r = await fetch(proxyUrl(url), { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) throw new Error('proxy ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

function fmtUpdate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const b = new Date(d.getTime() + 8 * 3600000); // 接口 update_time 为 UTC，转北京时间展示
  const p = (n) => String(n).padStart(2, '0');
  return `${p(b.getUTCMonth() + 1)}-${p(b.getUTCDate())} ${p(b.getUTCHours())}:${p(b.getUTCMinutes())}`;
}

function renderHot(data, label, cached) {
  const list = (data && Array.isArray(data.list)) ? data.list.slice(0, 8) : [];
  const ol = $('dkHotList');
  ol.textContent = '';
  if (!list.length) throw new Error('empty hot list');
  list.forEach((it, i) => {
    const li = document.createElement('li');
    const num = document.createElement('span');
    num.className = 'dk-hot-num';
    num.textContent = String(it.index || i + 1);
    const a = document.createElement('a');
    a.href = it.url || '#';
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = it.title || '';
    a.title = it.hot_value ? `${it.title} · 热度 ${it.hot_value}` : it.title;
    a.addEventListener('click', () => remember({ n: it.title, u: it.url, e: '🔥', ext: true }));
    li.appendChild(num);
    li.appendChild(a);
    const info = (it.extra && Array.isArray(it.extra.info)) ? it.extra.info.join(' ') : '';
    const realTag = ['新', '沸', '爆', '热'].find((t) => info.includes(t));
    const tag = document.createElement('span');
    tag.className = 'dk-hot-tag' + (realTag === '新' ? ' dk-tag-blue' : '');
    tag.textContent = realTag || (i < 3 ? '热' : '');
    if (tag.textContent) li.appendChild(tag);
    ol.appendChild(li);
  });
  const t = data.update_time ? fmtUpdate(data.update_time) : '';
  $('dkHotTime').textContent = cached ? `缓存数据 ${t}` : `更新时间：${t || '接口未提供'}`;
  $('dkHotSource').textContent = label;
}

async function loadHot() {
  const platform = LS.get('dk_hot_platform_v2', 'weibo');
  $('dkHotPlatform').value = platform;
  $('dkHotTime').textContent = '更新时间：获取中';
  $('dkHotList').innerHTML = '<li class="dk-hot-wait">正在获取真实热榜…</li>';
  try {
    const data = await getJson('https://uapis.cn/api/v1/misc/hotboard?type=' + encodeURIComponent(platform));
    LS.set('dk_hot_cache_v2', { ts: Date.now(), platform, data });
    renderHot(data, HOT_LABEL[platform] || platform, false);
  } catch {
    const cache = LS.get('dk_hot_cache_v2', null);
    if (cache && cache.data && cache.platform === platform) {
      try { renderHot(cache.data, (HOT_LABEL[platform] || platform) + '（离线缓存）', true); }
      catch { showHotFail(); }
    } else showHotFail();
  }
}
function showHotFail() {
  $('dkHotTime').textContent = '暂时无法获取';
  $('dkHotList').innerHTML = '<li class="dk-hot-wait">暂时无法获取实时热搜，稍后会自动重试</li>';
  $('dkHotSource').textContent = '';
}

/* ---------- 真实数据：天气 ---------- */
const WEATHER_EMOJI = [['晴', '☀️'], ['云', '☁️'], ['阴', '🌥️'], ['雨', '🌧️'], ['雪', '❄️'], ['雾', '🌫️'], ['雷', '⛈️'], ['风', '💨']];
function weatherEmoji(w) {
  for (const [k, e] of WEATHER_EMOJI) if (String(w || '').includes(k)) return e;
  return '🌤️';
}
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
    const city = normalizeCity(String(d.city));
    LS.set('dk_geo_v1', { city, ts: Date.now() });
    return city;
  } catch { return '北京'; }
}
async function loadWeather() {
  const city = await resolveCity();
  const sel = $('dkCity');
  if (![...sel.options].some((o) => o.value === city)) {
    const opt = document.createElement('option'); opt.value = city; opt.textContent = city; sel.appendChild(opt);
  }
  sel.value = city;
  try {
    const d = await getJson('https://uapis.cn/api/v1/misc/weather?city=' + encodeURIComponent(city) + '&extended=true&forecast=true');
    if (typeof d.temperature !== 'number') throw new Error('bad weather');
    $('dkTemp').innerHTML = Math.round(d.temperature) + '<small>℃</small>';
    $('dkWeatherIcon').textContent = weatherEmoji(d.weather);
    $('dkAqi').textContent = (typeof d.aqi === 'number') ? `AQI ${d.aqi} · ${d.aqi_category || ''}` : 'AQI 暂无数据';
    $('dkTempRange').textContent = `${d.weather || '—'} 最低${typeof d.temp_min === 'number' ? Math.round(d.temp_min) : '--'}° 最高${typeof d.temp_max === 'number' ? Math.round(d.temp_max) : '--'}°`;
    const m = String(d.report_time || '').match(/\d{2}:\d{2}/);
    $('dkWeatherTime').textContent = m ? m[0] : '';
    $('dkMWeather').innerHTML = '';
    const a = document.createElement('span'); a.textContent = `${weatherEmoji(d.weather)} ${d.city || city} ${Math.round(d.temperature)}℃`;
    const b = document.createElement('span'); b.textContent = `${d.weather || ''} · AQI ${typeof d.aqi === 'number' ? d.aqi : '--'}`;
    $('dkMWeather').appendChild(a); $('dkMWeather').appendChild(b);
  } catch {
    $('dkTemp').innerHTML = '--<small>℃</small>';
    $('dkAqi').textContent = '暂时无法获取';
    $('dkTempRange').textContent = '天气接口暂不可用';
    $('dkWeatherTime').textContent = '';
    $('dkMWeather').textContent = '天气暂时无法获取';
  }
}

/* ---------- 时钟 / 日历 / 倒计时 / 木鱼 / 纪念日 ---------- */
const p2 = (n) => String(n).padStart(2, '0');
function dayOfYear(d) { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
function weekOfYear(d) { return Math.ceil((dayOfYear(d) + new Date(d.getFullYear(), 0, 1).getDay()) / 7); }
function lunarText(d) {
  try {
    // Intl 中国农历：day 只支持 numeric，'long' 会抛 RangeError，这里自己转中文日
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
    const m = parts.find((x) => x.type === 'month');
    const n = Number(parts.find((x) => x.type === 'day')?.value || 0);
    const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const day = !n ? '' : n <= 10 ? '初' + (n === 10 ? '十' : CN[n]) : n < 20 ? '十' + CN[n - 10] : n === 20 ? '二十' : n < 30 ? '廿' + CN[n - 20] : '三十';
    return `农历 ${m ? m.value : ''}${day}`;
  } catch { return '农历'; }
}
function renderClock() {
  const now = new Date();
  $('dkClock').textContent = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
  const wd = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(now);
  $('dkDate').textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${wd} ${lunarText(now)}`;
  $('dkCalMonth').textContent = `${now.getFullYear()}年${now.getMonth() + 1}月`;
  $('dkCalDay').textContent = now.getDate();
  $('dkCalWeek').textContent = `第${dayOfYear(now)}天 第${weekOfYear(now)}周`;
  $('dkCalLunar').textContent = lunarText(now);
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
  $('dkCountTarget').value = kind;
  $('dkCountLabel').textContent = COUNT_LABEL[kind] || '距离目标还有';
  const now = new Date();
  const diff = Math.max(0, nextTarget(kind, now) - now);
  const totalH = Math.floor(diff / 3600000);
  const mm = Math.floor(diff / 60000) % 60;
  const ss = Math.floor(diff / 1000) % 60;
  const hm = totalH > 99 ? `${Math.floor(totalH / 24)}天${p2(totalH % 24)} : ${p2(mm)} : ${p2(ss)}` : `${p2(totalH)} : ${p2(mm)} : ${p2(ss)}`;
  $('dkCountDigits').textContent = hm;
  const fri = (5 - now.getDay() + 7) % 7;
  $('dkMiniFri').textContent = fri === 0 ? '今天' : fri + '天';
  const pay = new Date(now.getFullYear(), now.getMonth(), 15) > now ? new Date(now.getFullYear(), now.getMonth(), 15) : new Date(now.getFullYear(), now.getMonth() + 1, 15);
  $('dkMiniPay').textContent = Math.ceil((pay - now) / 86400000) + '天';
  $('dkMiniDay').textContent = dayOfYear(now);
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
    // 木鱼音：短促木质敲击（三角波 + 正弦泛音，快速衰减）
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.2);
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1760, now);
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.exponentialRampToValueAtTime(0.12, now + 0.004);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc2.connect(gain2).connect(ctx.destination);
    osc2.start(now); osc2.stop(now + 0.09);
  } catch { /* 浏览器不支持音频时静默降级 */ }
}
function renderFish() {
  const n = LS.get('dk_fish_v2', 0);
  $('dkFishCount').textContent = `已敲 ${n} 次`;
}
function renderSince() {
  const start = LS.get('dk_since_v2', '1993-10-05');
  $('dkSinceInput').value = start;
  const s = new Date(start + 'T00:00:00');
  const days = isNaN(s.getTime()) ? 0 : Math.max(0, Math.floor((new Date() - s) / 86400000));
  $('dkSinceDays').innerHTML = days + '<small>天</small>';
}

/* ---------- 动态壁纸开关 ---------- */
const REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function renderLiveBtn() {
  const on = document.body.dataset.live === '1';
  const b = $('dkLiveBtn');
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('.dk-live-text').textContent = on ? '动态 · 开' : '动态壁纸';
  if (REDUCE_MOTION) {
    b.disabled = true;
    b.title = '系统已开启「减少动态效果」，暂不播放动态壁纸';
  } else {
    b.title = on ? '关闭动态壁纸（回到静态柔光）' : '开启动态壁纸（柔光缓慢流动）';
  }
}

/* ---------- 右侧模式栏：分类模式（复用现有 FOLDER_GROUPS 数据，不新增外链） ---------- */
const DK_MODES = [
  { id: 'home',   label: '主页',   ico: '⌂', groups: null },
  { id: 'study',  label: '学习',   ico: '✎', groups: ['t002_study', 'read'] },
  { id: 'anime',  label: '二次元', ico: '✦', groups: ['anime', 'comic'] },
  { id: 'fun',    label: '娱乐',   ico: '♪', groups: ['arcade', 't002_media', 'pic'] },
  { id: 'office', label: '办公',   ico: '▤', groups: ['office'] },
  { id: 'life',   label: '生活',   ico: '☕', groups: ['t002_life'] },
  { id: 'ai',     label: 'AI',     ico: '✧', groups: ['ai'] },
  { id: 'tools',  label: '工具',   ico: '⚙', groups: ['core', 'links', 't002_nav', 'soft', 'res'] },
];
const MODE_KEY = 'dk_mode_v1';
let dkMode = 'home';
function modeItems(modeId) {
  const def = DK_MODES.find((m) => m.id === modeId);
  if (!def || !def.groups) return [];
  const map = new Map(allFolders().map((f) => [f.id, f]));
  const seen = new Set(); const out = [];
  for (const gid of def.groups) {
    const f = map.get(gid); if (!f || !Array.isArray(f.items)) continue;
    for (const it of f.items) {
      if (!it || !it.u || seen.has(it.u)) continue;
      seen.add(it.u); out.push(it);
    }
  }
  return out;
}
function renderMode() {
  const def = DK_MODES.find((m) => m.id === dkMode) || DK_MODES[0];
  document.body.dataset.dkMode = def.id;
  document.querySelectorAll('#dkModes .dk-mode-btn[data-mode]').forEach((b) => {
    const on = b.dataset.mode === def.id;
    b.classList.toggle('dk-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const panel = $('dkModePanel');
  if (!panel) return;
  if (def.id === 'home') { panel.hidden = true; return; }
  const items = modeItems(def.id);
  $('dkModeTitle').textContent = def.label + '模式';
  $('dkModeCount').textContent = items.length + ' 个入口';
  const grid = $('dkModeGrid');
  grid.textContent = '';
  if (!items.length) {
    const p = document.createElement('p');
    p.className = 'dk-mode-empty';
    p.textContent = '这个分类暂时没有入口';
    grid.appendChild(p);
  } else {
    for (const it of items) {
      const a = document.createElement('a');
      a.className = 'dk-mode-app';
      a.href = it.u;
      a.title = it.n;
      if (it.ext) { a.target = '_blank'; a.rel = 'noopener'; }
      a.appendChild(makeIcon(it));
      const nm = document.createElement('span');
      nm.className = 'dk-link-name';
      nm.textContent = it.n;
      a.appendChild(nm);
      a.addEventListener('click', (ev) => openItem(it, ev));
      grid.appendChild(a);
    }
  }
  panel.hidden = false;
}
function setMode(id) {
  if (!DK_MODES.some((m) => m.id === id)) id = 'home';
  if (id === dkMode) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  dkMode = id;
  LS.set(MODE_KEY, id);
  closeDrawer();
  renderMode();
  window.scrollTo({ top: 0, behavior: 'auto' });
  toast(id === 'home' ? '回到主页' : '已切换到「' + DK_MODES.find((m) => m.id === id).label + '」');
}

/* ---------- 壁纸：4 套预设 + 随机 + 本地自定义图片（压缩后只存本机） ---------- */
const WALL_PRESETS = 4;
const WALL_NAMES = ['浅紫', '暖橘', '薄荷', '樱粉'];
const WALL_KEY = 'dk_wall_v2';
const WALL_MODE_KEY = 'dk_wall_mode_v1';
const WALL_PHOTO_KEY = 'dk_wall_photo_v1';
function wallState() {
  const photo = LS.get(WALL_PHOTO_KEY, '');
  const mode = LS.get(WALL_MODE_KEY, 'preset') === 'photo' && photo ? 'photo' : 'preset';
  const raw = Number(LS.get(WALL_KEY, 0)) || 0;
  return { mode, idx: ((raw % WALL_PRESETS) + WALL_PRESETS) % WALL_PRESETS, photo };
}
function applyWallpaper() {
  const st = wallState();
  document.body.dataset.wall = String(st.idx);
  const photo = $('dkWallPhoto');
  if (st.mode === 'photo') {
    document.body.dataset.dkWallmode = 'photo';
    if (photo) photo.style.backgroundImage = 'linear-gradient(180deg, rgba(255,255,255,.44), rgba(255,255,255,.24)), url("' + st.photo + '")';
  } else {
    document.body.dataset.dkWallmode = 'preset';
    if (photo) photo.style.backgroundImage = '';
  }
  const pop = $('dkWallPop');
  if (pop) {
    pop.querySelectorAll('#dkWallSw button').forEach((b) => b.setAttribute('aria-pressed', String(st.mode === 'preset' && Number(b.dataset.wallI) === st.idx)));
    const clear = $('dkWallClear');
    if (clear) clear.hidden = !st.photo;
  }
}
function setWallPreset(i, note) {
  const idx = ((i % WALL_PRESETS) + WALL_PRESETS) % WALL_PRESETS;
  LS.set(WALL_KEY, idx);
  LS.set(WALL_MODE_KEY, 'preset');
  applyWallpaper();
  if (note) toast(note);
}
function cycleWallpaper() {
  const st = wallState();
  if (st.mode === 'photo') { setWallPreset(0, '已切换壁纸'); return; }
  const next = (st.idx + 1) % WALL_PRESETS;
  setWallPreset(next, '已切换壁纸 ' + (next + 1) + '/4');
}
function randomWallpaper() {
  const cur = wallState().idx;
  let next = cur;
  while (next === cur) next = Math.floor(Math.random() * WALL_PRESETS);
  setWallPreset(next, '随机壁纸：' + WALL_NAMES[next]);
}
function compressWallImage(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('读取图片失败'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        try {
          const sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
          const steps = [[1440, .78], [1180, .7], [960, .62], [760, .55], [600, .5]];
          let out = '';
          for (const [maxW, q] of steps) {
            const scale = Math.min(1, maxW / Math.max(sw, sh));
            const w = Math.max(1, Math.round(sw * scale));
            const h = Math.max(1, Math.round(sh * scale));
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            const cx = cv.getContext('2d');
            if (!cx) throw new Error('画布不可用');
            cx.drawImage(img, 0, 0, w, h);
            out = cv.toDataURL('image/jpeg', q);
            if (out.length <= 1100000) break;
          }
          if (out.length > 1300000) throw new Error('图片过大，请换一张更小的');
          resolve(out);
        } catch (err) { reject(err); }
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}
async function handleWallFile(file) {
  const tip = $('dkWallTip');
  try {
    if (tip) tip.textContent = '正在压缩处理图片…';
    const data = await compressWallImage(file);
    try { localStorage.setItem(WALL_PHOTO_KEY, JSON.stringify(data)); } catch { throw new Error('图片太大，浏览器存储已满'); }
    LS.set(WALL_MODE_KEY, 'photo');
    applyWallpaper();
    if (tip) tip.textContent = '自定义壁纸已应用（仅保存在本机浏览器）';
    toast('已应用自定义壁纸');
  } catch (err) {
    const msg = String((err && err.message) || err || '处理失败');
    if (tip) tip.textContent = msg;
    toast('自定义壁纸失败：' + msg);
  }
}

/* ---------- 交互绑定 ---------- */
function bind() {
  $('dkLiveBtn').addEventListener('click', () => {
    const on = document.body.dataset.live !== '1';
    document.body.dataset.live = on ? '1' : '0';
    LS.set('dk_live_v2', on);
    renderLiveBtn();
    toast(on ? '动态壁纸已开启' : '已回到静态柔光壁纸');
  });
  $('dkWallBtn').addEventListener('click', cycleWallpaper);

  // 右侧模式栏：点分类原地切换内容（不弹抽屉）
  document.querySelectorAll('#dkModes .dk-mode-btn[data-mode]').forEach((b) => {
    b.addEventListener('click', () => setMode(b.dataset.mode));
  });
  // 壁纸面板：预设 / 随机 / 自定义图片
  const wallOpen = $('dkWallOpen');
  wallOpen.addEventListener('click', () => {
    const pop = $('dkWallPop');
    const show = pop.hidden;
    pop.hidden = !show;
    wallOpen.setAttribute('aria-expanded', String(show));
    if (show) applyWallpaper();
  });
  $('dkWallPopClose').addEventListener('click', () => { $('dkWallPop').hidden = true; wallOpen.setAttribute('aria-expanded', 'false'); });
  $('dkWallSw').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-wall-i]');
    if (!b) return;
    const i = Number(b.dataset.wallI);
    setWallPreset(i, '已切换壁纸 ' + (i + 1) + '/4');
  });
  $('dkWallRandom').addEventListener('click', randomWallpaper);
  $('dkWallFile').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) handleWallFile(f);
  });
  $('dkWallClear').addEventListener('click', () => {
    try { localStorage.removeItem(WALL_PHOTO_KEY); } catch { /* ignore */ }
    LS.set(WALL_MODE_KEY, 'preset');
    applyWallpaper();
    const tip = $('dkWallTip');
    if (tip) tip.textContent = '已清除自定义壁纸，恢复预设渐变。';
    toast('已清除自定义壁纸');
  });
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const pop = $('dkWallPop');
    if (!pop || pop.hidden) return;
    if (e.target.closest && (e.target.closest('#dkWallPop') || e.target.closest('#dkWallOpen'))) return;
    pop.hidden = true; wallOpen.setAttribute('aria-expanded', 'false');
  });

  $('dkSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('dkSearchInput').value.trim();
    if (!q) return;
    window.open('https://www.bing.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
    toast('已在 Bing 打开搜索');
  });
  $('dkAiRow').querySelector('[data-ai="ask"]').addEventListener('click', () => {
    $('dkAiMask').hidden = false; $('dkAiModal').hidden = false;
  });
  $('dkAiClose').addEventListener('click', () => { $('dkAiMask').hidden = true; $('dkAiModal').hidden = true; });
  $('dkAiMask').addEventListener('click', () => { $('dkAiMask').hidden = true; $('dkAiModal').hidden = true; });
  $('dkHotPlatform').addEventListener('change', (e) => { LS.set('dk_hot_platform_v2', e.target.value); loadHot(); });
  // 文件夹翻页：按钮 / 左右方向键 / 手机左右滑动
  $('dkPagePrev').addEventListener('click', () => setFolderPage(FOLDER_PAGE.idx - 1));
  $('dkPageNext').addEventListener('click', () => setFolderPage(FOLDER_PAGE.idx + 1));
  $('dkAddBtn').addEventListener('click', () => { $('dkModalMask').hidden = false; $('dkModal').hidden = false; });
  // 自定义排列：按住拖动文件夹/抽屉图标换位；恢复默认
  folderSort = makeSortable($('dkFolderGrid'), {
    itemSelector: '.dk-folder',
    onReorder: saveFolderOrderDom,
    onMerge: (srcId, tgtId) => {
      if (srcId === tgtId) return;
      const merged = LS.get(MERGED_KEY, {});
      const map = (merged && typeof merged === 'object' && !Array.isArray(merged)) ? merged : {};
      map[srcId] = tgtId;
      LS.set(MERGED_KEY, map);
      FOLDER_PAGE.idx = 0;
      renderFolders();
      toast('已合并文件夹，入口并入目标文件夹');
    },
  });
  makeSortable($('dkDrawerGrid'), {
    itemSelector: '.dk-app',
    canSort: () => !!(CURRENT_DRAWER && !CURRENT_DRAWER.subgroups),
    onReorder: () => { if (CURRENT_DRAWER) saveDrawerOrderDom(CURRENT_DRAWER.id); },
  });
  $('dkResetOrder').addEventListener('click', () => {
    try {
      localStorage.removeItem(FOLDER_ORDER_KEY); localStorage.removeItem(ITEM_ORDER_KEY);
      localStorage.removeItem(HIDDEN_FOLDER_KEY); localStorage.removeItem(MERGED_KEY); localStorage.removeItem(HIDDEN_ITEM_KEY);
    } catch { /* 隐私模式忽略 */ }
    FOLDER_PAGE.idx = 0;
    renderFolders();
    toast('已恢复默认排列');
  });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if (!$('dkMask').hidden || !$('dkModalMask').hidden || !$('dkAiMask').hidden) return;
    if (e.key === 'ArrowLeft') { setFolderPage(FOLDER_PAGE.idx - 1); }
    if (e.key === 'ArrowRight') { setFolderPage(FOLDER_PAGE.idx + 1); }
  });
  let swipeX = null;
  $('dkFolderGrid').addEventListener('touchstart', (e) => {
    if (folderSort && folderSort.isBusy()) { swipeX = null; return; }
    swipeX = e.touches[0]?.clientX ?? null;
  }, { passive: true });
  $('dkFolderGrid').addEventListener('touchend', (e) => {
    if (swipeX === null || (folderSort && folderSort.isBusy())) { swipeX = null; return; }
    const dx = (e.changedTouches[0]?.clientX ?? swipeX) - swipeX;
    swipeX = null;
    if (Math.abs(dx) < 48) return;
    setFolderPage(FOLDER_PAGE.idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
  $('dkCity').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__auto') { LS.set('dk_city_v2', '__auto'); try { localStorage.removeItem('dk_geo_v1'); } catch {} }
    else LS.set('dk_city_v2', v);
    loadWeather();
  });
  $('dkCountTarget').addEventListener('change', (e) => { LS.set('dk_count_v2', e.target.value); renderCount(); });
  $('dkFishBtn').addEventListener('click', () => {
    const n = LS.get('dk_fish_v2', 0) + 1;
    LS.set('dk_fish_v2', n);
    renderFish();
    playFishSound();
    const b = $('dkFishBtn');
    b.classList.add('dk-hit');
    setTimeout(() => b.classList.remove('dk-hit'), 160);
  });
  const muteBtn = $('dkFishMute');
  if (muteBtn) {
    const syncMute = () => {
      const muted = LS.get('dk_fish_mute_v1', false);
      muteBtn.textContent = muted ? '🔇' : '🔊';
      muteBtn.setAttribute('aria-pressed', String(!muted));
      muteBtn.title = muted ? '点击开启木鱼音效' : '点击静音';
    };
    syncMute();
    muteBtn.addEventListener('click', () => {
      const muted = !LS.get('dk_fish_mute_v1', false);
      LS.set('dk_fish_mute_v1', muted);
      syncMute();
      if (!muted) playFishSound();
    });
  }
  $('dkSinceInput').addEventListener('change', (e) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    LS.set('dk_since_v2', e.target.value);
    renderSince();
    toast('纪念日已保存');
  });
  $('dkBack').addEventListener('click', closeDrawer);
  $('dkMask').addEventListener('click', closeDrawer);
  $('dkDockHide').addEventListener('click', () => {
    const d = document.querySelector('.dk-dock');
    d.classList.toggle('dk-collapsed');
    $('dkDockHide').textContent = d.classList.contains('dk-collapsed') ? '展开 ⌃' : '隐藏 ⌄';
  });
  $('dkCustomCancel').addEventListener('click', () => { $('dkModalMask').hidden = true; $('dkModal').hidden = true; });
  $('dkModalMask').addEventListener('click', () => { $('dkModalMask').hidden = true; $('dkModal').hidden = true; });
  $('dkCustomSave').addEventListener('click', () => {
    const name = $('dkCustomName').value.trim().slice(0, 16);
    const raw = $('dkCustomUrl').value.trim();
    let u;
    try { u = new URL(raw); } catch { $('dkModalMsg').textContent = '网址格式不正确'; return; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') { $('dkModalMsg').textContent = '只支持 http/https'; return; }
    if (!name) { $('dkModalMsg').textContent = '请填名称'; return; }
    const list = LS.get('dk_custom_v2', []);
    list.push({ n: name, u: u.href, domain: u.hostname, e: name.slice(0, 1), ext: true });
    LS.set('dk_custom_v2', list);
    renderFolders();
    $('dkModalMask').hidden = true; $('dkModal').hidden = true;
    $('dkCustomName').value = ''; $('dkCustomUrl').value = ''; $('dkModalMsg').textContent = '';
    toast('已添加「' + name + '」');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeDrawer();
    $('dkMask').hidden = true;
    $('dkModalMask').hidden = true; $('dkModal').hidden = true;
    $('dkAiMask').hidden = true; $('dkAiModal').hidden = true;
    const wp = $('dkWallPop');
    if (wp && !wp.hidden) { wp.hidden = true; $('dkWallOpen').setAttribute('aria-expanded', 'false'); }
  });
}

/* ---------- 启动 ---------- */
async function loadDesktopConfig() {
  try {
    const r = await fetch('https://api.kuhai.de5.net/api/desktop-config', { cache: 'no-store' });
    const d = await r.json();
    if (d && d.config) {
      DK_DESKTOP_CFG = { ...DK_DESKTOP_CFG, ...d.config };
      window.DK_DESKTOP_CFG = DK_DESKTOP_CFG;
      window.dispatchEvent(new CustomEvent('dk-config', { detail: DK_DESKTOP_CFG }));
      renderFolders();
    }
  } catch { /* 接口不可用时沿用默认值 */ }
}
function boot() {
  window.DK_DESKTOP_CFG = DK_DESKTOP_CFG;
  loadDesktopConfig();
  applyWallpaper();
  document.body.dataset.live = LS.get('dk_live_v2', true) ? '1' : '0';
  renderLiveBtn();
  renderFolders();
  renderDock();
  dkMode = LS.get(MODE_KEY, 'home') || 'home';
  if (!DK_MODES.some((m) => m.id === dkMode)) dkMode = 'home';
  renderMode();
  renderClock();
  renderCount();
  renderFish();
  renderSince();
  bind();
  loadHot();
  loadWeather();
  setInterval(renderCount, 1000);
  setInterval(renderClock, 30000);
  setInterval(() => { if ($('dkHotTime').textContent === '暂时无法获取') loadHot(); }, 120000);
}

window.DK = { openItem, remember, toast, LS }; boot();

/* ============================================================
   macOS 高仿层：菜单栏 / 下拉菜单 / 控制中心 / 轻音乐
   追加于 2026-12-17。轻音乐为 Web Audio 本机合成，零网络零外链。
   ============================================================ */

/* ---------- 轻音乐：舒缓和弦 + 稀疏五声旋律，全部本机振荡器 ---------- */
const MUSIC = { ctx: null, master: null, lp: null, timer: null, playing: false, step: 0, vol: 0.35 };
const MUSIC_CHORDS = [
  [261.63, 329.63, 392.00, 493.88],
  [220.00, 261.63, 329.63, 392.00],
  [174.61, 220.00, 261.63, 329.63],
  [196.00, 246.94, 293.66, 349.23],
];
const MUSIC_PENTA = [523.25, 587.33, 659.25, 783.99, 880.00];

function musicVoice(freq, at, dur, peak, wave, attack) {
  const c = MUSIC.ctx;
  const o = c.createOscillator(), g = c.createGain();
  o.type = wave || 'sine';
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + (attack || 0.18));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g); g.connect(MUSIC.lp);
  o.start(at); o.stop(at + dur + 0.08);
}
function musicStep() {
  if (!MUSIC.playing || !MUSIC.ctx) return;
  const at = MUSIC.ctx.currentTime + 0.08;
  const chord = MUSIC_CHORDS[MUSIC.step % MUSIC_CHORDS.length];
  chord.forEach((f, i) => musicVoice(f, at + i * 0.06, 5.6, 0.05, 'sine', 0.22));
  if (MUSIC.step % 2 === 0) {
    musicVoice(MUSIC_PENTA[(MUSIC.step * 3) % MUSIC_PENTA.length], at + 0.9, 2.4, 0.045, 'triangle', 0.12);
  }
  if (MUSIC.step % 3 === 1) musicVoice(chord[0] / 2, at + 0.1, 5.2, 0.04, 'sine', 0.25);
  MUSIC.step++;
}
function musicGain() { return Math.max(0.0001, MUSIC.vol * 0.85); }
function musicSetVol(v) {
  MUSIC.vol = Math.max(0, Math.min(1, v));
  if (MUSIC.master && MUSIC.playing) MUSIC.master.gain.setTargetAtTime(musicGain(), MUSIC.ctx.currentTime, 0.05);
}
function musicEnsureCtx() {
  if (MUSIC.ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    const c = new AC();
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 0.4;
    const dl = c.createDelay(0.6); dl.delayTime.value = 0.28;
    const fb = c.createGain(); fb.gain.value = 0.16;
    const m = c.createGain(); m.gain.value = 0.0001;
    lp.connect(m); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(m);
    m.connect(c.destination);
    MUSIC.ctx = c; MUSIC.master = m; MUSIC.lp = lp;
    musicSetVol(MUSIC.vol);
  } catch { return false; }
  return true;
}
async function musicStart() {
  if (!musicEnsureCtx()) { toast('当前浏览器不支持音频播放'); return; }
  try { if (MUSIC.ctx.state !== 'running') await MUSIC.ctx.resume(); } catch { /* 浏览器策略拒绝时下面会提示 */ }
  if (MUSIC.ctx.state !== 'running') { toast('请再点一次以允许播放'); return; }
  MUSIC.playing = true;
  MUSIC.master.gain.cancelScheduledValues(MUSIC.ctx.currentTime);
  MUSIC.master.gain.setTargetAtTime(musicGain(), MUSIC.ctx.currentTime, 0.08);
  // 开场一声轻提示音，确认音频确实出声（本机合成，无网络请求）
  const at = MUSIC.ctx.currentTime + 0.04;
  musicVoice(659.25, at, 1.8, 0.06, 'sine', 0.03);
  musicVoice(987.77, at + 0.16, 1.5, 0.035, 'sine', 0.03);
  musicStep();
  MUSIC.timer = setInterval(musicStep, 2600);
  document.body.dataset.music = '1';
  document.body.dataset.musicState = MUSIC.ctx.state;
  renderMusicUI();
  toast('轻音乐已开启 · 环境舒缓');
}
function musicStop() {
  MUSIC.playing = false;
  clearInterval(MUSIC.timer); MUSIC.timer = null;
  if (MUSIC.ctx && MUSIC.master) {
    try {
      MUSIC.master.gain.cancelScheduledValues(MUSIC.ctx.currentTime);
      MUSIC.master.gain.setTargetAtTime(0.0001, MUSIC.ctx.currentTime, 0.06);
    } catch { /* 忽略 */ }
  }
  document.body.dataset.music = '0';
  document.body.dataset.musicState = MUSIC.ctx ? MUSIC.ctx.state : 'none';
  renderMusicUI();
  toast('轻音乐已暂停');
}
function musicToggle() { if (MUSIC.playing) musicStop(); else musicStart(); }
function renderMusicUI() {
  const on = MUSIC.playing;
  const b = $('dkMusicBtn'), c = $('dkControlMusic'), p = $('dkMusicPill');
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? '暂停轻音乐' : '播放轻音乐');
  b.title = on ? '暂停轻音乐' : '播放轻音乐（本机合成，无网络请求）';
  c.setAttribute('aria-pressed', String(on));
  if (p) {
    p.setAttribute('aria-pressed', String(on));
    p.title = on ? '暂停轻音乐' : '播放轻音乐（本机合成，无网络请求）';
    const tx = p.querySelector('.dk-music-text');
    if (tx) tx.textContent = on ? '轻音乐 · 开' : '轻音乐 · 关';
  }
}

/* ---------- 菜单数据：全部静态常量，动作由 execAct 统一派发 ---------- */
const MENUS = {
  apple: [
    { t: '关于这台桌面', act: 'about' }, { sep: 1 },
    { t: '系统设置…', k: '⌘,', act: 'control' }, { sep: 1 },
    { t: '口嗨论坛', act: 'open:/forum' }, { t: '站点导航', act: 'open:/nav' },
  ],
  file: [
    { t: '新建自定义图标', k: '⌘N', act: 'custom' }, { t: '打开工具箱', act: 'open:/tools' },
    { sep: 1 }, { t: '安装到本机…', k: '⌘I', act: 'install' },
    { t: '模板广场', act: 'open:/templates' }, { t: '两步验证码', act: 'open:/tools/totp' },
  ],
  edit: [
    { t: '刷新实时热搜', k: '⌘R', act: 'refresh-hot' }, { t: '刷新城市天气', act: 'refresh-weather' },
    { sep: 1 }, { t: '切换热搜平台', act: 'hot-next' },
  ],
  view: [
    { t: '开/关动态壁纸', k: '⌘D', act: 'live' }, { t: '下一张桌面背景', k: '⌘B', act: 'wall' },
    { sep: 1 }, { t: '显示/隐藏 Dock', act: 'dock' },
  ],
  go: [
    { t: '口嗨音乐', act: 'open:/music' }, { t: '公版书库', act: 'open:/novel' },
    { t: '街机游戏', act: 'open:/games' }, { sep: 1 }, { t: '智能助手导航', act: 'open:/ai-nav' },
  ],
  window: [
    { t: '控制中心', act: 'control' }, { t: '选择 AI 助手', act: 'aimodal' },
    { sep: 1 }, { t: '轻音乐 开/关', act: 'music' },
  ],
  help: [
    { t: '反馈问题', act: 'open:/forum' }, { t: '经典首页', act: 'open:/portal' },
    { sep: 1 }, { t: '关于这台桌面', act: 'about' },
  ],
};

function execAct(act) {
  closeMenu(); toggleControl(false);
  const click = (id) => { const el = $(id); if (el) el.click(); };
  if (act.startsWith('open:')) { window.open(act.slice(5), '_blank', 'noopener'); return; }
  switch (act) {
    case 'about': showAbout(); break;
    case 'control': toggleControl(true); break;
    case 'custom': $('dkModalMask').hidden = false; $('dkModal').hidden = false; break;
    case 'refresh-hot': loadHot(); toast('正在刷新实时热搜'); break;
    case 'refresh-weather': loadWeather(); toast('正在刷新城市天气'); break;
    case 'hot-next': {
      const s = $('dkHotPlatform');
      s.selectedIndex = (s.selectedIndex + 1) % s.options.length;
      s.dispatchEvent(new Event('change'));
      break;
    }
    case 'live': click('dkLiveBtn'); syncControl(); break;
    case 'wall': click('dkWallBtn'); syncControl(); break;
    case 'dock': click('dkDockHide'); break;
    case 'aimodal': $('dkAiRow').querySelector('[data-ai="ask"]').click(); break;
    case 'music': musicToggle(); syncControl(); break;
    case 'install': installRun(); break;
    default: break;
  }
}
function menuHTML(items) {
  return items.map(it => it.sep
    ? '<div class="dk-menu-sep" role="separator"></div>'
    : '<button type="button" role="menuitem" data-act="' + it.act + '">' + it.t + (it.k ? '<span class="dk-menu-key">' + it.k + '</span>' : '') + '</button>'
  ).join('');
}
function closeMenu() {
  $('dkMenuPop').hidden = true;
  document.querySelectorAll('.dk-menu-item, .dk-apple').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
function openMenu(key, btn) {
  const pop = $('dkMenuPop');
  if (!pop.hidden && btn.getAttribute('aria-expanded') === 'true') { closeMenu(); return; }
  toggleControl(false);
  pop.innerHTML = menuHTML(MENUS[key] || []);
  pop.style.left = Math.max(6, btn.getBoundingClientRect().left - 6) + 'px';
  pop.hidden = false;
  document.querySelectorAll('.dk-menu-item, .dk-apple').forEach(b => b.setAttribute('aria-expanded', 'false'));
  btn.setAttribute('aria-expanded', 'true');
}
function showAbout() {
  const pop = $('dkMenuPop');
  pop.innerHTML = '<div class="dk-menu-title">关于这台桌面</div>'
    + '<div class="dk-menu-sep" role="separator"></div>'
    + '<div class="dk-menu-title" style="font-weight:500;line-height:1.7;color:#5b5278">口嗨桌面 2026.12<br>浅色磨砂 · macOS 风格<br>热搜 / 天气来自公开接口<br>轻音乐为本机合成</div>';
  pop.style.left = '10px';
  pop.hidden = false;
}
function toggleControl(force) {
  const p = $('dkControl');
  const show = typeof force === 'boolean' ? force : p.hidden;
  if (show) { closeMenu(); syncControl(); }
  p.hidden = !show;
  $('dkControlBtn').setAttribute('aria-expanded', String(show));
}
function syncControl() {
  const live = document.body.dataset.live === '1';
  $('dkControlLive').setAttribute('aria-pressed', String(live));
  $('dkControlLive').textContent = live ? '开' : '关';
  $('dkMusicVol').value = String(Math.round(MUSIC.vol * 100));
  renderMusicUI();
}
function renderMenuClock() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  $('dkMenuClock').textContent = p(d.getHours()) + ':' + p(d.getMinutes());
  $('dkMenuDate').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + '日一二三四五六'[d.getDay()];
}

function initMacOS() {
  MUSIC.vol = Number(LS.get('dk_music_vol_v2', 0.35)) || 0.35;
  renderMenuClock();
  renderMusicUI();
  setInterval(renderMenuClock, 30000);
  document.querySelectorAll('.dk-menu-item').forEach(b => {
    b.addEventListener('click', (e) => { e.stopPropagation(); openMenu(b.dataset.menu, b); });
  });
  $('dkAppleBtn').addEventListener('click', (e) => { e.stopPropagation(); openMenu('apple', e.currentTarget); });
  $('dkMenuPop').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (b) execAct(b.dataset.act);
  });
  $('dkMusicBtn').addEventListener('click', (e) => { e.stopPropagation(); musicToggle(); syncControl(); });
  $('dkMusicPill').addEventListener('click', (e) => { e.stopPropagation(); musicToggle(); syncControl(); });
  $('dkControlBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleControl(); });
  $('dkControlClose').addEventListener('click', () => toggleControl(false));
  $('dkControlMusic').addEventListener('click', () => { musicToggle(); syncControl(); });
  $('dkMusicVol').addEventListener('input', (e) => {
    musicSetVol(Number(e.target.value) / 100);
    LS.set('dk_music_vol_v2', MUSIC.vol);
  });
  $('dkControlLive').addEventListener('click', () => { $('dkLiveBtn').click(); syncControl(); });
  $('dkControlWall').addEventListener('click', () => { $('dkWallBtn').click(); syncControl(); });
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (!e.target.closest('.dk-menubar, .dk-menu-pop, .dk-control')) { closeMenu(); toggleControl(false); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeMenu(); toggleControl(false); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); $('dkLiveBtn').click(); syncControl(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); $('dkWallBtn').click(); syncControl(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') { e.preventDefault(); installRun(); }
  });
}
initMacOS();

/* ============================================================
   安装到本机（PWA）：主界面按钮 + 停留 3 分钟自动询问一次
   追加于 2026-12-17。
   与 music-save.js 共用 /sw.js（同一路径 register 幂等，不会互相顶掉）。
   自动询问只发生一次：localStorage 永久标记；已安装 / 拒绝 / 关闭后不再弹。
   ============================================================ */

const INSTALL = {
  ASK_KEY: 'dk_install_asked_v2',
  WAIT_MS: 180000,
  prompt: null,
  installed: false,
  canInstall: false,
  autoDone: false,
  remaining: 180000,
  startedAt: 0,
  timer: null,
  askedCount: 0,
};
const INSTALL_UA = navigator.userAgent || '';
const INSTALL_WECHAT = /MicroMessenger/i.test(INSTALL_UA);
const INSTALL_IOS = /iPad|iPhone|iPod/.test(INSTALL_UA) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function installStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
}
function installAsked() {
  try { return localStorage.getItem(INSTALL.ASK_KEY) === '1'; } catch { return false; }
}
function installMarkAsked() {
  try { localStorage.setItem(INSTALL.ASK_KEY, '1'); } catch { /* 隐私模式忽略 */ }
}
function installCopy() {
  if (installStandalone() || INSTALL.installed) return {
    title: '已安装到本机',
    text: '正在以独立窗口运行。离线也能打开这一页。',
    ok: '', hint: '已安装 · 独立窗口', btn: '已安装', disabled: true,
  };
  if (INSTALL_WECHAT) return {
    title: '在浏览器里打开后安装',
    text: '微信内置浏览器不支持直接安装：点右上角 … → 在浏览器打开 → 再选「添加到主屏幕」。',
    ok: '', hint: '微信内需先跳转浏览器', btn: '查看方法', disabled: false,
  };
  if (INSTALL_IOS) return {
    title: '添加到主屏幕',
    text: 'iOS / iPadOS：点底部「分享」按钮 → 选「添加到主屏幕」，之后从桌面图标独立打开。',
    ok: '', hint: 'iOS 用分享菜单添加', btn: '查看方法', disabled: false,
  };
  if (INSTALL.canInstall) return {
    title: '把口嗨桌面装到本机',
    text: '点「安装到本机」即可像应用一样打开：独立窗口、不占标签页，离线也能看到桌面。',
    ok: '安装到本机', hint: '可安装 · 独立窗口', btn: '安装', disabled: false,
  };
  return {
    title: '把口嗨桌面装到本机',
    text: '当前浏览器没有弹出安装提示时，可在浏览器菜单里选「安装应用 / 添加到主屏幕」；安装只在本机生效。',
    ok: '', hint: '用浏览器菜单安装', btn: '查看方法', disabled: false,
  };
}
function renderInstallUI() {
  const c = installCopy();
  const b = $('dkInstallBtn'), ctl = $('dkControlInstall'), hint = $('dkInstCtlHint'), foot = $('dkFootInstall');
  b.setAttribute('aria-pressed', String(INSTALL.canInstall && !INSTALL.installed && !installStandalone()));
  b.setAttribute('aria-label', c.hint);
  b.title = c.hint;
  ctl.textContent = c.btn;
  ctl.disabled = !!c.disabled;
  hint.textContent = c.hint;
  foot.textContent = (INSTALL.installed || installStandalone()) ? '✓ 已安装到本机' : '⬇ 安装到本机';
  foot.disabled = !!c.disabled;
  $('dkInstAskTitle').textContent = c.title;
  $('dkInstAskText').textContent = c.text;
  $('dkInstAskOk').textContent = c.ok || '知道了';
  $('dkInstAskOk').disabled = !c.ok;
}
function showInstallAsk(auto) {
  if (installStandalone() || INSTALL.installed) { toast('已安装到本机，正在以独立窗口运行'); return; }
  renderInstallUI();
  const pop = $('dkInstAsk');
  pop.dataset.auto = auto ? '1' : '0';
  pop.hidden = false;
  document.body.dataset.installAsk = '1';
  INSTALL.askedCount++;
  if (auto) { INSTALL.autoDone = true; installMarkAsked(); }
}
function closeInstallAsk() {
  $('dkInstAsk').hidden = true;
  document.body.dataset.installAsk = '0';
  installMarkAsked();
}
async function installRun() {
  if (installStandalone() || INSTALL.installed) { toast('已安装到本机，正在以独立窗口运行'); return; }
  if (!INSTALL.prompt) { showInstallAsk(false); return; }
  const p = INSTALL.prompt;
  INSTALL.prompt = null;
  INSTALL.canInstall = false;
  toast('正在唤起浏览器安装对话框…');
  try {
    const choice = await Promise.race([
      (async () => { await p.prompt(); return await p.userChoice; })(),
      new Promise((res) => setTimeout(() => res(null), 8000)),
    ]);
    if (choice && choice.outcome === 'accepted') { INSTALL.installed = true; toast('正在安装到本机…'); }
    else if (choice) { toast('已取消安装'); }
    else { toast('安装对话框未弹出，可在浏览器菜单里手动安装'); }
  } catch { toast('安装被浏览器拦下，请用浏览器菜单手动添加'); }
  closeInstallAsk();
  renderInstallUI();
}
function installArm() {
  /* 微信内置浏览器不支持直接安装，自动弹窗只会挡住页面；仅保留手动入口 */
  if (INSTALL_WECHAT) return;
  if (INSTALL.startedAt || INSTALL.autoDone || installAsked() || INSTALL.installed || installStandalone()) return;
  INSTALL.startedAt = Date.now();
  INSTALL.timer = setTimeout(() => {
    INSTALL.timer = null;
    INSTALL.startedAt = 0;
    INSTALL.remaining = 0;
    document.body.dataset.installWait = '0';
    showInstallAsk(true);
  }, INSTALL.remaining);
  document.body.dataset.installWait = '1';
}
function installPause() {
  if (!INSTALL.startedAt) return;
  clearTimeout(INSTALL.timer);
  INSTALL.timer = null;
  INSTALL.remaining = Math.max(0, INSTALL.remaining - (Date.now() - INSTALL.startedAt));
  INSTALL.startedAt = 0;
  document.body.dataset.installWait = '0';
}
function initInstall() {
  // 与音乐页共用同一个 SW：同路径 register 幂等，不会互相覆盖
  if ('serviceWorker' in navigator) {
    const registerSW = () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* 不支持就当普通网页用 */ }); };
    if (document.readyState === 'complete') registerSW();
    else window.addEventListener('load', registerSW, { once: true });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    INSTALL.prompt = e;
    INSTALL.canInstall = true;
    renderInstallUI();
  });
  window.addEventListener('appinstalled', () => {
    INSTALL.prompt = null;
    INSTALL.canInstall = false;
    INSTALL.installed = true;
    installMarkAsked();
    installPause();
    closeInstallAsk();
    renderInstallUI();
    toast('已安装到本机');
  });
  ['dkInstallBtn', 'dkControlInstall', 'dkFootInstall'].forEach((id) => {
    $(id).addEventListener('click', (e) => { e.stopPropagation(); installRun(); });
  });
  $('dkInstAskOk').addEventListener('click', (e) => { e.stopPropagation(); installRun(); });
  $('dkInstAskLater').addEventListener('click', (e) => { e.stopPropagation(); closeInstallAsk(); toast('好，需要时点菜单栏 ⬇ 即可安装'); });
  $('dkInstAskClose').addEventListener('click', (e) => { e.stopPropagation(); closeInstallAsk(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('dkInstAsk').hidden) closeInstallAsk();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') installPause();
    else installArm();
  });
  renderInstallUI();
  document.body.dataset.installAsk = '0';
  document.body.dataset.installWait = '0';
  installArm();
}
initInstall();

/* 只读调试入口：便于无头浏览器验收 3 分钟计时与安装分支，不影响正常用户 */
window.__dkInstall = {
  state: INSTALL,
  fire: () => { installPause(); INSTALL.remaining = 0; INSTALL.autoDone = false; showInstallAsk(true); },
  arm: installArm, pause: installPause, run: installRun, close: closeInstallAsk,
};
