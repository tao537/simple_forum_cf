/* home-extra.js — 口嗨桌面首页增强：动态下滑指引 / 使用时长与推荐 / PWA 个性化（屏保、副页、本地伪装密码）
   只影响首页，纯静态、无外链资源。状态全部存本机 localStorage。
   2027-01-01：引入 home-look.js（壁纸 / 深浅色 / 小组件设置面板）。
   2027-01-02：去掉静态三步教程卡片，改为动态滑动指引：光点拖尾分别演示左右翻页（分页轻滑回弹）与上滑看小组件（首屏轻探回弹）。 */
import './home-look.js?v=20270102f';

const $ = (id) => document.getElementById(id);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 隐私模式忽略 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
const REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let CFG = Object.assign({
  guideEnabled: true, usageThresholdMin: 30,
  recommendBanner: 1, recommendModal: 1, recommendGuide: 1,
  reinjectEnabled: false, reinjectDays: 7,
}, window.DK_DESKTOP_CFG || {});
window.addEventListener('dk-config', (e) => { if (e.detail) CFG = Object.assign(CFG, e.detail); });

/* ============================================================
   零、二次元浅色主题装饰（2027-01-02）：按时间段问候 + 飘落樱花瓣
   ============================================================ */
function initAnimeTheme() {
  const tx = $('hmGreetTx');
  if (tx) {
    const h = new Date().getHours();
    tx.textContent = h < 5 ? '夜深啦，早点休息哦～'
      : h < 11 ? '早上好，今天也要元气满满呀～'
      : h < 14 ? '中午好，记得好好吃饭哦～'
      : h < 18 ? '下午好，摸鱼也要开开心心～'
      : h < 23 ? '晚上好，辛苦一天啦～'
      : '夜深啦，早点休息哦～';
  }
  const wall = document.querySelector('.hm-wall');
  if (wall && !wall.querySelector('.hm-petals')) {
    const box = document.createElement('div');
    box.className = 'hm-petals';
    box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('i');
      p.className = 'hm-petal';
      p.style.setProperty('--x', (Math.random() * 100).toFixed(1) + '%');
      p.style.setProperty('--s', (7 + Math.random() * 7).toFixed(1) + 'px');
      p.style.setProperty('--dur', (9 + Math.random() * 7).toFixed(1) + 's');
      p.style.setProperty('--delay', (-Math.random() * 12).toFixed(1) + 's');
      box.appendChild(p);
    }
    wall.appendChild(box);
  }
}

/* ============================================================
   一、动态滑动指引（无静态教程卡片）
   · 首次进入：先演示「左右滑」——粉白光点带拖尾从右向左划过桌面，分页同时轻滑露出下一页一角再回弹，
     第二个页码点同步呼吸；再演示「上滑」——光点自下而上滑，首屏轻轻下探把小组件露出来再弹回。
   · 每轮约 5.2 秒，最多演示 3 轮后自动收起；Dock 上方保留流动箭头小胶囊，点击可直达小组件。
   · 任何触摸、滚轮或滑动立即接管，不抢用户操作；看过写入 dk_guide_v1，此后不再打扰。
   · 减少动效 / 动效档位不是「标准」/ 宽屏双栏（≥1140px）时不播放，只保留胶囊提示。
   ============================================================ */
const GUIDE_KEY = 'dk_guide_v1';
const GUIDE_CYCLE = 5200;      // 一轮：左右滑 1.9s → 间隔 → 上滑 2.6s → 间隔
const GUIDE_MAX_CYCLES = 3;    // 最多演示 3 轮，之后自动收起
const PAGER_PEEK = 64;         // 分页轻滑露出的像素
let guideRaf = 0, guideActive = false, peekForce = false, guideStart = 0, peekLastWrite = 0, pagerLastWrite = 0;
let guideEl = null;

function guideSeen() {
  const s = LS.get(GUIDE_KEY, null);
  return !!(s && s.done);
}
function motionFull() {
  if (REDUCE_MOTION) return false;
  return (document.body.dataset.motion || 'full') === 'full';
}
function showHint(on) {
  const hint = $('dkScrollHint');
  if (hint) hint.hidden = !on;
}
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function easeInOut(v) { return v * v * (3 - 2 * v); }

function ensureGestureEl() {
  if (guideEl && guideEl.isConnected) return guideEl;
  const screen = $('hmScreen') || document.querySelector('.hm-screen');
  if (!screen) return null;
  const el = document.createElement('div');
  el.id = 'hmGesture';
  el.className = 'hm-gesture';
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="hm-g-finger">'
    + '<span class="hm-g-trail"></span><span class="hm-g-arrow"></span>'
    + '<span class="hm-g-ripple"></span><span class="hm-g-dot"></span>'
    + '<span class="hm-g-tag">左右滑动切换</span></div>';
  screen.appendChild(el);
  guideEl = el;
  return el;
}

function stopGuide(restoreTop) {
  const wasActive = guideActive;
  if (guideRaf) cancelAnimationFrame(guideRaf);
  guideRaf = 0;
  guideActive = false;
  document.body.classList.remove('hm-guide-x');
  if (guideEl) {
    guideEl.hidden = true;
    guideEl.style.opacity = '0';
    guideEl.classList.remove('phase-x', 'phase-y');
  }
  if (wasActive) {
    // 若停止时正处在「分页轻滑」的临时偏移，归到最近的整页，不留下半页
    const pager = $('hmPager');
    if (pager) {
      const w = pager.clientWidth || 1;
      const idx = Math.round(pager.scrollLeft / w);
      if (Math.abs(pager.scrollLeft - idx * w) > 0.5) {
        pagerLastWrite = performance.now();
        pager.scrollLeft = idx * w;
      }
    }
  }
  if (restoreTop && window.scrollY > 0 && window.scrollY < 160) {
    peekLastWrite = performance.now();
    window.scrollTo(0, 0);
  }
}

function guideFrame(now) {
  if (!guideActive) return;
  if (!motionFull() || window.innerWidth >= 1140 || !guideEl) { stopGuide(true); return; }
  const elapsed = now - guideStart;
  const cyc = Math.floor(elapsed / GUIDE_CYCLE);
  if (cyc >= GUIDE_MAX_CYCLES) { stopGuide(true); showHint(true); return; }
  const t = elapsed % GUIDE_CYCLE;
  const W = guideEl.clientWidth || window.innerWidth;
  const H = guideEl.clientHeight || window.innerHeight;
  const pager = $('hmPager');
  const canX = !!pager && pager.scrollWidth > pager.clientWidth + 20;
  let phase = '', opacity = 0, fx = W * 0.5, fy = H * 0.5, pagerOff = 0, scrollY = 0;

  if (t < 1900 && canX) {
    // 左右滑：光点从右向左划过，分页同时轻滑露出下一页一角再回弹
    phase = 'x';
    const p = easeInOut(clamp01((t - 260) / 760));
    fx = W * (0.74 - 0.46 * p);
    fy = H * 0.52;
    opacity = t < 180 ? t / 180 : (t > 1600 ? Math.max(0, (1900 - t) / 300) : 1);
    if (t >= 560 && t < 1120) pagerOff = PAGER_PEEK * easeInOut(clamp01((t - 560) / 560));
    else if (t >= 1120 && t < 1680) pagerOff = PAGER_PEEK * (1 - easeInOut(clamp01((t - 1120) / 560)));
  } else if (t >= 2150 && t < 4750) {
    // 上滑：光点自下而上，首屏轻探下方小组件再弹回
    phase = 'y';
    const local = t - 2150;
    const p = easeInOut(clamp01((local - 240) / 820));
    fx = W * 0.5;
    fy = H * (0.66 - 0.30 * p);
    opacity = local < 180 ? local / 180 : (local > 2320 ? Math.max(0, (2600 - local) / 280) : 1);
    const amp = Math.min(84, Math.max(46, window.innerHeight * 0.09));
    if (local >= 420 && local < 1280) scrollY = amp * (0.5 - 0.5 * Math.cos(Math.PI * (local - 420) / 860));
    else if (local >= 1280 && local < 1580) scrollY = amp;
    else if (local >= 1580 && local < 2440) scrollY = amp * (0.5 + 0.5 * Math.cos(Math.PI * clamp01((local - 1580) / 860)));
  }

  const isX = phase === 'x';
  guideEl.classList.toggle('phase-x', isX);
  guideEl.classList.toggle('phase-y', phase === 'y');
  guideEl.style.opacity = opacity.toFixed(3);
  document.body.classList.toggle('hm-guide-x', isX);
  const finger = guideEl.querySelector('.hm-g-finger');
  if (finger) finger.style.transform = 'translate3d(' + fx.toFixed(1) + 'px,' + fy.toFixed(1) + 'px,0)';
  const tag = guideEl.querySelector('.hm-g-tag');
  if (tag && phase) tag.textContent = isX ? '左右滑动切换' : '上滑看小组件';

  if (pager) {
    const target = pagerOff;
    if (Math.abs(pager.scrollLeft - target) > 0.5) {
      pagerLastWrite = performance.now();
      pager.scrollLeft = target;
    }
  }
  if (Math.abs(window.scrollY - scrollY) > 0.4 && (scrollY > 0 || window.scrollY < 160)) {
    peekLastWrite = performance.now();
    window.scrollTo(0, scrollY);
  }
  guideRaf = requestAnimationFrame(guideFrame);
}

function finishGuide() {
  if (!guideSeen()) LS.set(GUIDE_KEY, { done: true, at: Date.now() });
  peekForce = false;
  stopGuide(false);
  showHint(false);
}
function onHintClick() {
  const w = document.querySelector('.hm-widgets');
  finishGuide();
  if (w) {
    const y = Math.max(0, Math.round(w.getBoundingClientRect().top + window.scrollY - 8));
    window.scrollTo({ top: y, behavior: REDUCE_MOTION ? 'auto' : 'smooth' });
  }
}
function onUserTakeover(e) {
  if (e && e.target && e.target.closest && e.target.closest('#dkScrollHint')) return;
  if (!guideActive) return;
  const mid = window.scrollY;
  stopGuide(false);
  if (mid > 0 && mid < 160) {
    setTimeout(() => {
      if (!guideSeen() && window.scrollY === mid && mid > 0) {
        peekLastWrite = performance.now();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 320);
  }
  if (!guideSeen()) LS.set(GUIDE_KEY, { done: true, at: Date.now() });
  showHint(false);
}
function initGuide(force) {
  const hint = $('dkScrollHint');
  if (!hint) return;
  if (!initGuide._bound) {
    initGuide._bound = true;
    hint.addEventListener('click', onHintClick);
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => window.addEventListener(ev, onUserTakeover, { passive: true }));
    window.addEventListener('scroll', () => {
      if (performance.now() - peekLastWrite < 140) return;
      if (window.scrollY > 24) {
        if (!guideSeen() || peekForce) finishGuide();
        showHint(false);
      }
    }, { passive: true });
    const pager = $('hmPager');
    if (pager) {
      pager.addEventListener('scroll', () => {
        if (performance.now() - pagerLastWrite < 140) return;
        if (Math.abs(pager.scrollLeft) > 24) {
          if (!guideSeen() || peekForce) finishGuide();
          showHint(false);
        }
      }, { passive: true });
    }
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1140) { stopGuide(true); showHint(false); }
    });
  }
  if (force === true) {
    try { LS.del(GUIDE_KEY); } catch { /* ignore */ }
    peekForce = true;
  }
  const firstTime = (CFG.guideEnabled !== false || force === true) && (!guideSeen() || peekForce);
  stopGuide(true);
  if (!firstTime) { showHint(false); return; }
  if (window.innerWidth >= 1140) { showHint(false); return; }   // 宽屏双栏：小组件就在右侧，无需滑动提示
  if (window.scrollY > 8) { showHint(false); return; }   // 正在页面下方浏览时不打扰
  showHint(true);
  if (!motionFull()) return;
  const pager = $('hmPager');
  if (pager) {
    // 从第 1 页开始演示左右滑动
    const w = pager.clientWidth || 1;
    if (Math.round(pager.scrollLeft / w) !== 0) {
      pagerLastWrite = performance.now();
      pager.scrollLeft = 0;
    }
  }
  const el = ensureGestureEl();
  if (!el) return;
  el.hidden = false;
  el.style.opacity = '0';
  guideActive = true;
  guideStart = performance.now();
  guideRaf = requestAnimationFrame(guideFrame);
}
/* ============================================================
   二、累计使用时长统计 + 阈值推荐（横幅 / 弹窗 / 引导页，配比后台可配）
   ============================================================ */
const USAGE_KEY = 'dk_usage_v1';       // 秒
const REC_LAST_KEY = 'dk_rec_last_v1'; // 毫秒时间戳
const recState = { shownThisSession: false };

function usageSeconds() { return Math.max(0, Number(LS.get(USAGE_KEY, 0)) || 0); }
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function pickRecForm() {
  const forms = [
    ['banner', Math.max(0, Number(CFG.recommendBanner) || 0)],
    ['modal', Math.max(0, Number(CFG.recommendModal) || 0)],
    ['guide', Math.max(0, Number(CFG.recommendGuide) || 0)],
  ].filter((x) => x[1] > 0);
  if (!forms.length) return 'banner';
  const total = forms.reduce((a, b) => a + b[1], 0);
  let r = Math.random() * total;
  for (const [k, w] of forms) { r -= w; if (r <= 0) return k; }
  return forms[0][0];
}
function markRecShown() {
  recState.shownThisSession = true;
  LS.set(REC_LAST_KEY, Date.now());
}
function recCopy() {
  const mins = Math.max(1, Math.round(usageSeconds() / 60));
  return `你已经用口嗨桌面 ${mins} 分钟了。安装「口嗨桌面」到手机，开屏就是自己的软件桌面。`;
}
function showRecBanner() {
  if ($('dkRecBanner')) return;
  const el = document.createElement('div');
  el.id = 'dkRecBanner'; el.className = 'dk-rec-banner';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '推荐安装口嗨桌面');
  el.innerHTML = `<div class="dk-rec-tx">${recCopy()}</div><a class="dk-rec-cta" href="/accelerator">去看看</a><button class="dk-rec-x" type="button" aria-label="关闭">✕</button>`;
  el.querySelector('.dk-rec-x').addEventListener('click', () => { el.remove(); markRecShown(); });
  document.body.appendChild(el);
}
function showRecModal() {
  if ($('dkRecMask')) return;
  const mask = document.createElement('div');
  mask.id = 'dkRecMask'; mask.className = 'dk-rec-mask'; mask.setAttribute('role', 'dialog'); mask.setAttribute('aria-modal', 'true');
  mask.innerHTML = `<div class="dk-rec-modal"><h3>把口嗨桌面装到手机</h3><p>${recCopy()}</p>
    <div class="dk-rec-btns"><button class="dk-rec-later" type="button">以后再说</button><a class="dk-rec-go" href="/accelerator">了解口嗨桌面</a></div></div>`;
  const close = () => { mask.remove(); markRecShown(); };
  mask.querySelector('.dk-rec-later').addEventListener('click', close);
  mask.addEventListener('click', (e) => { if (e.target === mask) close(); });
  document.body.appendChild(mask);
}
function showRecPage() {
  if ($('dkRecPage')) return;
  const page = document.createElement('div');
  page.id = 'dkRecPage'; page.className = 'dk-rec-page'; page.setAttribute('role', 'dialog'); page.setAttribute('aria-label', '推荐口嗨桌面');
  page.innerHTML = `<button class="dk-rec-page-close" type="button" aria-label="关闭">✕</button>
    <div class="dk-rec-page-inner">
      <div style="font-size:44px" aria-hidden="true">📱</div>
      <h2>口嗨桌面 · 开屏就是你的桌面</h2>
      <p>${recCopy()}<br>Android 正式版还在开发中，先了解口嗨桌面与口嗨加速器的下载引导。</p>
      <div class="dk-rec-btns"><a class="dk-rec-go" href="/accelerator">查看下载引导</a><button class="dk-rec-later" type="button">继续用网页版</button></div>
    </div>`;
  const close = () => { page.remove(); markRecShown(); };
  page.querySelector('.dk-rec-page-close').addEventListener('click', close);
  page.querySelector('.dk-rec-later').addEventListener('click', close);
  document.body.appendChild(page);
}
function maybeRecommend() {
  if (recState.shownThisSession) return;
  const thresholdSec = Math.max(1, Number(CFG.usageThresholdMin) || 30) * 60;
  if (usageSeconds() < thresholdSec) return;
  const last = Number(LS.get(REC_LAST_KEY, 0)) || 0;
  // 同一用户 7 天内只推荐一次，避免打扰
  if (last && Date.now() - last < 7 * 86400000) return;
  if (document.hidden) return;
  const form = pickRecForm();
  if (form === 'modal') showRecModal();
  else if (form === 'guide') showRecPage();
  else showRecBanner();
  markRecShown();
}
function initUsageTracking() {
  let pending = 0;
  let idle = 0;
  const tick = setInterval(() => {
    if (document.hidden) { idle = 0; return; }
    // 60 秒无操作视为暂时离开，不计时长（鼠标/触摸/键盘事件重置）
    if (idle > 60) { idle += 1; return; }
    idle += 1;
    pending += 1;
    if (pending >= 10) {
      const next = usageSeconds() + pending;
      LS.set(USAGE_KEY, next); pending = 0;
      maybeRecommend();
    }
  }, 1000);
  const wake = () => { idle = 0; };
  ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll'].forEach((ev) =>
    window.addEventListener(ev, wake, { passive: true }));
  window.addEventListener('beforeunload', () => {
    if (pending > 0) { try { localStorage.setItem(USAGE_KEY, JSON.stringify(usageSeconds() + pending)); } catch { /* ignore */ } }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { idle = 0; maybeRecommend(); } });
  // 页面加载后先看一次是否已达阈值
  setTimeout(maybeRecommend, 4000);
  return () => clearInterval(tick);
}

/* ============================================================
   三、PWA 个性化：屏保模板 / 副页外链 / 本地伪装密码
   说明：密码仅本地 hash 存储，用于界面伪装，不是安全锁，不保护敏感数据。
   ============================================================ */
const PWA_TPL_KEY = 'dk_pwa_tpl_v1';
const PWA_LINKS_KEY = 'dk_pwa_links_v1';
const PWA_HASH_KEY = 'dk_pwa_passhash_v1';
const PWA_TPL_NAMES = ['极简时钟', '极光', '星空'];

async function sha256Hex(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return ''; }
}
function pwaLinks() {
  const v = LS.get(PWA_LINKS_KEY, null);
  if (Array.isArray(v)) return v;
  return [
    { n: '口嗨论坛', u: '/forum', e: '💬' },
    { n: '口嗨音乐', u: '/music', e: '🎵' },
    { n: '口嗨工具箱', u: '/tools', e: '🧰' },
  ];
}

function initPwaExtras() {
  if (!isStandalone()) return; // 仅 PWA 安装后展示个性化入口
  const host = $('dkHomeExtra');
  if (!host) return;
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'dk-pwa-fab';
  fab.textContent = '🖥 屏保 · 副页';
  fab.title = '屏保模板、副页外链与本地伪装密码';
  fab.addEventListener('click', openPwaOverlay);
  host.appendChild(fab);
}

function openPwaOverlay() {
  let ov = $('dkPwaOverlay');
  if (ov) { ov.hidden = false; return; }
  ov = document.createElement('div');
  ov.id = 'dkPwaOverlay'; ov.className = 'dk-pwa-overlay';
  ov.innerHTML = `
    <div class="dk-pwa-bar"><span>口嗨桌面 · 本机个性化（数据只存本机）</span>
      <span><button type="button" data-act="page1">屏保</button> <button type="button" data-act="page2">副页</button> <button type="button" data-act="close">关闭</button></span></div>
    <div class="dk-pwa-view"></div>`;
  document.body.appendChild(ov);
  const view = ov.querySelector('.dk-pwa-view');
  ov.querySelector('[data-act="close"]').addEventListener('click', () => { ov.hidden = true; });
  ov.querySelector('[data-act="page1"]').addEventListener('click', () => renderScreen());
  ov.querySelector('[data-act="page2"]').addEventListener('click', () => {
    if (localStorage.getItem(PWA_HASH_KEY)) openLock(() => renderPage2());
    else renderPage2();
  });

  function renderScreen() {
    const tpl = Number(LS.get(PWA_TPL_KEY, 0)) || 0;
    view.innerHTML = `<div class="dk-pwa-screen" data-tpl="${tpl}">
      <div class="dk-pwa-clock">--:--</div>
      <div class="dk-pwa-date"></div>
      <div class="dk-pwa-tpls"></div>
      <div class="dk-pwa-hint">第一页 · 屏保模板（点下方切换）</div>
      <div style="margin-top:12px"><button type="button" class="dk-pwa-btn" data-go="page2">进入副页 →</button></div>
    </div>`;
    const clock = view.querySelector('.dk-pwa-clock');
    const date = view.querySelector('.dk-pwa-date');
    const paint = () => {
      const d = new Date();
      const p = (n) => String(n).padStart(2, '0');
      clock.textContent = `${p(d.getHours())}:${p(d.getMinutes())}`;
      date.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(d)}`;
    };
    paint();
    clearInterval(renderScreen._t);
    renderScreen._t = setInterval(paint, 15000);
    const tpls = view.querySelector('.dk-pwa-tpls');
    PWA_TPL_NAMES.forEach((name, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = name;
      b.className = i === tpl ? 'dk-on' : '';
      b.addEventListener('click', () => { LS.set(PWA_TPL_KEY, i); renderScreen(); });
      tpls.appendChild(b);
    });
    view.querySelector('[data-go="page2"]').addEventListener('click', () => {
      if (localStorage.getItem(PWA_HASH_KEY)) openLock(() => renderPage2());
      else renderPage2();
    });
  }

  function renderPage2() {
    clearInterval(renderScreen._t);
    const links = pwaLinks();
    const hasPass = !!localStorage.getItem(PWA_HASH_KEY);
    view.innerHTML = `<div class="dk-pwa-page2">
      <h3>副页 · 我安装的软件</h3>
      <div class="dk-pwa-links"></div>
      <div class="dk-pwa-form">
        <input id="dkPwaNewName" type="text" maxlength="12" placeholder="名称">
        <input id="dkPwaNewUrl" type="url" placeholder="https://example.com">
        <button type="button" id="dkPwaAddLink">添加外链</button>
      </div>
      <div style="margin-top:18px">
        <button type="button" class="dk-pwa-btn" id="dkPwaSetPass">${hasPass ? '修改伪装密码' : '设置伪装密码'}</button>
        ${hasPass ? '<button type="button" class="dk-pwa-btn" id="dkPwaClearPass" style="background:rgba(255,255,255,.16);color:#fff">清除密码</button>' : ''}
      </div>
      <p class="dk-pwa-note">伪装密码只以本地 hash 存在本机浏览器，仅用于模拟手机开屏的界面效果，<b>不是安全锁</b>，不能保护隐私或敏感数据；清除浏览器数据会一并清除。</p>
    </div>`;
    const grid = view.querySelector('.dk-pwa-links');
    links.forEach((it, idx) => {
      const a = document.createElement('a');
      a.className = 'dk-pwa-link'; a.href = it.u;
      if (!String(it.u).startsWith('/')) { a.target = '_blank'; a.rel = 'noopener'; }
      a.innerHTML = `<span class="dk-pwa-app-ico">${it.e || (it.n || '•').slice(0, 1)}</span><span>${it.n}</span>`;
      a.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!window.confirm('移除「' + it.n + '」？')) return;
        const list = pwaLinks().filter((_, i) => i !== idx);
        LS.set(PWA_LINKS_KEY, list); renderPage2();
      });
      grid.appendChild(a);
    });
    view.querySelector('#dkPwaAddLink').addEventListener('click', () => {
      const nameEl = view.querySelector('#dkPwaNewName');
      const urlEl = view.querySelector('#dkPwaNewUrl');
      const name = nameEl.value.trim().slice(0, 12);
      let raw = urlEl.value.trim();
      if (!name) { alert('请填名称'); return; }
      let u;
      if (raw.startsWith('/')) u = raw;
      else {
        try { u = new URL(raw).href; } catch { alert('网址格式不正确'); return; }
        if (!/^https?:/i.test(u)) { alert('只支持 http/https 或站内路径'); return; }
      }
      LS.set(PWA_LINKS_KEY, pwaLinks().concat([{ n: name, u, e: name.slice(0, 1) }]));
      renderPage2();
    });
    view.querySelector('#dkPwaSetPass').addEventListener('click', async () => {
      const pw = window.prompt('设置 4 位数字伪装密码（仅本机界面伪装，非安全锁）：');
      if (pw === null) return;
      if (!/^\d{4}$/.test(pw)) { alert('请输入 4 位数字'); return; }
      const hash = await sha256Hex('dk-local:' + pw);
      if (!hash) { alert('当前浏览器不支持本地加密存储'); return; }
      localStorage.setItem(PWA_HASH_KEY, hash);
      alert('已设置伪装密码。请注意：这只是本地界面伪装，不是安全锁。');
      renderPage2();
    });
    const clearBtn = view.querySelector('#dkPwaClearPass');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!window.confirm('清除伪装密码？')) return;
      localStorage.removeItem(PWA_HASH_KEY);
      renderPage2();
    });
  }

  function openLock(onOk) {
    if ($('dkPwaLock')) return;
    let input = '';
    const lock = document.createElement('div');
    lock.id = 'dkPwaLock'; lock.className = 'dk-pwa-lock';
    lock.innerHTML = `<div class="dk-pwa-lock-ico">🔒</div><div class="dk-pwa-lock-title">输入 4 位伪装密码</div>
      <div class="dk-pwa-dots"><span></span><span></span><span></span><span></span></div>
      <div class="dk-pwa-keypad"></div><div class="dk-pwa-lock-msg">本地伪装锁，仅用于界面效果</div>
      <button class="dk-pwa-lock-cancel" type="button">取消</button>`;
    const keypad = lock.querySelector('.dk-pwa-keypad');
    const dots = [...lock.querySelectorAll('.dk-pwa-dots span')];
    const msg = lock.querySelector('.dk-pwa-lock-msg');
    const paint = () => dots.forEach((d, i) => d.classList.toggle('dk-on', i < input.length));
    const press = (k) => {
      if (k === 'del') { input = input.slice(0, -1); paint(); return; }
      if (input.length >= 4) return;
      input += k; paint();
      if (input.length === 4) {
        sha256Hex('dk-local:' + input).then((h) => {
          if (h && h === localStorage.getItem(PWA_HASH_KEY)) {
            lock.remove(); onOk();
          } else {
            msg.textContent = '密码不对，再试一次'; input = ''; paint();
          }
        });
      }
    };
    ['1','2','3','4','5','6','7','8','9','','0','del'].forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (!k) { b.style.visibility = 'hidden'; b.disabled = true; }
      else { b.textContent = k === 'del' ? '⌫' : k; if (k === 'del') b.className = 'dk-pwa-key-del'; b.addEventListener('click', () => press(k)); }
      keypad.appendChild(b);
    });
    lock.querySelector('.dk-pwa-lock-cancel').addEventListener('click', () => lock.remove());
    document.body.appendChild(lock);
  }

  renderScreen();
}

window.DK_PWA = { openPwaOverlay, initGuide };

/* ============================================================
   启动
   ============================================================ */
function start() {
  initAnimeTheme();
  initGuide();
  initUsageTracking();
  initPwaExtras();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
