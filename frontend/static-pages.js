/* ============================================================
   static-pages.js — 仅「新页体系」引用的公共脚本（ES module）
   --------------------------------------------------------------
   · 不改 common.js；不引外部字体 / CDN / 图标库 / 动画库
   · 顶层自动初始化：按压高亮、复制反馈、结果淡入、错误轻抖、列表错开淡入
   · 导出给模板 UGC 页用：api / auth / escapeHtml / markdown / toast
   · 所有动效尊重 prefers-reduced-motion，只用 transform / opacity
   ============================================================ */

const API_BASE = 'https://api.kuhai.de5.net';
const TOKEN_KEY = 'forum_token';
const USER_KEY = 'forum_user';

// ---------- 登录态（与全站同一套 localStorage key，但不加载 common.js） ----------
export const auth = {
  getToken() { return localStorage.getItem(TOKEN_KEY) || ''; },
  getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
    catch { return null; }
  },
  isLoggedIn() { return !!this.getToken(); },
  isAdmin() { const u = this.getUser(); return !!u && u.role === 'admin'; },
  nickname() { const u = this.getUser(); return u ? (u.nickname || u.username) : ''; },
};

// ---------- 请求封装（自动带 token，错误信息带后端 message） ----------
export async function api(url, opts = {}) {
  const headers = Object.assign({}, opts.headers || {});
  const token = auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (opts.body && typeof opts.body === 'string') headers['Content-Type'] = 'application/json';
  const res = await fetch(API_BASE + url, Object.assign({}, opts, { headers }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || ('HTTP ' + res.status));
  return data;
}

// ---------- 纯文本渲染：先 escapeHtml，再白名单 Markdown ----------
export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 只放行：标题 / 粗体 / 斜体 / 行内代码 / 代码块 / 无序列表 / 站内或 https 链接 */
export function markdown(raw) {
  const s = escapeHtml(String(raw ?? '').replace(/\r\n?/g, '\n'));
  const blocks = [];
  let t = s.replace(/```([\s\S]*?)```/g, (_, code) => {
    blocks.push('<pre><code>' + code.replace(/^\n/, '') + '</code></pre>');
    return '\u0000BLOCK' + (blocks.length - 1) + '\u0000';
  });
  const lines = t.split('\n');
  const out = [];
  let inList = false;
  const inline = (x) => x
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g,
      (_, label, url) => '<a href="' + url + '" rel="noopener noreferrer">' + label + '</a>');
  for (const line of lines) {
    const bm = line.match(/^\u0000BLOCK(\d+)\u0000$/);
    if (bm) { if (inList) { out.push('</ul>'); inList = false; } out.push(blocks[Number(bm[1])]); continue; }
    const h = line.match(/^(#{1,3})\s+(.+)$/);
    if (h) { if (inList) { out.push('</ul>'); inList = false; } const n = h[1].length + 1; out.push('<h' + n + '>' + inline(h[2]) + '</h' + n + '>'); continue; }
    const li = line.match(/^\s*[-*]\s+(.+)$/);
    if (li) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inline(li[1]) + '</li>'); continue; }
    if (inList) { out.push('</ul>'); inList = false; }
    if (!line.trim()) { out.push(''); continue; }
    out.push('<p>' + inline(line) + '</p>');
  }
  if (inList) out.push('</ul>');
  return out.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
}

// ---------- Toast（滑入、自动消失、aria-live） ----------
export function toast(msg, isErr) {
  let el = document.getElementById('sp-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sp-toast';
    el.className = 'sp-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = 'sp-toast show' + (isErr ? ' err' : '');
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'sp-toast'; }, 2400);
}

// ---------- 自动初始化（只在非 reduced-motion 时加动画类） ----------
const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function replay(el, cls) {
  if (!el || REDUCED) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function init() {
  // 列表卡片错开淡入（只作用于卡片，不碰 SEO 正文文本）
  document.querySelectorAll('.sp-grid, .gp-grid, .tp-grid').forEach((grid) => {
    Array.prototype.forEach.call(grid.children, (child, i) => {
      if (REDUCED) return;
      child.style.animationDelay = Math.min(i * 45, 400) + 'ms';
      child.classList.add('sp-stagger');
    });
  });

  // 复制按钮反馈：点击后「已复制 ✓」+ 短暂变色，1.2s 恢复
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('button, .sp-btn, .gp-chip, .tp-btn');
    if (!btn) return;
    if (/复制/.test(btn.textContent || '')) {
      const old = btn.textContent;
      btn.textContent = '已复制 ✓';
      btn.classList.add('sp-copied');
      btn.setAttribute('aria-live', 'polite');
      clearTimeout(btn._copyT);
      btn._copyT = setTimeout(() => {
        btn.textContent = old;
        btn.classList.remove('sp-copied');
      }, 1200);
    }
    // 结果输出淡入 / 错误轻抖（等页面自身脚本写完结果后再触发）
    setTimeout(() => {
      const msg = document.querySelector('.sp-msg, .tp-msg');
      if (msg && msg.textContent.trim()) replay(msg, msg.classList.contains('err') ? 'sp-shake' : 'sp-pop');
      const out = document.querySelector('#out, .sp-out, .tp-out');
      if (out && (out.value || out.textContent || '').toString().trim()) replay(out, 'sp-pop');
    }, 60);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

export default { api, auth, escapeHtml, markdown, toast };
