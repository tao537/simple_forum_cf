/* home-look.js — 口嗨桌面首页外观层（被 home-extra.js 引入）
   壁纸（6 套预设 / 随机 / 上传照片 / 动态流光）、深浅色、动效强度、小组件显示与排序、
   「⋯」里的「桌面设置」面板、重新观看新手引导。
   壁纸与外观状态与 /desktop 共用 desktop-wall.js 的同一组 localStorage key。 */
import {
  WALLS, KEYS, applyLook, wallState, setWallPreset, randomWallPreset, setPhoto, clearPhoto,
  setLive, setTheme, setMotion, themePref, motionPref, isLive, watchLook, compressWallImage,
} from './desktop-wall.js?v=20270101c';

const $ = (id) => document.getElementById(id);
const fallbackLS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
const LS = (window.DK && window.DK.LS) || fallbackLS;
function toast(msg) { if (window.DK && window.DK.toast) window.DK.toast(msg); }

/* ============ 小组件显示与排序 ============ */
const WIDGETS = [
  { id: 'weather', name: '天气', desc: 'IP 定位 / 手动选城市' },
  { id: 'fish', name: '电子木鱼', desc: '敲一下，功德加一' },
  { id: 'cal', name: '日历', desc: '公历 / 农历 / 周数' },
  { id: 'since', name: '纪念日', desc: '你在世界已经多少天' },
  { id: 'count', name: '倒计时', desc: '下班 / 周末 / 发薪日…' },
  { id: 'hot', name: '实时热搜', desc: '微博 / 知乎 / 抖音…' },
];
const WIDGET_KEY = 'dk_widgets_v1';

function widgetPrefs() {
  const v = LS.get(WIDGET_KEY, null) || {};
  const all = WIDGETS.map((w) => w.id);
  const order = Array.isArray(v.order) ? v.order.filter((id) => all.includes(id)) : [];
  for (const id of all) if (!order.includes(id)) order.push(id);
  const hidden = Array.isArray(v.hidden) ? v.hidden.filter((id) => all.includes(id)) : [];
  return { order, hidden };
}
function saveWidgetPrefs(p) { LS.set(WIDGET_KEY, p); }

function applyWidgets() {
  const grid = document.querySelector('.hm-wgrid');
  if (!grid) return;
  const p = widgetPrefs();
  for (const id of p.order) {
    const el = grid.querySelector('[data-w="' + id + '"]');
    if (el) grid.appendChild(el);
  }
  for (const w of WIDGETS) {
    const el = grid.querySelector('[data-w="' + w.id + '"]');
    if (el) el.hidden = p.hidden.includes(w.id);
  }
}

/* ============ 桌面设置面板 ============ */
let panelBuilt = false;

function ensurePanel() {
  if (panelBuilt) return;
  const host = document.body;
  const mask = document.createElement('div');
  mask.id = 'hmSetMask'; mask.className = 'hm-set-mask'; mask.hidden = true;
  const panel = document.createElement('section');
  panel.id = 'hmSettings'; panel.className = 'hm-set-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '桌面设置');
  panel.innerHTML = `
    <header class="hm-set-hd">
      <strong>桌面设置</strong>
      <button type="button" class="hm-set-done" id="hmSetClose">完成</button>
    </header>
    <div class="hm-set-body">
      <section class="hm-set-sec">
        <h3>壁纸</h3>
        <div class="hm-wall-grid" id="hmWallGrid" role="group" aria-label="预设壁纸"></div>
        <div class="hm-set-row">
          <button type="button" id="hmWallRandom">🎲 随机换一张</button>
          <label class="hm-set-up">🖼 上传照片<input id="hmWallFile" type="file" accept="image/*" hidden></label>
          <button type="button" id="hmWallClear">清除照片</button>
        </div>
        <p class="hm-set-tip" id="hmWallTip">6 套预设与 /desktop 旧版桌面共用；上传的照片自动压到 1280px 内，只存在本机浏览器。</p>
        <label class="hm-set-switch">
          <span><b>动态壁纸</b><small>光斑与流光缓慢漂移</small></span>
          <input type="checkbox" id="hmLiveChk"><i aria-hidden="true"></i>
        </label>
      </section>

      <section class="hm-set-sec">
        <h3>外观</h3>
        <div class="hm-set-label">深浅色</div>
        <div class="hm-seg" id="hmThemeSeg" role="group" aria-label="深浅色">
          <button type="button" data-v="auto">跟随系统</button>
          <button type="button" data-v="light">浅色</button>
          <button type="button" data-v="dark">深色</button>
        </div>
        <div class="hm-set-label">动效强度</div>
        <div class="hm-seg" id="hmMotionSeg" role="group" aria-label="动效强度">
          <button type="button" data-v="full">标准</button>
          <button type="button" data-v="quiet">轻柔</button>
          <button type="button" data-v="off">关闭</button>
        </div>
      </section>

      <section class="hm-set-sec">
        <h3>小组件</h3>
        <p class="hm-set-tip">勾选要显示的卡片，用 ↑ ↓ 调整在「小组件」区里的先后顺序。</p>
        <ul class="hm-wlist" id="hmWidgetList"></ul>
      </section>

      <section class="hm-set-sec">
        <h3>新手引导</h3>
        <button type="button" class="hm-set-btn" id="hmGuideAgain">重新观看三步引导</button>
      </section>
    </div>`;
  host.append(mask, panel);

  mask.addEventListener('click', closeSettings);
  $('hmSetClose').addEventListener('click', closeSettings);
  $('hmWallRandom').addEventListener('click', () => {
    const idx = randomWallPreset();
    paintPanel();
    toast('随机壁纸：' + WALLS[idx].name);
  });
  $('hmWallFile').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const tip = $('hmWallTip');
    try {
      tip.textContent = '正在压缩处理照片…';
      const data = await compressWallImage(f);
      if (!setPhoto(data)) throw new Error('浏览器存储已满，换一张更小的照片试试');
      tip.textContent = '自定义照片已应用（只保存在本机浏览器）';
      paintPanel(true);
      toast('已应用自定义壁纸');
    } catch (err) {
      const msg = String((err && err.message) || err || '处理失败');
      tip.textContent = '照片设置失败：' + msg;
      toast('自定义壁纸失败：' + msg);
    }
  });
  $('hmWallClear').addEventListener('click', () => {
    clearPhoto();
    paintPanel(true);
    $('hmWallTip').textContent = '已清除自定义照片，恢复预设壁纸。';
    toast('已清除自定义照片');
  });
  $('hmLiveChk').addEventListener('change', (e) => {
    setLive(e.target.checked);
    paintPanel();
    toast(e.target.checked ? '动态壁纸已开启' : '动态壁纸已关闭');
  });
  $('hmThemeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    setTheme(b.dataset.v);
    paintPanel();
  });
  $('hmMotionSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    setMotion(b.dataset.v);
    paintPanel();
  });
  $('hmGuideAgain').addEventListener('click', () => {
    LS.del('dk_guide_v1');
    if (window.DK_PWA && window.DK_PWA.initGuide) window.DK_PWA.initGuide(true);
    closeSettings();
    setTimeout(() => {
      const g = $('dkGuide');
      if (g && !g.hidden) g.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    toast('已重新打开新手引导');
  });

  panelBuilt = true;
}

function paintPanel(keepTip) {
  if (!panelBuilt) return;
  const st = wallState();
  const grid = $('hmWallGrid');
  grid.textContent = '';
  WALLS.forEach((w, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hm-wall-sw' + (st.mode === 'preset' && st.idx === i ? ' on' : '');
    b.setAttribute('aria-pressed', String(st.mode === 'preset' && st.idx === i));
    b.title = w.hint;
    b.innerHTML = '<span class="hm-wall-thumb" style="background:' + w.swatch + '"></span><em>' + w.name + '</em>';
    b.addEventListener('click', () => {
      const hadPhoto = !!wallState().photo;
      setWallPreset(i);
      paintPanel(true);
      $('hmWallTip').textContent = '已切换壁纸：' + w.name + (hadPhoto ? '（自定义照片仍保留，点「清除照片」可删除）' : '');
      toast('壁纸：' + w.name);
    });
    grid.appendChild(b);
  });
  $('hmWallClear').hidden = !st.photo;
  $('hmWallClear').textContent = st.mode === 'photo' ? '清除照片（当前使用中）' : '清除照片';
  $('hmLiveChk').checked = isLive();
  const tp = themePref();
  $('hmThemeSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.v === tp;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const mp = motionPref();
  $('hmMotionSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.v === mp;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  paintWidgetList();
}

function paintWidgetList() {
  const list = $('hmWidgetList');
  if (!list) return;
  const p = widgetPrefs();
  list.textContent = '';
  p.order.forEach((id, idx) => {
    const meta = WIDGETS.find((w) => w.id === id);
    if (!meta) return;
    const li = document.createElement('li');
    const lab = document.createElement('label');
    lab.className = 'hm-wl-main';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = !p.hidden.includes(id);
    chk.addEventListener('change', () => {
      const cur = widgetPrefs();
      cur.hidden = chk.checked ? cur.hidden.filter((x) => x !== id) : [...new Set([...cur.hidden, id])];
      saveWidgetPrefs(cur);
      applyWidgets();
      paintWidgetList();
    });
    const tx = document.createElement('span');
    tx.innerHTML = '<b>' + meta.name + '</b><small>' + meta.desc + '</small>';
    lab.append(chk, tx);
    const ctl = document.createElement('span');
    ctl.className = 'hm-wl-ctl';
    const up = document.createElement('button');
    up.type = 'button'; up.textContent = '↑'; up.title = '上移'; up.setAttribute('aria-label', '上移 ' + meta.name);
    up.disabled = idx === 0;
    up.addEventListener('click', () => moveWidget(id, -1));
    const down = document.createElement('button');
    down.type = 'button'; down.textContent = '↓'; down.title = '下移'; down.setAttribute('aria-label', '下移 ' + meta.name);
    down.disabled = idx === p.order.length - 1;
    down.addEventListener('click', () => moveWidget(id, 1));
    ctl.append(up, down);
    li.append(lab, ctl);
    list.appendChild(li);
  });
}

function moveWidget(id, dir) {
  const p = widgetPrefs();
  const i = p.order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= p.order.length) return;
  [p.order[i], p.order[j]] = [p.order[j], p.order[i]];
  saveWidgetPrefs(p);
  applyWidgets();
  paintWidgetList();
}

function openSettings() {
  ensurePanel();
  paintPanel();
  $('hmSetMask').hidden = false;
  $('hmSettings').hidden = false;
  document.body.classList.add('hm-set-open');
  $('hmWallTip').textContent = '6 套预设与 /desktop 旧版桌面共用；上传的照片自动压到 1280px 内，只存在本机浏览器。';
}
function closeSettings() {
  const mask = $('hmSetMask');
  const panel = $('hmSettings');
  if (mask) mask.hidden = true;
  if (panel) panel.hidden = true;
  document.body.classList.remove('hm-set-open');
}

/* ============ 启动：应用壁纸 / 深浅色 / 动效 / 小组件顺序 ============ */
export function initLook() {
  applyLook();
  applyWidgets();
  watchLook(() => { if (panelBuilt && $('hmSettings') && !$('hmSettings').hidden) paintPanel(true); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('hmSettings') && !$('hmSettings').hidden) closeSettings();
  });
  if (window.DK) window.DK.openSettings = openSettings;
  window.DK_HOME_LOOK = { openSettings, closeSettings, applyWidgets, widgetPrefs };
}

initLook();
