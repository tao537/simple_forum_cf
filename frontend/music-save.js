/* ============================================================
   music-save.js — 苦海音乐 PWA 引导 + 歌单保存工具，仅 music.html 引用。
   不改播放引擎、不改 common.js、不碰后端；不引外部 CDN / 字体 / 库。
   与 music.html 内联脚本共用同一份 music-playlists.js 模块实例（同 URL）。
   新增于 2026-12-17。
   ============================================================ */

import { Playlists } from '/music-playlists.js?v=20261112';

const $ = (id) => document.getElementById(id);
const HINT_KEY = 'ms_hint_closed_v1';
const STORE_KEY = 'music_playlists_v2';
const MAX_LISTS = 10;
const MAX_SONGS_PER_LIST = 100;
const MAX_SONGS_TOTAL = 500;

function status(msg) {
  const el = $('msSaveStatus');
  if (!el) return;
  el.textContent = msg;
  clearTimeout(status._t);
  status._t = setTimeout(() => { el.textContent = ''; }, 3500);
}
function toast(msg, isErr = false) {
  if (typeof window.toastMsg === 'function') window.toastMsg(msg, isErr);
  status(isErr ? '⚠ ' + msg : msg);
}

/* ---------- 1. Service Worker：仅音乐页注册 ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* 不支持/被拦就当普通网页用 */ });
  });
}

/* ---------- 2. 添加到主屏幕：Android / iOS / 微信 ---------- */
const UA = navigator.userAgent || '';
const isWeChat = /MicroMessenger/i.test(UA);
const isiOS = /iPad|iPhone|iPod/.test(UA) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  navigator.standalone === true;
let deferredPrompt = null;

function renderInstall() {
  const text = $('msInstallText');
  const btn = $('msInstallBtn');
  if (!text || !btn) return;

  if (standalone) {
    text.textContent = '已添加到主屏幕，正在以独立窗口运行。离线也能打开这一页。';
    btn.hidden = true;
    return;
  }
  if (isWeChat) {
    text.textContent = '微信内：点右上角 … → 在浏览器打开 → 再「添加到主屏幕」。微信内置浏览器不支持直接安装。';
    btn.hidden = true;
    return;
  }
  if (isiOS) {
    text.textContent = 'iOS / iPadOS：点底部「分享」按钮 → 选「添加到主屏幕」。';
    btn.hidden = true;
    return;
  }
  if (deferredPrompt) {
    text.textContent = 'Android：点右侧按钮安装到桌面，离线也能打开这一页。';
    btn.textContent = '安装到桌面';
    btn.hidden = false;
    return;
  }
  text.textContent = '把苦海音乐添加到主屏幕，下次一点就到；浏览器菜单里选「安装应用 / 添加到主屏幕」。';
  btn.textContent = '添加到主屏幕';
  btn.hidden = false;
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  renderInstall();
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  $('msInstallText').textContent = '已安装到桌面，下次从主屏幕图标直接打开。';
  $('msInstallBtn').hidden = true;
  toast('已添加到主屏幕');
});
$('msInstallBtn').addEventListener('click', async () => {
  if (!deferredPrompt) {
    toast('在浏览器菜单里选「安装应用 / 添加到主屏幕」即可');
    return;
  }
  const p = deferredPrompt;
  deferredPrompt = null;
  try {
    await p.prompt();
    const choice = await p.userChoice;
    toast(choice && choice.outcome === 'accepted' ? '正在安装到桌面…' : '已取消安装');
  } catch (e) { toast('安装被浏览器拦下，请用浏览器菜单手动添加', true); }
  renderInstall();
});
renderInstall();

/* ---------- 3. 首次访问轻提示 ---------- */
(function initHint() {
  const box = $('msHint');
  let closed = false;
  try { closed = localStorage.getItem(HINT_KEY) === '1'; } catch (e) { /* 隐私模式忽略 */ }
  if (closed) box.hidden = true;
  $('msHintClose').addEventListener('click', () => {
    box.hidden = true;
    try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* 忽略 */ }
  });
})();

/* ---------- 4. 歌单数据读写（沿用 music_playlists_v2 结构） ---------- */
function readStore() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (d && Array.isArray(d.lists) && d.lists.length) return d;
  } catch (e) { /* 坏数据就退回模块快照 */ }
  return {
    lists: Playlists.all().map((l) => ({ id: l.id, name: l.name, createdAt: l.createdAt, songs: l.songs.slice() })),
    active: Playlists.active().id,
  };
}
function stamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function exportPayload() {
  const d = readStore();
  return {
    app: 'kuhai-music',
    version: 1,
    exportedAt: new Date().toISOString(),
    lists: d.lists.map((l) => ({
      id: l.id, name: l.name, createdAt: l.createdAt,
      songs: (Array.isArray(l.songs) ? l.songs : []).slice(),
    })),
    active: d.active,
  };
}

$('msExport').addEventListener('click', () => {
  try {
    const blob = new Blob([JSON.stringify(exportPayload(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kuhai-music-playlists-${stamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    const d = readStore();
    toast(`已导出 ${d.lists.length} 张歌单 / ${d.lists.reduce((n, l) => n + (l.songs || []).length, 0)} 首歌`);
  } catch (e) { toast('导出失败：' + e.message, true); }
});

/* ---------- 5. 导入（文件或粘贴），只走 Playlists 现有 API ---------- */
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
function cleanSong(s) {
  if (!s || typeof s !== 'object') return null;
  const id = String(s.id ?? s.name ?? '').slice(0, 200);
  const name = str(s.name, 200);
  if (!id && !name) return null;
  return {
    id: id || name,
    name: name || '未知歌曲',
    artist: str(s.artist, 200),
    artwork: str(s.artwork, 500),
    preview: str(s.preview, 500),
    urlId: str(s.urlId, 200),
    source: ['netease', 'spotify'].includes(s.source) ? s.source : 'netease',
  };
}
function normalize(raw) {
  let lists = [];
  if (Array.isArray(raw)) lists = [{ name: '导入的歌单', songs: raw }];
  else if (raw && Array.isArray(raw.lists)) lists = raw.lists;
  else if (raw && Array.isArray(raw.songs)) lists = [raw];
  else throw new Error('没认出歌单格式，需要导出的 JSON 或歌单数组');
  return lists.slice(0, MAX_LISTS).map((l) => ({
    name: String(l && l.name ? l.name : '导入的歌单').slice(0, 20),
    songs: (Array.isArray(l && l.songs) ? l.songs : [])
      .slice(0, MAX_SONGS_PER_LIST).map(cleanSong).filter(Boolean),
  }));
}
function doImport(text) {
  let lists;
  try { lists = normalize(JSON.parse(text)); }
  catch (e) { toast('导入失败：' + e.message, true); return; }

  const beforeId = Playlists.active().id;
  let newLists = 0, newSongs = 0, budget = MAX_SONGS_TOTAL;
  try {
    for (const l of lists) {
      let target = Playlists.all().find((x) => x.name === l.name);
      if (!target) { target = Playlists.create(l.name); if (target) newLists++; }
      if (!target) continue;
      for (const s of l.songs) {
        if (budget-- <= 0) break;
        if (Playlists.addSong(s, target.id) === 'added') newSongs++;
      }
    }
    if (Playlists.all().some((x) => x.id === beforeId)) Playlists.setActive(beforeId);
    status(`导入完成：+${newLists} 张歌单 / +${newSongs} 首歌`);
    toast(`导入完成：新增 ${newLists} 张歌单、${newSongs} 首歌`);
  } catch (e) { toast('导入中断：' + e.message, true); }
}

$('msImportFile').addEventListener('click', () => $('msFile').click());
$('msFile').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  try { doImport(await f.text()); } catch (err) { toast('读取文件失败：' + err.message, true); }
  e.target.value = '';
});
$('msPasteToggle').addEventListener('click', () => {
  const box = $('msPasteBox');
  box.hidden = !box.hidden;
  if (!box.hidden) $('msPaste').focus();
});
$('msPasteGo').addEventListener('click', () => {
  const v = $('msPaste').value.trim();
  if (!v) { toast('先粘贴 JSON 内容', true); return; }
  doImport(v);
});

/* ---------- 6. 复制清单 / 复制本页链接 ---------- */
async function copyText(text, okMsg) {
  let ok = false;
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('no clipboard api');
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = !!document.execCommand('copy'); } catch (err) { /* 忽略 */ }
    ta.remove();
  }
  if (ok) { toast(okMsg); return; }
  // 最后兜底：把内容放进粘贴框并选中，让用户手动复制，不报红色错误
  $('msPasteBox').hidden = false;
  $('msPaste').value = text;
  $('msPaste').focus();
  $('msPaste').select();
  status('浏览器不允许自动复制，已选中内容，按 Ctrl/长按复制');
  toast('已把内容放到粘贴框并选中，手动复制即可');
}
function plainList() {
  const d = readStore();
  const total = d.lists.reduce((n, l) => n + (l.songs || []).length, 0);
  const lines = [`苦海音乐 · 歌单清单（${stamp()}）`, `共 ${d.lists.length} 张歌单 / ${total} 首`, ''];
  d.lists.forEach((l) => {
    const songs = Array.isArray(l.songs) ? l.songs : [];
    lines.push(`【${l.name}】${songs.length} 首`);
    songs.forEach((s, i) => lines.push(`${i + 1}. ${s.name || '未知歌曲'}${s.artist ? ' - ' + s.artist : ''}`));
    lines.push('');
  });
  lines.push('歌单保存在本机浏览器，清缓存 / 换设备会丢，可在音乐页导出 JSON 备份。');
  return lines.join('\n');
}
$('msCopyList').addEventListener('click', () => {
  copyText(plainList(), '歌单清单已复制到剪贴板').catch((e) => toast(e.message, true));
});
$('msCopyLink').addEventListener('click', () => {
  copyText(location.href.split('#')[0], '本页链接已复制').catch((e) => toast(e.message, true));
});
