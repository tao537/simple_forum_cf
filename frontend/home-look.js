/* home-look.js — 口嗨桌面首页外观层（被 home-extra.js 引入）
   壁纸库（1号心动动漫 / 2号治愈风景 / 我的壁纸 / 经典预设 / 默认混合随机）、
   动效强度、小组件显示与排序、「⋯」里的「桌面设置」面板、重新观看新手引导。
   壁纸与外观状态与 /desktop 共用 desktop-wall.js 的同一组 localStorage key。 */
import {
  WALLS, KEYS, applyLook, wallState, setWallPreset, randomWallPreset,
  setLive, setTheme, setMotion, motionPref, isLive, watchLook, compressWallImage,
  getCustomWalls, addCustomWalls, removeCustomWall, setCustomWallByData,
  MAX_CUSTOM_WALLS, wallLib, WALL_LIBS,
} from './desktop-wall.js?v=20270102f';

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

/* ============ 壁纸库：状态 / 随机 / 提示 ============ */
const POOL_IDS = ['mix', 'lib1', 'lib2', 'custom', 'classic'];

function readPool() {
  const v = LS.get(KEYS.pool, 'mix');
  return POOL_IDS.includes(v) ? v : 'mix';
}
function savePool(p) { LS.set(KEYS.pool, p); }
function setPinned(v) { LS.set(KEYS.pin, !!v); }
function isPinned() { return !!LS.get(KEYS.pin, false); }

function libEntries(id) {
  return WALLS.map((w, i) => ({ w, i })).filter(({ w, i }) => wallLib(w, i) === id);
}

function rollPool(pool, avoidIdx) {
  if (pool === 'custom') {
    const list = getCustomWalls();
    if (!list.length) return { empty: true };
    const cur = wallState();
    const curData = cur.mode === 'photo' ? cur.photo : '';
    let idx = Math.floor(Math.random() * list.length);
    for (let k = 0; k < 20 && list.length > 1 && list[idx] === curData; k++) idx = Math.floor(Math.random() * list.length);
    setCustomWallByData(list[idx]);
    return { kind: 'custom', idx, name: '我的壁纸 ' + (idx + 1) };
  }
  const poolId = POOL_IDS.includes(pool) ? pool : 'mix';
  const idx = randomWallPreset(Number.isFinite(avoidIdx) ? avoidIdx : undefined, poolId);
  return { kind: 'preset', idx, name: (WALLS[idx] && WALLS[idx].name) || '壁纸' };
}

function defaultTip(pool) {
  if (pool === 'mix') return '默认「混合随机」：每次打开从 1 号 + 2 号壁纸库混合抽一张；点任意壁纸可固定使用。';
  if (pool === 'lib1') return '1 号壁纸库（心动动漫）：共 ' + libEntries('lib1').length + ' 张，每次打开随机一张；点壁纸可固定。';
  if (pool === 'lib2') return '2 号壁纸库（治愈风景）：共 ' + libEntries('lib2').length + ' 张，每次打开随机一张；点壁纸可固定。';
  if (pool === 'custom') return '我的壁纸：最多 ' + MAX_CUSTOM_WALLS + ' 张，自动压到 900px 内，只存在本机浏览器，可自己添加/删除。';
  return '经典预设：早期动漫网图与 6 套渐变壁纸，共 ' + libEntries('classic').length + ' 张。';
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
  const tabsHtml = POOL_IDS.map((id) => {
    const m = WALL_LIBS[id] || { icon: '', name: id, sub: '' };
    return '<button type="button" class="hm-lib-tab" role="tab" data-pool="' + id + '"><b>' + m.icon + ' ' + m.name + '</b><small>' + m.sub + '</small></button>';
  }).join('');
  panel.innerHTML = `
    <header class="hm-set-hd">
      <strong>桌面设置</strong>
      <button type="button" class="hm-set-done" id="hmSetClose">完成</button>
    </header>
    <div class="hm-set-body">
      <section class="hm-set-sec">
        <h3>壁纸库</h3>
        <div class="hm-lib-tabs" id="hmLibTabs" role="tablist" aria-label="壁纸库">${tabsHtml}</div>
        <p class="hm-lib-head" id="hmLibHead"></p>
        <div class="hm-wall-grid" id="hmWallGrid" role="group" aria-label="壁纸库列表"></div>
        <div class="hm-set-row">
          <button type="button" id="hmWallRandom">🎲 随机换一张</button>
          <label class="hm-set-up" id="hmWallUpLabel">＋ 添加我的壁纸<input id="hmWallFile" type="file" accept="image/*" multiple hidden></label>
        </div>
        <p class="hm-set-tip" id="hmWallTip"></p>
        <label class="hm-set-switch">
          <span><b>动态壁纸</b><small>光斑与流光缓慢漂移</small></span>
          <input type="checkbox" id="hmLiveChk"><i aria-hidden="true"></i>
        </label>
      </section>

      <section class="hm-set-sec">
        <h3>外观</h3>
        <div class="hm-set-fixed">
          <span class="hm-set-fixed-ico" aria-hidden="true">🌸</span>
          <span><b>二次元浅色</b><small>首页固定浅色，不再跟随手机深色模式</small></span>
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
        <h3>下滑提示</h3>
        <p class="hm-set-tip">首次打开会自动演示：粉白光点带拖尾左右滑过桌面、分页同时轻滑露出下一页一角再回弹；随后光点向上滑、首屏轻探下方小组件再弹回。Dock 上方保留流动箭头小胶囊，滑动或点一下即收起，不再重复打扰。</p>
        <button type="button" class="hm-set-btn" id="hmGuideAgain">重播滑动引导（左右 + 上下）</button>
      </section>
    </div>`;
  host.append(mask, panel);

  mask.addEventListener('click', closeSettings);
  $('hmSetClose').addEventListener('click', closeSettings);

  $('hmLibTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-pool]');
    if (!b) return;
    const pool = b.dataset.pool;
    if (!POOL_IDS.includes(pool)) return;
    savePool(pool);
    setPinned(false);
    if (pool === 'custom' && !getCustomWalls().length) {
      paintPanel(true);
      $('hmWallTip').textContent = '「我的壁纸」还是空的：点下方「＋ 添加我的壁纸」上传你的图片（最多 ' + MAX_CUSTOM_WALLS + ' 张，只存本机）。';
      toast('还没有自己的壁纸，先点「添加我的壁纸」');
      return;
    }
    const r = rollPool(pool);
    paintPanel(true);
    const prefix = pool === 'mix' ? '混合随机：' : (WALL_LIBS[pool] ? WALL_LIBS[pool].name + '：' : '');
    if (!r.empty) {
      $('hmWallTip').textContent = prefix + r.name + '（点壁纸可固定，点「随机换一张」再抽）';
      toast(prefix + r.name);
    }
  });

  $('hmWallRandom').addEventListener('click', () => {
    const pool = readPool();
    setPinned(false);
    const r = rollPool(pool);
    paintPanel(true);
    if (r.empty) {
      $('hmWallTip').textContent = '「我的壁纸」还是空的：先点下方「＋ 添加我的壁纸」上传图片。';
      toast('「我的壁纸」还是空的，先添加图片');
      return;
    }
    $('hmWallTip').textContent = '随机换一张：' + r.name;
    toast('随机壁纸：' + r.name);
  });

  $('hmWallFile').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const cur = getCustomWalls();
    const room = MAX_CUSTOM_WALLS - cur.length;
    if (room <= 0) {
      toast('最多保存 ' + MAX_CUSTOM_WALLS + ' 张，先删掉几张再添加');
      return;
    }
    const take = files.slice(0, room);
    const tip = $('hmWallTip');
    try {
      const datas = [];
      for (let k = 0; k < take.length; k++) {
        tip.textContent = '正在压缩第 ' + (k + 1) + '/' + take.length + ' 张…';
        try { datas.push(await compressWallImage(take[k], 900, 260000)); } catch (err) { /* 跳过坏图 */ }
      }
      if (!datas.length) throw new Error('没有可用的图片，换一张试试');
      const add = addCustomWalls(datas);
      if (!add.ok) throw new Error(add.error || '浏览器存储已满，删掉几张旧壁纸再试');
      savePool('custom');
      setPinned(true);
      setCustomWallByData(add.added[0]);
      const skipped = files.length - add.added.length;
      paintPanel(true);
      $('hmWallTip').textContent = '已添加 ' + add.added.length + ' 张到「我的壁纸」' + (skipped > 0 ? '（另有 ' + skipped + ' 张超出上限已忽略）' : '') + '，只存在本机浏览器。';
      toast('已添加 ' + add.added.length + ' 张到「我的壁纸」');
    } catch (err) {
      const msg = String((err && err.message) || err || '处理失败');
      $('hmWallTip').textContent = '添加失败：' + msg;
      toast('添加失败：' + msg);
    }
  });

  $('hmLiveChk').addEventListener('change', (e) => {
    setLive(e.target.checked);
    paintPanel();
    toast(e.target.checked ? '动态壁纸已开启' : '动态壁纸已关闭');
  });
  $('hmMotionSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    setMotion(b.dataset.v);
    paintPanel();
  });
  $('hmGuideAgain').addEventListener('click', () => {
    LS.del('dk_guide_v1');
    closeSettings();
    window.scrollTo(0, 0);
    if (window.DK_PWA && window.DK_PWA.initGuide) window.DK_PWA.initGuide(true);
    toast('重播滑动引导：左右翻页 + 上滑小组件');
  });

  panelBuilt = true;
}

function paintPanel() {
  if (!panelBuilt) return;
  const st = wallState();
  const pool = readPool();
  const grid = $('hmWallGrid');
  grid.textContent = '';

  $('hmLibTabs').querySelectorAll('button[data-pool]').forEach((b) => {
    const on = b.dataset.pool === pool;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });

  const head = $('hmLibHead');
  const addHd = (text, count) => {
    const hd = document.createElement('div');
    hd.className = 'hm-lib-hd';
    const sp = document.createElement('span'); sp.textContent = text;
    const ct = document.createElement('i'); ct.textContent = count + ' 张';
    hd.append(sp, ct);
    grid.appendChild(hd);
  };
  const mkPreset = (w, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const tag = w.tag || (w.anime ? '动漫' : '');
    const on = st.mode === 'preset' && st.idx === i;
    b.className = 'hm-wall-sw' + (on ? ' on' : '') + (w.hot ? ' is-hot' : (w.anime ? ' is-anime' : ''));
    b.setAttribute('aria-pressed', String(on));
    b.title = w.hint;
    b.innerHTML = '<span class="hm-wall-thumb" style="background:' + w.swatch + '"></span><em>' + w.name + '</em>' + (tag ? '<i class="hm-wall-tag' + (w.scenery ? ' hm-tag-scene' : '') + '">' + tag + '</i>' : '');
    b.addEventListener('click', () => {
      setWallPreset(i);
      setPinned(true);
      paintPanel(true);
      $('hmWallTip').textContent = '已固定：' + w.name + '（每次打开保持这张；点「随机换一张」恢复当前库随机）';
      toast('壁纸：' + w.name);
    });
    return b;
  };

  if (pool === 'mix') {
    const a = libEntries('lib1');
    const b = libEntries('lib2');
    head.textContent = '🎲 混合随机：每次打开从 1 号壁纸库（心动）+ 2 号壁纸库（风景）混合抽一张，共 ' + (a.length + b.length) + ' 张。';
    addHd('💖 1号壁纸库 · 心动动漫', a.length);
    a.forEach(({ w, i }) => grid.appendChild(mkPreset(w, i)));
    addHd('🌿 2号壁纸库 · 治愈风景', b.length);
    b.forEach(({ w, i }) => grid.appendChild(mkPreset(w, i)));
  } else if (pool === 'lib1' || pool === 'lib2') {
    const m = WALL_LIBS[pool];
    const list = libEntries(pool);
    head.textContent = m.icon + ' ' + m.name + ' · ' + m.sub + '：共 ' + list.length + ' 张，每次打开随机一张；点壁纸可固定。';
    list.forEach(({ w, i }) => grid.appendChild(mkPreset(w, i)));
  } else if (pool === 'custom') {
    const list = getCustomWalls();
    head.textContent = '📁 我的壁纸（' + list.length + '/' + MAX_CUSTOM_WALLS + '）：自己上传，自动压到 900px 内，只存在本机浏览器；点 × 可删除。';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'hm-lib-empty';
      empty.innerHTML = '还没有自己的壁纸<br>点下方「＋ 添加我的壁纸」上传图片';
      grid.appendChild(empty);
    } else {
      list.forEach((data, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        const on = st.mode === 'photo' && st.photo === data;
        b.className = 'hm-wall-sw is-custom' + (on ? ' on' : '');
        b.setAttribute('aria-pressed', String(on));
        b.title = '我的壁纸 ' + (idx + 1);
        const th = document.createElement('span');
        th.className = 'hm-wall-thumb';
        th.style.backgroundImage = 'url("' + data + '")';
        th.style.backgroundPosition = 'center';
        th.style.backgroundSize = 'cover';
        const em = document.createElement('em'); em.textContent = '我的壁纸 ' + (idx + 1);
        const tag = document.createElement('i'); tag.className = 'hm-wall-tag hm-tag-mine'; tag.textContent = '我的';
        const del = document.createElement('span');
        del.className = 'hm-wall-del';
        del.setAttribute('role', 'button');
        del.setAttribute('aria-label', '删除我的壁纸 ' + (idx + 1));
        del.textContent = '×';
        del.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const cur = wallState();
          const wasActive = cur.mode === 'photo' && cur.photo === data;
          const next = removeCustomWall(idx);
          if (wasActive) {
            if (next.length) {
              setCustomWallByData(next[0]);
              setPinned(true);
            } else {
              try { localStorage.removeItem(KEYS.photo); } catch { /* ignore */ }
              savePool('mix');
              setPinned(false);
              rollPool('mix');
            }
          }
          paintPanel(true);
          $('hmWallTip').textContent = next.length
            ? '已删除 1 张，我的壁纸还剩 ' + next.length + ' 张。'
            : '已清空「我的壁纸」，恢复默认混合随机。';
          toast('已删除壁纸');
        });
        b.append(th, em, tag, del);
        b.addEventListener('click', () => {
          setCustomWallByData(data);
          setPinned(true);
          savePool('custom');
          paintPanel(true);
          $('hmWallTip').textContent = '已固定：我的壁纸 ' + (idx + 1) + '（只存在本机浏览器）';
          toast('壁纸：我的壁纸 ' + (idx + 1));
        });
        grid.appendChild(b);
      });
    }
  } else {
    const list = libEntries('classic');
    head.textContent = '🎨 经典预设：早期动漫网图与 6 套渐变壁纸，共 ' + list.length + ' 张。';
    list.forEach(({ w, i }) => grid.appendChild(mkPreset(w, i)));
  }

  $('hmLiveChk').checked = isLive();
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
  $('hmWallTip').textContent = defaultTip(readPool());
}
function closeSettings() {
  const mask = $('hmSetMask');
  const panel = $('hmSettings');
  if (mask) mask.hidden = true;
  if (panel) panel.hidden = true;
  document.body.classList.remove('hm-set-open');
}

/* ============ 启动：应用壁纸库 / 深浅色 / 动效 / 小组件顺序 ============ */
export function initLook() {
  // 首页简约版固定二次元浅色主题 + 壁纸库（2027-01-02）：
  // · 强制浅色，不再跟随手机系统深色；
  // · 1号库＝心动动漫，2号库＝治愈风景，默认「混合随机」：每次打开从 1号+2号 随机抽一张；
  // · 手动点过壁纸的会固定；旧版单张自定义照片自动迁入「我的壁纸」。
  try {
    localStorage.setItem(KEYS.theme, JSON.stringify('light'));
    // 旧版单张自定义照片 → 我的壁纸库
    try {
      const rawPhoto = localStorage.getItem(KEYS.photo);
      if (rawPhoto) {
        const data = JSON.parse(rawPhoto) || '';
        if (typeof data === 'string' && data && !getCustomWalls().includes(data)) {
          if (!getCustomWalls().length) addCustomWalls([data]);
        }
      }
    } catch { /* ignore */ }
    let pool = LS.get(KEYS.pool, null);
    if (!POOL_IDS.includes(pool)) { pool = 'mix'; LS.set(KEYS.pool, pool); }
    const migratedKey = 'dk_home_libs_v1';
    if (localStorage.getItem(migratedKey) !== '1') {
      localStorage.setItem(migratedKey, '1');
      const mode = LS.get(KEYS.mode, 'preset');
      const oldWallRaw = LS.get(KEYS.wall, null);
      const oldWall = oldWallRaw === null || oldWallRaw === undefined ? null : Number(oldWallRaw);
      const isOldDefault = oldWall === null || !Number.isFinite(oldWall) || oldWall === 0 || oldWall === 6 || oldWall === 13;
      if (mode === 'photo' && getCustomWalls().length) {
        pool = 'custom'; LS.set(KEYS.pool, 'custom'); LS.set(KEYS.pin, true);
      } else if (mode !== 'photo' && isOldDefault) {
        pool = 'mix'; LS.set(KEYS.pool, 'mix'); LS.set(KEYS.pin, false);
      } else {
        LS.set(KEYS.pin, true);
        const curPool = LS.get(KEYS.pool, null);
        if (!POOL_IDS.includes(curPool)) { pool = 'classic'; LS.set(KEYS.pool, 'classic'); }
        else pool = curPool;
      }
    }
    if (!isPinned()) {
      const p = LS.get(KEYS.pool, pool);
      if (p === 'custom' && !getCustomWalls().length) { pool = 'mix'; LS.set(KEYS.pool, 'mix'); }
      else pool = p;
      rollPool(pool);
    } else {
      applyLook();
    }
  } catch { /* 隐私模式忽略 */ }
  setTheme('light');
  applyWidgets();
  watchLook(() => { if (panelBuilt && $('hmSettings') && !$('hmSettings').hidden) paintPanel(true); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('hmSettings') && !$('hmSettings').hidden) closeSettings();
  });
  if (window.DK) window.DK.openSettings = openSettings;
  window.DK_HOME_LOOK = { openSettings, closeSettings, applyWidgets, widgetPrefs };
}

initLook();
