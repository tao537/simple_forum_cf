// 共享的登录态管理：localStorage 存储 token 与用户信息
const TOKEN_KEY = 'forum_token';
const USER_KEY = 'forum_user';

export const auth = {
  getToken() { return localStorage.getItem(TOKEN_KEY) || ''; },
  getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
    catch { return null; }
  },
  isLoggedIn() { return !!this.getToken(); },
  set(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  // 仅刷新用户资料（昵称/角色），保留现有 token
  updateUser(user) {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  nickname() {
    const u = this.getUser();
    return u ? (u.nickname || u.username) : '';
  },
};

// ===== 后端地址配置 =====
// 线上 API（后端 Worker，独立子域名，国内可访问）
export const API_BASE = 'https://api.kuhai.de5.net';
// 本地 API（Linux 上 npx wrangler dev 的默认端口是 8787）
const LOCAL_API_BASE = 'http://localhost:8787';
// 本地前端调试时是否调用本地后端：true = 本地前端→本地后端；false = 本地前端→线上
const USE_LOCAL_API = false;

export function resolveBaseUrl() {
  if (window.location.protocol === 'file:') return LOCAL_API_BASE;
  const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (localHost && USE_LOCAL_API) return LOCAL_API_BASE;
  return API_BASE;
}

// 统一的请求封装：自动附带 token
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 统一请求内核：15 秒超时；对幂等的 GET/HEAD 请求在「网络错误/超时/5xx/429」时自动重试，
// 退避 600ms、1500ms。写操作（POST/PUT/PATCH/DELETE）绝不重试，避免重复提交。
// 这样首屏因代理抖动/冷启动而偶发失败时能自动恢复，不必手动刷新页面。
async function requestCore(fullUrl, opts, headers, token, gateToken) {
  if (token) headers.Authorization = `Bearer ${token}`;
  if (gateToken) headers['X-Gate-Token'] = `Bearer ${gateToken}`;
  if (opts.body && !(opts.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const method = (opts.method || 'GET').toUpperCase();
  const canRetry = method === 'GET' || method === 'HEAD';
  const delays = [600, 1500];
  let lastErr = new Error('请求失败');
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let res;
    try {
      res = await fetch(fullUrl, { ...opts, headers, signal: controller.signal });
    } catch (e) {
      clearTimeout(timer);
      lastErr = controller.signal.aborted ? new Error('请求超时，请稍后重试') : e;
      if (canRetry && attempt < delays.length) { await sleep(delays[attempt]); continue; }
      throw lastErr;
    }
    clearTimeout(timer);
    // 服务端临时错误（5xx/429）才重试；4xx（401/403/404 等）直接按失败处理
    if (canRetry && (res.status >= 500 || res.status === 429) && attempt < delays.length) {
      try { if (res.body && res.body.cancel) await res.body.cancel(); } catch { /* 忽略 */ }
      await sleep(delays[attempt]);
      continue;
    }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  }
  throw lastErr;
}

export async function api(url, opts = {}) {
  const baseUrl = resolveBaseUrl();
  const fullUrl = `${baseUrl}${url}`;
  const headers = { ...(opts.headers || {}) };
  return requestCore(fullUrl, opts, headers, auth.getToken());
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function parseImages(images) {
  try {
    const arr = typeof images === 'string' ? JSON.parse(images || '[]') : (images || []);
    return Array.isArray(arr) ? arr.filter(Boolean) : [];
  } catch { return []; }
}

// ================================================================
//  娱乐游戏站（账号已与苦海论坛统一：SSO）
//  门禁：统一访问密码 → 服务端签发 scope=game 的门禁 token（X-Gate-Token）
//  登录态：复用统一 auth（forum_token / forum_user），论坛登录后游戏站自动识别
//  未登录发帖/评论用访客昵称，点赞用本地访客标识
// ================================================================
const GAME_TOKEN_KEY = 'game_token';
const GAME_NICK_KEY = 'game_nick';
const GAME_VISITOR_KEY = 'game_visitor';

export const gameAuth = {
  // 门禁 token（scope=game）
  getToken() { return localStorage.getItem(GAME_TOKEN_KEY) || ''; },
  isEntered() { return !!this.getToken(); },
  setToken(t) { localStorage.setItem(GAME_TOKEN_KEY, t); },
  // 登录态：统一 auth（SSO）
  user() { return auth.getUser(); },
  setLogin(token, user) { auth.set(token, user); },
  refreshUser(u) { auth.updateUser(u); },
  isLoggedIn() { return auth.isLoggedIn(); },
  isAdmin() { const u = auth.getUser(); return !!u && u.role === 'admin'; },
  // 退出游戏站：只清门禁，保留统一登录态（论坛仍登录）
  clear() { localStorage.removeItem(GAME_TOKEN_KEY); },
  nickname() { return auth.nickname() || localStorage.getItem(GAME_NICK_KEY) || ''; },
  setNickname(n) { localStorage.setItem(GAME_NICK_KEY, String(n || '').slice(0, 20)); },
  visitorId() {
    let v = localStorage.getItem(GAME_VISITOR_KEY);
    if (!v) {
      v = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(GAME_VISITOR_KEY, v);
    }
    return v;
  },
};

// 游戏站请求封装：
//   X-Gate-Token 带门禁 token（game_token，scope=game）；
//   Authorization 带统一登录 token（SSO：论坛登录或游戏登录都存 forum_token）。
export async function gameApi(url, opts = {}) {
  const baseUrl = resolveBaseUrl();
  const fullUrl = `${baseUrl}${url}`;
  const headers = { ...(opts.headers || {}) };
  return requestCore(fullUrl, opts, headers, auth.getToken(), gameAuth.getToken());
}

// ==================== 界面显示设置（管理员后台可配置）====================
const SETTINGS_KEY = 'forum_settings';
const DEFAULT_SETTINGS = {
  cardSize: 'large',        // large | medium | small
  density: 'comfortable',   // comfortable | compact
  imageMaxWidth: 1280,      // 图片最大宽度 px
  imageQuality: 0.8,        // 压缩质量
  thumbnailSize: 300,       // 缩略图尺寸
};
let displaySettings = null;

function injectSettingsStyle() {
  if (document.getElementById('settingsStyle')) return;
  const style = document.createElement('style');
  style.id = 'settingsStyle';
  style.textContent = `
    /* 帖子卡片大小 */
    body[data-card-size="small"] .post { padding: 11px 14px; }
    body[data-card-size="small"] .post-title { font-size: 14.5px; margin-bottom: 5px; }
    body[data-card-size="small"] .post-summary { -webkit-line-clamp: 1 !important; font-size: 13px; margin-bottom: 7px; }
    body[data-card-size="small"] .thumbs img { width: 54px; height: 54px; }
    body[data-card-size="small"] .post-meta { font-size: 11.5px; gap: 12px; }
    body[data-card-size="medium"] .post { padding: 15px 17px; }
    body[data-card-size="medium"] .post-title { font-size: 16px; }
    body[data-card-size="large"] .post { padding: 18px 20px; }
    /* 布局密度 */
    body[data-density="compact"] .post { margin-bottom: 8px; }
    body[data-density="compact"] .post-summary { margin-bottom: 6px; }
    body[data-density="compact"] .post-meta { gap: 12px; }
    body[data-density="compact"] .post-title { margin-bottom: 5px; }
    /* 游戏卡片大小（游戏板块） */
    body[data-card-size="small"] .game-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
    body[data-card-size="medium"] .game-grid { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); }
    body[data-card-size="large"] .game-grid { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }
  `;
  document.head.appendChild(style);
}

function applyDisplaySettings(s) {
  const settings = { ...DEFAULT_SETTINGS, ...s };
  injectSettingsStyle();
  document.body.dataset.cardSize = settings.cardSize;
  document.body.dataset.density = settings.density;
  return settings;
}

// 加载并应用显示设置：先用本地缓存立即应用，再拉取后端更新
export async function loadDisplaySettings() {
  try {
    const cached = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (cached) applyDisplaySettings(cached);
  } catch { /* 无缓存 */ }
  try {
    const data = await api('/api/settings');
    displaySettings = applyDisplaySettings(data.settings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(displaySettings));
  } catch { /* 拉取失败则沿用缓存/默认 */ }
  return displaySettings;
}

export function getDisplaySettings() {
  return displaySettings || { ...DEFAULT_SETTINGS };
}

// ==================== 图片上传前压缩 ====================
// 固定参数（不再读后台显示设置）：最长边 1600px、JPEG 质量 0.75
const UPLOAD_MAX_EDGE = 1600;            // 最长边（宽高取大者）
const UPLOAD_QUALITY = 0.75;             // JPEG 压缩质量
const SKIP_COMPRESS_BYTES = 500 * 1024;  // 小于 500KB 的图跳过压缩直传

export async function processImageForUpload(file) {
  // GIF / SVG 不做 canvas 压缩，原样返回
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  // 已经足够小，直接上传
  if (file.size < SKIP_COMPRESS_BYTES) return file;

  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    const longest = Math.max(width, height);          // 按最长边判断
    if (longest > UPLOAD_MAX_EDGE) {
      const scale = UPLOAD_MAX_EDGE / longest;        // 竖图/长图同样会被缩
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', UPLOAD_QUALITY));
    bitmap.close?.();
    // 压缩后反而更大则回退原图
    if (blob && blob.size < file.size) {
      const base = (file.name || 'image').replace(/\.[^.]+$/, '');
      return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
    }
  } catch { /* 压缩失败则回退原图 */ }
  return file;
}

// 渲染带 @提及 高亮的文本（先转义，再高亮 @用户名）
export function renderMentions(text) {
  let html = escapeHtml(text);
  html = html.replace(/@([\u4e00-\u9fa5\w]{2,30})/g, '<span class="mention">@$1</span>');
  return html;
}

// ================================================================
//  轻量 Markdown 渲染（帖子正文）
//
//  为什么需要：AI/云端生成的正文本就是 Markdown（## 小节、- 列表、
//  ![](图)），而页面此前只做 escapeHtml → 整段 Markdown 以源码形式
//  显示出来（`## 🖼 游戏截图`、`![](https://.../img/xxx)` 全是字面量）。
//
//  安全原则：**先整体转义，再只还原白名单语法**。
//  绝不能写成 innerHTML = content —— 那会重新打开 359e712 修掉的
//  存储型 XSS。这里所有输出标签都是本函数自己生成的固定结构，
//  文本内容一律来自转义后的串。
// ================================================================

// 图片白名单：与后端 sanitizeImages / GET /img/:id 用同一套规则，
// 不在白名单里的图片一律降级成纯文本（连请求都不发出去）。
const MD_IMG_RE = /^(\/img\/|https:\/\/api\.kuhai\.de5\.net\/img\/)[A-Za-z0-9._-]{1,120}$/;

/** 只放行 http(s) / 站内相对路径 / mailto，挡掉 javascript:、data: 之类 */
function mdSafeHref(url) {
  if (/^https?:\/\//i.test(url)) return url;
  if (/^mailto:/i.test(url)) return url;
  if (/^\/[^/]/.test(url)) return url;
  return '';
}

// 行内语法。顺序要紧：图片排在链接前面（`![` 里也含 `[`），加粗排在斜体前面，
// 裸 URL（如「网盘链接：https://…」）放最后，避免抢先匹配。
const MD_INLINE_RE = /!\[(?<imgAlt>[^\]]*)\]\((?<imgUrl>[^)\s]+)\)|\[(?<linkText>[^\]]*)\]\((?<linkUrl>[^)\s]+)\)|`(?<code>[^`\n]+)`|\*\*(?<boldA>[^*]+)\*\*|__(?<boldB>[^_]+)__|~~(?<del>[^~]+)~~|\*(?<emA>[^*\n]+)\*|_(?<emB>[^_\n]+)_|@(?<mention>[\u4e00-\u9fa5\w]{2,30})|(?<auto>https?:\/\/[A-Za-z0-9\-._~:\/?#\[\]@!$&'()*+,;=%]+)/g;

/** 裸 URL 结尾常跟着中文标点或右括号，这些不算链接的一部分 */
const MD_URL_TAIL_RE = /[.,;:!?，。；：！？、）)】」』'"]+$/;

/** 渲染一行里的行内语法；入参必须已经是转义过的文本 */
function mdInline(escaped, mentions) {
  let out = '';
  let last = 0;
  let m;
  MD_INLINE_RE.lastIndex = 0;
  while ((m = MD_INLINE_RE.exec(escaped)) !== null) {
    if (m.index > last) out += escaped.slice(last, m.index);
    const g = m.groups;
    if (g.imgUrl !== undefined) {
      out += MD_IMG_RE.test(g.imgUrl)
        ? `<img src="${g.imgUrl}" alt="${g.imgAlt}" loading="lazy">`
        : (g.imgAlt || g.imgUrl);
    } else if (g.linkUrl !== undefined) {
      const href = mdSafeHref(g.linkUrl);
      out += href
        ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${g.linkText || href}</a>`
        : `${g.linkText || ''}${g.linkUrl}`;
    } else if (g.code !== undefined) {
      out += `<code>${g.code}</code>`;
    } else if (g.boldA !== undefined || g.boldB !== undefined) {
      out += `<strong>${g.boldA ?? g.boldB}</strong>`;
    } else if (g.del !== undefined) {
      out += `<del>${g.del}</del>`;
    } else if (g.emA !== undefined || g.emB !== undefined) {
      out += `<em>${g.emA ?? g.emB}</em>`;
    } else if (g.mention !== undefined && mentions) {
      out += `<span class="mention">@${g.mention}</span>`;
    } else if (g.auto !== undefined) {
      const tail = (g.auto.match(MD_URL_TAIL_RE) || [''])[0];
      const url = tail ? g.auto.slice(0, -tail.length) : g.auto;
      out += url && mdSafeHref(url)
        ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${tail}`
        : m[0];
    } else {
      out += m[0];
    }
    last = m.index + m[0].length;
  }
  return out + escaped.slice(last);
}

/**
 * 把 Markdown 正文渲染成安全 HTML。
 * 支持：`#` 标题、`-` / `1.` 列表、`>` 引用、``` 代码块、`---` 分隔线、
 *       **粗体**、*斜体*、~~删除线~~、`` `行内代码` ``、[文字](链接)、![](图片)
 * @param {string} text 原始正文
 * @param {{ mentions?: boolean }} [opts] mentions=true 时高亮 @某人（论坛用）
 * @returns {string} 可直接放进 innerHTML 的安全 HTML
 */
export function renderMarkdown(text, opts = {}) {
  const mentions = !!(opts && opts.mentions);
  const src = escapeHtml(String(text ?? '')).replace(/\r\n?/g, '\n');
  if (!src.trim()) return '';

  const out = [];
  let list = '';          // '' | 'ul' | 'ol'
  let fence = false;      // 是否在 ``` 代码块里
  let code = [];
  const closeList = () => { if (list) { out.push(`</${list}>`); list = ''; } };
  const openList = (t) => { if (list !== t) { closeList(); out.push(`<${t}>`); list = t; } };

  for (const line of src.split('\n')) {
    if (/^\s*```/.test(line)) {
      if (fence) { out.push(`<pre><code>${code.join('\n')}</code></pre>`); code = []; fence = false; }
      else { closeList(); fence = true; }
      continue;
    }
    if (fence) { code.push(line); continue; }
    if (!line.trim()) { closeList(); continue; }

    // 标题：只从 h2 起，避免和页面自己的 h1（帖子标题）抢层级
    const h = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (h) {
      closeList();
      const lv = Math.min(Math.max(h[1].length, 2), 6);
      out.push(`<h${lv}>${mdInline(h[2], mentions)}</h${lv}>`);
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { closeList(); out.push('<hr>'); continue; }

    const ul = line.match(/^\s*[-*+]\s+(.+)$/);
    if (ul) { openList('ul'); out.push(`<li>${mdInline(ul[1], mentions)}</li>`); continue; }

    const ol = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (ol) { openList('ol'); out.push(`<li>${mdInline(ol[1], mentions)}</li>`); continue; }

    // `>` 已被 escapeHtml 转成 `&gt;`
    const bq = line.match(/^\s*&gt;\s?(.*)$/);
    if (bq) { closeList(); out.push(`<blockquote>${mdInline(bq[1], mentions)}</blockquote>`); continue; }

    closeList();
    out.push(`<p>${mdInline(line, mentions)}</p>`);
  }
  if (fence) out.push(`<pre><code>${code.join('\n')}</code></pre>`);
  closeList();
  return out.join('');
}

// 统一导航栏渲染：登录态 + 通知铃铛
export function renderNav(elId = 'navRight', opts = {}) {
  // 首次渲染时自动加载并应用全站显示设置
  if (!window.__settingsBooted) { window.__settingsBooted = true; loadDisplaySettings(); }

  // 苦海论坛 / 娱乐游戏 跨站点切换链接
  const cross = opts.site === 'game'
    ? `<a class="link" href="/forum.html">⌬ 苦海</a>`
    : `<a class="link" href="/game.html">◈ 娱乐</a>`;
  // 站内导航页（本站入口 + 常用站点索引），所有带顶栏的页面都能一键到
  const navEntry = `<a class="link" href="/nav.html">🧭 导航</a>`;

  const box = document.getElementById(elId);
  if (!auth.isLoggedIn()) {
    const here = encodeURIComponent(location.pathname + location.search);
    box.innerHTML = `${cross}${navEntry}<a class="link" href="/login.html?redirect=${here}">登录 / 注册</a>`;
    return;
  }
  const u = auth.getUser();
  const nick = u.nickname || u.username;
  const initial = (nick[0] || '?').toUpperCase();
  const bell = opts.withBell !== false
    ? `<a class="bell" href="/notifications.html" title="消息通知">🔔<span class="bell-count" id="bellCount"></span></a>`
    : '';
  const admin = u.role === 'admin'
    ? `<a class="link" href="/admin.html">⚙️ 管理</a>` : '';
  box.innerHTML = `
    ${cross}
    ${navEntry}
    ${bell}
    ${admin}
    <a class="user-chip" href="/user.html?id=${u.id}">
      <span class="avatar">${escapeHtml(initial)}</span>${escapeHtml(nick)}
    </a>
    <span class="logout" onclick="logout()">退出</span>`;
  if (opts.withBell !== false) refreshUnread();
}

export async function refreshUnread() {
  const el = document.getElementById('bellCount');
  if (!el || !auth.isLoggedIn()) return;
  try {
    const data = await api('/api/notifications/unread');
    const n = data.count || 0;
    el.textContent = n > 0 ? (n > 99 ? '99+' : n) : '';
    el.style.display = n > 0 ? 'flex' : 'none';
  } catch { /* 静默 */ }
}

export function logoutAction(reload = true) {
  auth.clear();
  if (reload) location.reload();
}

// ===== 动态壁纸背景（全站共用，苦海主题）=====
const BG_IMAGES = [
  '/wallpapers/kuhai-sea-v2.jpg',
  '/wallpapers/kuhai-sea.jpg',
];

// 动态背景：多张壁纸缓慢交叉淡入轮播
// 游戏站动漫壁纸（GAL 风格原创少女，梦幻动漫天空）
export const GAME_WALLPAPERS = [
  'https://aka.doubaocdn.com/s/BVF9UjeF0Z',
  'https://aka.doubaocdn.com/s/BcuNLgh1f7',
  'https://aka.doubaocdn.com/s/Fqa78kXVFI',
  'https://aka.doubaocdn.com/s/qsUV2xK1SE',
];

// 门禁页随机选一张壁纸（覆盖 CSS 里的默认背景）
export function setGateWallpaper(selector = '.gate') {
  const el = document.querySelector(selector);
  if (!el) return;
  const url = GAME_WALLPAPERS[Math.floor(Math.random() * GAME_WALLPAPERS.length)];
  el.style.backgroundImage =
    `radial-gradient(ellipse at 50% 30%, rgba(109,40,217,.55), rgba(15,10,35,.82)), url('${url}')`;
  el.style.backgroundSize = 'cover';
  el.style.backgroundPosition = 'center';
}

export function initAnimatedBackground(opts = {}) {
  let bgEl = document.getElementById('animated-bg');
  if (bgEl && bgEl.dataset.init === '1') return; // 已初始化
  const images = opts.images || BG_IMAGES;
  const interval = opts.interval || 9000;

  // 创建背景层
  if (!bgEl) {
    const div = document.createElement('div');
    div.id = 'animated-bg';
    div.innerHTML = images.map((src, i) =>
      `<div class="abg-layer" style="background-image:url('${src}')" data-i="${i}"></div>`
    ).join('');
    document.body.prepend(div);
    bgEl = div;
  }
  const layers = bgEl.querySelectorAll('.abg-layer');
  if (!layers.length) return;
  bgEl.dataset.init = '1';
  let current = 0;
  layers[current].classList.add('show');
  setInterval(() => {
    const next = (current + 1) % layers.length;
    layers[current].classList.remove('show');
    layers[next].classList.add('show');
    current = next;
  }, interval);
}

// ===== 全站音乐状态（音乐页大播放器 ↔ 右下角小播放器共用）=====
// 两边都读写 music_now，并监听变更事件，做到「哪边播，另一边都是同一首」
const MUSIC_NOW_KEY = 'music_now';
const MUSIC_EVT = 'music-now-change';
const MUSIC_PLAYLIST_KEY = 'music_playlist'; // 音乐页维护的歌单

export function readMusicNow() {
  try { return JSON.parse(localStorage.getItem(MUSIC_NOW_KEY) || 'null'); } catch { return null; }
}

export function writeMusicNow(patch) {
  const next = { ...(readMusicNow() || {}), ...patch, updatedAt: Date.now() };
  try { localStorage.setItem(MUSIC_NOW_KEY, JSON.stringify(next)); } catch { /* 忽略 */ }
  window.dispatchEvent(new CustomEvent(MUSIC_EVT, { detail: next }));
  return next;
}

export function onMusicNow(handler) {
  const fire = (s) => { if (s && s.song) handler(s); };
  window.addEventListener(MUSIC_EVT, (e) => fire(e.detail));
  window.addEventListener('storage', (e) => { if (e.key === MUSIC_NOW_KEY) fire(readMusicNow()); });
}

// 音乐页的歌单（小播放器优先用它，没有才用页面自带的 tracks）
export function readMusicPlaylist() {
  try {
    const arr = JSON.parse(localStorage.getItem(MUSIC_PLAYLIST_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

// 解析播放地址：本地 tracks 带 url 直接用；网易云歌曲走后端 Worker 代理换取直链
export async function resolveMusicUrl(song) {
  if (!song) return '';
  if (song.url) return song.url;
  if (song.preview) return song.preview;
  if (!song.urlId) return '';
  try {
    const r = await fetch(`${API_BASE}/api/music/url?source=${encodeURIComponent(song.source || 'netease')}&id=${encodeURIComponent(song.urlId)}`);
    const d = await r.json();
    return d?.url || '';
  } catch { return ''; }
}

// ===== 背景音乐播放器（全站共用）=====
export function initMusicPlayer(opts = {}) {
  if (document.getElementById('music-fab') || !opts.tracks?.length) return;
  const tracks = opts.tracks;
  const fab = document.createElement('div');
  fab.id = 'music-fab';
  fab.className = 'music-fab';
  fab.innerHTML = `
    <div class="music-main">
      <div class="music-cover">🎵</div>
      <div class="music-info">
        <div class="music-title" id="musicSong">♫ 未播放</div>
        <div class="music-progress"><div class="music-bar" id="musicBar"></div></div>
      </div>
      <div class="music-btns">
        <button onclick="window.__musicPrev()" title="上一首">⏮</button>
        <button onclick="window.__musicToggle()" id="musicPlayBtn" title="播放/暂停">▶</button>
        <button onclick="window.__musicNext()" title="下一首">⏭</button>
      </div>
      <button class="music-expand" onclick="window.__musicTogglePanel()" title="播放列表">☰</button>
    </div>
    <div class="music-panel" id="musicPanel">
      <div class="music-panel-head">
        <b>播放列表</b>
        <button onclick="window.__musicTogglePanel()">×</button>
      </div>
      <div class="music-search">
        <input type="text" id="musicSearchInput" placeholder="搜索网易云歌曲..." />
        <button onclick="window.__musicSearch()">搜索</button>
      </div>
      <div class="music-tracks" id="musicTracks"></div>
      <div class="music-search-result" id="musicSearchResult"></div>
    </div>`;
  document.body.appendChild(fab);

  // 样式
  const style = document.createElement('style');
  style.textContent = `
    #animated-bg { position: fixed; inset: 0; z-index: -1; overflow: hidden; background: #0f172a; }
    .abg-layer { position: absolute; inset: 0; background-size: cover; background-position: center;
                 opacity: 0; transition: opacity 3.2s ease-in-out; }
    .abg-layer.show { opacity: 1; }
    .music-fab { position: fixed; right: 20px; bottom: 20px; z-index: 100; }
    .music-main { display: flex; align-items: center; gap: 12px; padding: 12px 16px;
                  background: rgba(15,23,42,.88); backdrop-filter: blur(16px);
                  border-radius: 18px; box-shadow: 0 12px 40px rgba(0,0,0,.5);
                  border: 1px solid rgba(255,255,255,.08); min-width: 320px; }
    .music-cover { width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
                   background: linear-gradient(135deg,#3b82f6,#8b5cf6);
                   display: flex; align-items: center; justify-content: center; font-size: 20px;
                   box-shadow: 0 4px 12px rgba(59,130,246,.4); }
    .music-fab.playing .music-cover { animation: music-spin 4s linear infinite; }
    @keyframes music-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .music-info { flex: 1; min-width: 0; }
    .music-title { font-size: 13px; color: #e2e8f0; white-space: nowrap; overflow: hidden;
                   text-overflow: ellipsis; margin-bottom: 6px; }
    .music-progress { height: 4px; background: rgba(255,255,255,.12); border-radius: 2px; cursor: pointer; }
    .music-bar { height: 100%; width: 0%; background: linear-gradient(90deg,#3b82f6,#8b5cf6);
                 border-radius: 2px; transition: width .2s linear; }
    .music-btns { display: flex; gap: 6px; }
    .music-btns button { width: 36px; height: 36px; border-radius: 50%; border: none; cursor: pointer;
                         background: rgba(255,255,255,.1); color: #fff; font-size: 14px;
                         transition: all .15s cubic-bezier(.4,0,.2,1); }
    .music-btns button:hover { background: rgba(255,255,255,.2); transform: scale(1.05); }
    .music-btns button:active { transform: scale(.95); }
    #musicPlayBtn { background: linear-gradient(135deg,#3b82f6,#2563eb); width: 40px; height: 40px; font-size: 15px; }
    #musicPlayBtn:hover { background: linear-gradient(135deg,#2563eb,#1d4ed8); }
    .music-expand { width: 28px; height: 28px; border-radius: 8px; border: none; cursor: pointer;
                    background: transparent; color: #94a3b8; font-size: 14px; transition: all .15s; }
    .music-expand:hover { background: rgba(255,255,255,.1); color: #fff; }
    .music-panel { display: none; margin-top: 8px; background: rgba(15,23,42,.95);
                   backdrop-filter: blur(16px); border-radius: 14px; overflow: hidden;
                   border: 1px solid rgba(255,255,255,.08); }
    .music-fab.open .music-panel { display: block; }
    .music-panel-head { display: flex; justify-content: space-between; align-items: center;
                        padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,.08); }
    .music-panel-head b { font-size: 13px; color: #e2e8f0; }
    .music-panel-head button { background: none; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; }
    .music-tracks { max-height: 200px; overflow-y: auto; padding: 8px; }
    .music-tracks button { display: block; width: 100%; text-align: left; padding: 8px 12px;
                           border: none; background: transparent; color: #cbd5e1; font-size: 12px;
                           border-radius: 8px; cursor: pointer; margin-bottom: 2px; }
    .music-tracks button:hover { background: rgba(255,255,255,.08); }
    .music-tracks button.active { background: rgba(59,130,246,.2); color: #60a5fa; }
    .music-search { display: flex; gap: 6px; padding: 8px; border-bottom: 1px solid rgba(255,255,255,.08); }
    .music-search input { flex: 1; padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,.15);
                          background: rgba(255,255,255,.05); color: #fff; font-size: 12px; outline: none; }
    .music-search input:focus { border-color: #3b82f6; }
    .music-search button { padding: 6px 12px; border-radius: 8px; border: none; cursor: pointer;
                           background: linear-gradient(135deg,#3b82f6,#2563eb); color: #fff; font-size: 12px; }
    .music-search-result { max-height: 180px; overflow-y: auto; padding: 8px; }
    .music-search-result button { display: block; width: 100%; text-align: left; padding: 8px 12px;
                                  border: none; background: transparent; color: #e2e8f0; font-size: 12px;
                                  border-radius: 8px; cursor: pointer; margin-bottom: 2px; }
    .music-search-result button:hover { background: rgba(255,255,255,.08); }
    .music-search-result .sr-name { color: #fff; }
    .music-search-result .sr-artist { color: #94a3b8; font-size: 11px; margin-left: 6px; }
  `;
  document.head.appendChild(style);

  // 逻辑
  const audio = new Audio();
  let idx = -1;
  let playing = false;
  let currentUrl = '';
  let nowSong = null; // 当前曲目（来自歌单，或小播放器里直接点播的搜索结果）
  audio.loop = false;

  // 歌单优先用「音乐页」的歌单（音乐页收藏的歌），没有再退回本页自带 tracks
  const shared = readMusicPlaylist();
  const list = (shared.length ? shared : tracks).map((t) => ({ ...t }));

  function snap(song) {
    return {
      id: song.id || song.name,
      name: song.name || '',
      artist: song.artist || '',
      artwork: song.artwork || '',
      preview: song.preview || '',
      urlId: song.urlId || '',
      source: song.source || '',
    };
  }
  function paintActive() {
    [...document.querySelectorAll('#musicTracks button')].forEach((b, j) =>
      b.classList.toggle('active', j === idx));
  }
  function paintTitle() {
    document.getElementById('musicSong').textContent =
      '♫ ' + (nowSong?.name || '未播放') + (nowSong?.artist ? ' - ' + nowSong.artist : '');
  }
  function saveNow(extra = {}) {
    if (!nowSong) return;
    writeMusicNow({ src: 'fab', song: snap(nowSong), url: currentUrl, playing, position: audio.currentTime || 0, ...extra });
  }
  function setPlaying(state) {
    playing = state;
    document.getElementById('musicPlayBtn').textContent = playing ? '⏸' : '▶';
    fab.classList.toggle('playing', playing);
  }

  async function setTrack(i, autoplay = true) {
    if (!list.length) return;
    idx = (i + list.length) % list.length;
    const t = list[idx];
    nowSong = t;
    paintTitle();
    paintActive();
    currentUrl = await resolveMusicUrl(t);
    if (!currentUrl) {
      document.getElementById('musicSong').textContent = '♫ ' + (t.name || '曲目') + '（无播放地址）';
      return;
    }
    audio.src = currentUrl;
    if (autoplay) audio.play().catch(() => {});
    saveNow({ position: 0 });
  }

  // 直接播放某个搜索结果（不加入歌单，但会同步到音乐页）
  async function playStandalone(song) {
    const url = await resolveMusicUrl(song);
    if (!url) {
      document.getElementById('musicSong').textContent = '♫ ' + (song.name || '') + '（无播放地址）';
      return;
    }
    nowSong = song;
    currentUrl = url;
    paintTitle();
    ensureNowInList();
    audio.src = url;
    audio.play().catch(() => {});
    saveNow({ position: 0 });
  }

  window.__musicToggle = async () => {
    if (!audio.src) { await setTrack(idx < 0 ? 0 : idx); return; }
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };
  window.__musicNext = () => setTrack(idx + 1);
  window.__musicPrev = () => setTrack(idx < 0 ? 0 : idx - 1);
  window.__musicTogglePanel = () => fab.classList.toggle('open');

  // 网易云搜索（走后端 Worker 代理，与音乐页同一套接口）
  window.__musicSearch = async () => {
    const kw = document.getElementById('musicSearchInput').value.trim();
    if (!kw) return;
    const resultBox = document.getElementById('musicSearchResult');
    resultBox.innerHTML = '<div style="color:#94a3b8;padding:8px">搜索中...</div>';
    try {
      const r = await fetch(`${API_BASE}/api/music/search?keyword=${encodeURIComponent(kw)}`);
      const d = await r.json();
      const songs = (d?.songs || []).map((x) => ({
        id: x.id,
        name: x.name,
        artist: x.artist,
        urlId: x.urlId,
        source: x.source || 'netease',
      }));
      if (!songs.length) {
        resultBox.innerHTML = '<div style="color:#94a3b8;padding:8px">没找到相关歌曲</div>';
        return;
      }
      window.__musicSearchSongs = songs;
      resultBox.innerHTML = songs.map((s, i) =>
        `<button onclick="window.__musicPlayResult(${i})">
          <span class="sr-name">${escapeHtml(s.name)}</span><span class="sr-artist">${escapeHtml(s.artist)}</span>
        </button>`
      ).join('');
    } catch (e) {
      resultBox.innerHTML = `<div style="color:#f87171;padding:8px">搜索失败：${escapeHtml(e.message)}</div>`;
    }
  };

  window.__musicPlayResult = async (i) => {
    const s = (window.__musicSearchSongs || [])[i];
    if (s) await playStandalone(s);
  };

  // 面板底部：跳到音乐页
  const panelFoot = document.createElement('button');
  panelFoot.textContent = '打开音乐页 →';
  panelFoot.style.cssText =
    'display:block;width:calc(100% - 16px);margin:8px;padding:8px;border-radius:8px;border:none;cursor:pointer;' +
    'background:rgba(59,130,246,.18);color:#93c5fd;font-size:12px';
  panelFoot.onclick = () => { location.href = '/music.html'; };
  document.getElementById('musicPanel').appendChild(panelFoot);

  // 回车搜索
  document.getElementById('musicSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') window.__musicSearch();
  });
  audio.addEventListener('play', () => { setPlaying(true); saveNow(); });
  audio.addEventListener('pause', () => { setPlaying(false); saveNow(); });
  audio.addEventListener('ended', () => { if (list.length) setTrack(idx + 1); });
  let lastSave = 0;
  audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
      document.getElementById('musicBar').style.width = (audio.currentTime / audio.duration * 100) + '%';
    }
    if (playing && Date.now() - lastSave > 3000) { lastSave = Date.now(); saveNow(); }
  });

  // 进度条点击
  const progress = document.querySelector('.music-progress');
  progress.addEventListener('click', (e) => {
    if (!audio.duration) return;
    const rect = progress.getBoundingClientRect();
    audio.currentTime = (e.clientX - rect.left) / rect.width * audio.duration;
    saveNow();
  });

  // 播放列表（音乐页的歌单优先）
  function renderTrackButtons() {
    const tbox = document.getElementById('musicTracks');
    tbox.innerHTML = '';
    list.forEach((t, i) => {
      const b = document.createElement('button');
      b.textContent = (t.name || '曲目 ' + (i + 1)) + (t.artist ? ' - ' + t.artist : '');
      b.onclick = () => setTrack(i);
      tbox.appendChild(b);
    });
    paintActive();
  }
  // 当前播放的歌如果不在歌单里（例如音乐页的热门试听），临时插到列表最前面
  function ensureNowInList() {
    if (!nowSong) return;
    const key = String(nowSong.id || nowSong.name);
    const i = list.findIndex((t) => String(t.id || t.name) === key);
    if (i >= 0) idx = i;
    else { list.unshift(nowSong); idx = 0; renderTrackButtons(); }
    paintActive();
  }
  renderTrackButtons();

  // 恢复上次播放的歌曲和进度（不自动播放，避免被手机浏览器拦截）
  const prev = readMusicNow();
  let restored = false;
  if (prev?.song) {
    nowSong = prev.song;
    currentUrl = prev.url || prev.song.preview || '';
    paintTitle();
    ensureNowInList();
    if (currentUrl) {
      audio.src = currentUrl;
      audio.addEventListener('loadedmetadata', () => {
        try { audio.currentTime = Number(prev.position) || 0; } catch { /* 忽略 */ }
      }, { once: true });
      restored = true;
    }
  }

  // 音乐页/其他标签页改了播放状态 → 小播放器跟着变
  onMusicNow((now) => {
    if (now.src === 'fab' || !now.song) return;
    if (nowSong && String(nowSong.id) === String(now.song.id)) {
      if (now.playing && audio.paused) audio.play().catch(() => {});
      if (!now.playing && !audio.paused) audio.pause();
      if (Math.abs((audio.currentTime || 0) - (Number(now.position) || 0)) > 3) {
        try { audio.currentTime = Number(now.position) || 0; } catch { /* 忽略 */ }
      }
      return;
    }
    nowSong = now.song;
    currentUrl = now.url || now.song.preview || '';
    paintTitle();
    ensureNowInList();
    if (!currentUrl) return;
    audio.src = currentUrl;
    audio.addEventListener('loadedmetadata', () => {
      try { audio.currentTime = Number(now.position) || 0; } catch { /* 忽略 */ }
    }, { once: true });
    if (now.playing) audio.play().catch(() => {});
  });

  // 自动播放：首次用户交互后开播（有上次播放记录时不抢播，交给用户点）
  function tryAutoPlay() {
    if (restored) return;
    if (!audio.src && list.length) setTrack(0);
    else audio.play().catch(() => {});
    document.removeEventListener('click', tryAutoPlay);
    document.removeEventListener('touchstart', tryAutoPlay);
    document.removeEventListener('keydown', tryAutoPlay);
  }
  document.addEventListener('click', tryAutoPlay);
  document.addEventListener('touchstart', tryAutoPlay);
  document.addEventListener('keydown', tryAutoPlay);
}

// ================================================================
//  AI 情绪点歌 DJ（全站悬浮，挂在页面最下方，和小播放器同级）
//  --------------------------------------------------------------
//  为什么放 common.js：用户要求每个页面底部都能调出这个助手，
//  而 common.js 是全站共用模块，挂这里才能做到「一处实现，全站生效」。
//  播放策略：页面上有大播放器（音乐页）时交给它；有小播放器时写 music_now
//  让小播放器播；两者都没有时用自带的 <audio>。
// ================================================================
export function initDjAssistant() {
  if (document.getElementById('djAssist')) return;

  const btn = document.createElement('button');
  btn.id = 'djAssist';
  btn.className = 'dj-assist-btn';
  btn.type = 'button';
  btn.title = 'AI 电台 DJ · 说一句心情，给你配歌';
  btn.setAttribute('aria-label', '打开 AI 心情点歌');
  btn.innerHTML = '<span class="dj-ai-ic">🎧</span><span class="dj-ai-tx"><b>AI 点歌</b><i>说句心情就开播</i></span>';

  const panel = document.createElement('section');
  panel.className = 'dj-assist-panel';
  panel.id = 'djAssistPanel';
  panel.hidden = true;
  panel.innerHTML = `
    <header class="dj-assist-head">
      <span>🎧 苦海电台 · AI DJ</span>
      <button type="button" class="dj-assist-close" title="收起">✕</button>
    </header>
    <div class="dj-assist-body" id="djAssistBody">
      <div class="dj-assist-msg bot">今天什么心情？说一句，我给你配一首。</div>
    </div>
    <div class="dj-assist-songs" id="djAssistSongs"></div>
    <div class="dj-assist-foot">
      <input id="djAssistInput" type="text" maxlength="120" placeholder="例如：今天加班好累" autocomplete="off" />
      <button type="button" class="dj-assist-send" id="djAssistSend">发送</button>
    </div>
    <div class="dj-assist-quota" id="djAssistQuota"></div>`;

  const audio = new Audio();
  audio.preload = 'none';

  const style = document.createElement('style');
  style.textContent = `
    .dj-assist-btn { position: fixed; left: 22px; bottom: 22px; z-index: 100;
      display: inline-flex; align-items: center; gap: 9px; height: 54px; padding: 0 18px 0 7px;
      border-radius: 999px; cursor: pointer; border: 1px solid rgba(125,211,252,.5);
      background: linear-gradient(120deg,#1e3a8a 0%,#2f62bd 46%,#16295c 100%);
      color: #fff; box-shadow: 0 12px 30px rgba(8,20,45,.62), inset 0 0 0 1px rgba(232,195,122,.18);
      transition: transform .18s ease, box-shadow .18s ease; }
    /* 一圈缓慢旋转的渐变光晕，让它在深色底上先被眼睛抓到 */
    .dj-assist-btn::after { content: ''; position: absolute; inset: -4px; border-radius: 999px;
      background: conic-gradient(from 0deg, rgba(125,211,252,0), rgba(125,211,252,.6), rgba(232,195,122,.8), rgba(125,211,252,0));
      filter: blur(7px); opacity: .9; z-index: -1; animation: djSpin 6s linear infinite; }
    .dj-assist-btn:hover { transform: translateY(-2px); box-shadow: 0 18px 38px rgba(8,20,45,.72), inset 0 0 0 1px rgba(232,195,122,.3); }
    .dj-assist-btn:active { transform: translateY(0) scale(.98); }
    .dj-ai-ic { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
      font-size: 19px; line-height: 1; background: radial-gradient(circle at 35% 30%, #7dd3fc, #1e3a8a 68%);
      box-shadow: 0 0 14px rgba(125,211,252,.6), inset 0 0 0 1px rgba(255,255,255,.3); }
    .dj-ai-tx { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.2; white-space: nowrap; }
    .dj-ai-tx b { font-size: 13px; letter-spacing: .14em; color: #e8c37a; }
    .dj-ai-tx i { font-style: normal; font-size: 11px; color: #cfe2ff; opacity: .92; }
    .dj-assist-btn.awake .dj-ai-ic { animation: djPulse 1.9s ease-in-out infinite; }
    @keyframes djSpin { to { transform: rotate(360deg); } }
    @keyframes djPulse {
      0%, 100% { box-shadow: 0 0 10px rgba(125,211,252,.45), inset 0 0 0 1px rgba(255,255,255,.3); }
      50% { box-shadow: 0 0 22px rgba(125,211,252,.95), 0 0 42px rgba(232,195,122,.42), inset 0 0 0 1px rgba(255,255,255,.45); }
    }
    /* 一次性引导气泡：每个会话只弹一次，点它就开面板 */
    .dj-ai-nudge { position: fixed; left: 22px; bottom: 92px; z-index: 100; max-width: 236px;
      padding: 10px 13px; border-radius: 14px 14px 14px 4px; font-size: 12.5px; line-height: 1.55;
      color: #e8eefb; background: rgba(16,33,68,.97); border: 1px solid rgba(125,211,252,.34);
      box-shadow: 0 14px 32px rgba(4,12,28,.62); cursor: pointer; animation: djPop .36s ease both; }
    .dj-ai-nudge[hidden] { display: none; }
    .dj-ai-nudge b { color: #e8c37a; font-weight: 600; }
    .dj-ai-nudge::after { content: ''; position: absolute; left: 20px; bottom: -6px; width: 10px; height: 10px;
      background: inherit; border-right: 1px solid rgba(125,211,252,.34);
      border-bottom: 1px solid rgba(125,211,252,.34); transform: rotate(45deg); }
    @keyframes djPop { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) {
      .dj-assist-btn::after, .dj-assist-btn.awake .dj-ai-ic, .dj-ai-nudge { animation: none; }
    }
    .dj-assist-panel { position: fixed; left: 22px; bottom: 86px; z-index: 101;
      width: min(360px, calc(100vw - 32px)); max-height: min(560px, calc(100vh - 140px));
      display: flex; flex-direction: column; border-radius: 16px; overflow: hidden;
      background: linear-gradient(180deg, rgba(16,33,68,.98), rgba(10,21,44,.98));
      border: 1px solid rgba(125,211,252,.22);
      box-shadow: 0 24px 48px rgba(4,12,28,.68); backdrop-filter: blur(10px); }
    .dj-assist-panel[hidden] { display: none; }
    .dj-assist-head { display: flex; align-items: center; justify-content: space-between;
      padding: 12px 14px; border-bottom: 1px solid rgba(125,211,252,.16);
      background: rgba(30,58,138,.35); font-size: 13px; font-weight: 600; color: #e8c37a; }
    .dj-assist-close { border: 0; background: transparent; color: #93a7c4; cursor: pointer;
      font-size: 14px; padding: 2px 6px; border-radius: 6px; }
    .dj-assist-close:hover { color: #fff; background: rgba(255,255,255,.08); }
    .dj-assist-body { padding: 12px 14px; overflow-y: auto; flex: 1; min-height: 92px; }
    .dj-assist-msg { font-size: 13.5px; line-height: 1.65; margin-bottom: 10px;
      padding: 9px 12px; border-radius: 12px; max-width: 88%; word-break: break-word; }
    .dj-assist-msg.bot { background: rgba(59,130,246,.16); color: #dbeafe; border: 1px solid rgba(59,130,246,.22); }
    .dj-assist-msg.me { background: rgba(232,195,122,.14); color: #f5e7c8;
      border: 1px solid rgba(232,195,122,.26); margin-left: auto; }
    .dj-assist-msg.err { background: rgba(220,38,38,.16); color: #fecaca; border-color: rgba(220,38,38,.3); }
    .dj-assist-songs { padding: 0 14px; }
    .dj-assist-song { display: flex; align-items: center; gap: 10px; width: 100%;
      padding: 8px 10px; margin-bottom: 8px; cursor: pointer; text-align: left;
      background: rgba(255,255,255,.04); border: 1px solid rgba(125,211,252,.14);
      border-radius: 10px; color: #e2e8f0; font-size: 13px; }
    .dj-assist-song:hover { background: rgba(59,130,246,.18); border-color: rgba(125,211,252,.4); }
    .dj-assist-song .pl { color: #7dd3fc; font-size: 12px; }
    .dj-assist-song .meta { display: flex; flex-direction: column; min-width: 0; }
    .dj-assist-song .nm { color: #f1f5f9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dj-assist-song .ar { color: #93a7c4; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dj-assist-empty { font-size: 12.5px; color: #93a7c4; padding: 4px 0 10px; }
    .dj-assist-foot { display: flex; gap: 8px; padding: 10px 14px; border-top: 1px solid rgba(125,211,252,.16); }
    .dj-assist-foot input { flex: 1; min-width: 0; padding: 9px 12px; font-size: 13px;
      background: rgba(8,18,38,.85); color: #e2e8f0; border: 1px solid rgba(125,211,252,.2);
      border-radius: 10px; outline: none; }
    .dj-assist-foot input:focus { border-color: rgba(125,211,252,.55); }
    .dj-assist-send { padding: 9px 16px; font-size: 13px; cursor: pointer; border-radius: 10px; border: 0;
      background: linear-gradient(135deg,#3b82f6,#1e3a8a); color: #fff; }
    .dj-assist-send:disabled { opacity: .55; cursor: default; }
    .dj-assist-quota { padding: 0 14px 10px; font-size: 11.5px; color: #6f84a3; text-align: right; }
    @media (max-width: 720px) {
      .dj-assist-btn { left: 12px; bottom: 12px; height: 48px; padding: 0 14px 0 6px; gap: 8px; }
      .dj-ai-ic { width: 36px; height: 36px; font-size: 17px; }
      .dj-ai-tx b { font-size: 12px; }
      .dj-ai-tx i { font-size: 10.5px; }
      .dj-ai-nudge { left: 12px; bottom: 82px; max-width: 196px; font-size: 12px; }
      .dj-assist-panel { left: 10px; right: 10px; width: auto; bottom: 112px; max-height: 66vh; }
    }`;
  document.head.appendChild(style);
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  const body = panel.querySelector('#djAssistBody');
  const songsBox = panel.querySelector('#djAssistSongs');
  const input = panel.querySelector('#djAssistInput');
  const send = panel.querySelector('#djAssistSend');
  const quota = panel.querySelector('#djAssistQuota');
  let busy = false;

  // 引导气泡：新会话第一次来，2.6s 后浮出来点明这里能点；15s 自动收，点开过就记住
  const NUDGE_KEY = 'dj_nudge_seen_v1';
  const nudge = document.createElement('div');
  nudge.className = 'dj-ai-nudge';
  nudge.hidden = true;
  nudge.innerHTML = '不知道听什么？<b>跟我说一句心情</b>，我给你配三首。';
  document.body.appendChild(nudge);

  let nudgeSeen = false;
  try { nudgeSeen = sessionStorage.getItem(NUDGE_KEY) === '1'; } catch { /* 隐私模式下忽略 */ }
  const markSeen = () => {
    nudge.hidden = true;
    try { sessionStorage.setItem(NUDGE_KEY, '1'); } catch { /* 忽略 */ }
  };
  if (nudgeSeen) {
    btn.classList.add('awake');
  } else {
    setTimeout(() => {
      if (!panel.hidden) return;
      btn.classList.add('awake');
      nudge.hidden = false;
    }, 2600);
    setTimeout(() => { nudge.hidden = true; }, 15000);
  }
  nudge.addEventListener('click', () => { markSeen(); btn.click(); });

  const push = (text, who) => {
    const div = document.createElement('div');
    div.className = 'dj-assist-msg ' + who;
    div.textContent = text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  };

  const snap = (s) => ({
    id: s.id || s.name, name: s.name || '', artist: s.artist || '',
    artwork: s.artwork || '', preview: s.preview || '', urlId: s.urlId || '', source: s.source || '',
  });

  async function playSong(song) {
    // 音乐页注册了 __djPlaySong（用大播放器），优先走它
    if (typeof window.__djPlaySong === 'function') {
      try { await window.__djPlaySong(song); return; } catch { /* 回落 */ }
    }
    const url = await resolveMusicUrl(song);
    if (!url) { push('这首歌没有可用的播放地址', 'bot err'); return; }
    if (document.getElementById('music-fab')) {
      // 有小播放器：写共享状态让它播，避免两个 audio 同时出声
      writeMusicNow({ src: 'dj', song: snap(song), url, playing: true, position: 0 });
    } else {
      audio.src = url;
      audio.play().catch(() => push('浏览器拦了播放，点一下歌曲再试', 'bot err'));
    }
  }

  function renderSongs(songs) {
    if (!songs.length) { songsBox.innerHTML = '<div class="dj-assist-empty">没搜到合适的，换个说法试试</div>'; return; }
    // 上游曲库名里常带 &apos; / &nbsp; 之类实体，先还原再转义，避免页面显示成 "Annie&apos;s"
    const clean = (v) => String(v || '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
    songsBox.innerHTML = songs.slice(0, 3).map((s, i) => `
      <button class="dj-assist-song" type="button" data-i="${i}">
        <span class="pl">▶</span>
        <span class="meta">
          <span class="nm">${escapeHtml(clean(s.name) || '未知歌曲')}</span>
          <span class="ar">${escapeHtml(clean(s.artist))}</span>
        </span>
      </button>`).join('');
    songsBox.querySelectorAll('.dj-assist-song').forEach((el) => {
      el.addEventListener('click', () => {
        const s = songs[Number(el.dataset.i)];
        if (s) playSong(s);
      });
    });
  }

  async function loadQuota() {
    try {
      const r = await fetch(API_BASE + '/api/ai/dj/usage');
      const d = await r.json();
      quota.textContent = `今日 AI 额度 ${d.used}/${d.limit}`;
    } catch { quota.textContent = ''; }
  }

  async function ask() {
    const mood = input.value.trim();
    if (!mood || busy) return;
    busy = true;
    send.disabled = true;
    push(mood, 'me');
    input.value = '';
    songsBox.innerHTML = '';
    try {
      const resp = await fetch(API_BASE + '/api/ai/dj', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mood }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        push(data.message || 'DJ 暂时不在线，稍后再试', 'bot err');
        if (data.limit) quota.textContent = `今日 AI 额度 ${data.used}/${data.limit}`;
        return;
      }
      push(data.reply || '……', 'bot');
      quota.textContent = `今日 AI 额度 ${data.used}/${data.limit}`;
      if (data.keyword) {
        const r2 = await fetch(API_BASE + '/api/music/search?keyword=' + encodeURIComponent(data.keyword));
        const d2 = await r2.json().catch(() => ({}));
        renderSongs(d2.songs || []);
      }
    } catch {
      push('网络不太好，没连上电台', 'bot err');
    } finally {
      busy = false;
      send.disabled = false;
      input.focus();
    }
  }

  btn.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) { markSeen(); btn.classList.add('awake'); input.focus(); loadQuota(); }
  });
  panel.querySelector('.dj-assist-close').addEventListener('click', () => { panel.hidden = true; });
  send.addEventListener('click', ask);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
}

// 全站自动挂载：模块脚本本身是 defer 的，这里 body 已就绪
initDjAssistant();
