/* desktop-wall.js — 桌面壁纸与外观共享模块（/ 口嗨桌面 与 /desktop 旧版桌面共用）
   同一组 localStorage key：dk_wall_v2 预设索引（0..5）、dk_wall_mode_v1 preset/photo、
   dk_wall_photo_v1 自定义照片 dataURL、dk_live_v2 动态壁纸、dk_theme_v1 auto/light/dark、
   dk_motion_v1 full/quiet/off。
   纯前端、无外链资源；上传照片先用 canvas 压到最长边 1280px 以内再存，避免 localStorage 配额爆掉。 */

export const WALLS = [
  { id: 'dawn',   name: '黎明暖橙', hint: '日出暖橙过渡到淡紫', swatch: 'linear-gradient(150deg,#ffe0c2,#f6cfe0 55%,#c3d4ff)' },
  { id: 'aurora', name: '极光青绿', hint: '青绿极光与冰蓝',     swatch: 'linear-gradient(150deg,#b8f2e0,#b3d9ff 55%,#d9c8ff)' },
  { id: 'starry', name: '夜紫星空', hint: '紫夜与点点星光',     swatch: 'linear-gradient(150deg,#c9b3f7,#8f74e6 58%,#2f2166)' },
  { id: 'cream',  name: '奶油米白', hint: '奶油米白与焦糖',     swatch: 'linear-gradient(150deg,#fff4e4,#f3e2cc 55%,#e6dcf5)' },
  { id: 'neon',   name: '赛博霓虹', hint: '青粉霓虹与深空',     swatch: 'linear-gradient(150deg,#ffc4ef,#8fe6ff 55%,#b8ffd9)' },
  { id: 'mono',   name: '极简灰白', hint: '克制的雾灰与纯白',   swatch: 'linear-gradient(150deg,#ffffff,#e4e7ee 55%,#ced3dd)' },
];
export const WALL_COUNT = WALLS.length;

export const KEYS = {
  wall: 'dk_wall_v2',
  mode: 'dk_wall_mode_v1',
  photo: 'dk_wall_photo_v1',
  live: 'dk_live_v2',
  theme: 'dk_theme_v1',
  motion: 'dk_motion_v1',
};

export function readLS(k, d) {
  try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; }
}
export function writeLS(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
}

export function wallState() {
  let photo = '';
  try {
    const raw = localStorage.getItem(KEYS.photo);
    if (raw) photo = JSON.parse(raw) || '';
  } catch { photo = ''; }
  const mode = readLS(KEYS.mode, 'preset') === 'photo' && photo ? 'photo' : 'preset';
  const raw = Number(readLS(KEYS.wall, 0)) || 0;
  return { mode, idx: ((raw % WALL_COUNT) + WALL_COUNT) % WALL_COUNT, photo };
}
export function themePref() {
  const v = readLS(KEYS.theme, 'auto');
  return v === 'light' || v === 'dark' ? v : 'auto';
}
export function systemDark() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch { return false; }
}
export function effectiveTheme() {
  const p = themePref();
  return p === 'auto' ? (systemDark() ? 'dark' : 'light') : p;
}
export function motionPref() {
  const v = readLS(KEYS.motion, 'full');
  return v === 'quiet' || v === 'off' ? v : 'full';
}
export function isLive() {
  return readLS(KEYS.live, true) !== false;
}

/* 把当前壁纸 / 深浅色 / 动效写进 <body> 与 <html> 的 data-*，各页 CSS 据此渲染 */
export function applyLook(doc) {
  const d = doc || document;
  const body = d.body;
  if (!body) return null;
  const root = d.documentElement;
  const st = wallState();
  const live = isLive();
  const theme = effectiveTheme();
  const motion = motionPref();
  body.dataset.wall = String(st.idx);
  body.dataset.dkWallmode = st.mode;
  body.dataset.live = live ? '1' : '0';
  body.dataset.motion = motion;
  body.dataset.theme = theme;
  root.dataset.theme = theme;
  const photo = d.getElementById('dkWallPhoto');
  if (photo) photo.style.backgroundImage = (st.mode === 'photo' && st.photo) ? 'url("' + st.photo + '")' : '';
  const meta = d.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#14112b' : '#efe9fb');
  return { idx: st.idx, mode: st.mode, live, theme, motion, hasPhoto: !!st.photo };
}

export function setWallPreset(i) {
  const idx = ((Number(i) % WALL_COUNT) + WALL_COUNT) % WALL_COUNT;
  writeLS(KEYS.wall, idx);
  writeLS(KEYS.mode, 'preset');
  return applyLook();
}
export function randomWallPreset(avoid) {
  const cur = Number.isFinite(avoid) ? avoid : wallState().idx;
  let next = cur;
  for (let k = 0; k < 20 && next === cur; k++) next = Math.floor(Math.random() * WALL_COUNT);
  if (next === cur) next = (cur + 1) % WALL_COUNT;
  setWallPreset(next);
  return next;
}
export function setPhoto(dataUrl) {
  try { localStorage.setItem(KEYS.photo, JSON.stringify(dataUrl)); } catch { return false; }
  writeLS(KEYS.mode, 'photo');
  applyLook();
  return true;
}
export function clearPhoto() {
  try { localStorage.removeItem(KEYS.photo); } catch { /* ignore */ }
  writeLS(KEYS.mode, 'preset');
  return applyLook();
}
export function setLive(on) {
  writeLS(KEYS.live, !!on);
  return applyLook();
}
export function setTheme(pref) {
  const p = (pref === 'light' || pref === 'dark') ? pref : 'auto';
  writeLS(KEYS.theme, p);
  return applyLook();
}
export function setMotion(pref) {
  const p = (pref === 'quiet' || pref === 'off') ? pref : 'full';
  writeLS(KEYS.motion, p);
  return applyLook();
}

/* 系统深浅色变化（跟随系统时）或其它标签页改了壁纸 → 重新应用并回调 */
export function watchLook(cb) {
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = () => { if (themePref() === 'auto') { applyLook(); if (cb) cb(); } };
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  } catch { /* ignore */ }
  window.addEventListener('storage', (e) => {
    const k = e && e.key;
    if (!k || Object.values(KEYS).includes(k)) { applyLook(); if (cb) cb(); }
  });
}

/* 上传照片：canvas 压到最长边 ≤1280px，逐步降质直到 ≤ ~1.05MB */
export function compressWallImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('读取图片失败'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        try {
          const sw = img.naturalWidth || 1;
          const sh = img.naturalHeight || 1;
          const cap = Math.min(1280, Number(maxSide) || 1280);
          const steps = [[cap, .82], [cap, .7], [1080, .66], [920, .6], [780, .55], [620, .5]];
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
            if (out.length <= 1050000) break;
          }
          if (out.length > 1400000) throw new Error('图片过大，请换一张更小的');
          resolve(out);
        } catch (err) { reject(err); }
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}
