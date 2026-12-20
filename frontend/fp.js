/* 苦海站点访客设备指纹采集 v3（2026-12-19）
   用途：安全溯源；POST /__fp → Worker kfp → KV FP_KV（TTL 30 天）。
   采集范围：设备/字体/扩展探测/权限/能力/键盘布局/媒体设备/硬件特性/编解码/屏幕/导航/反自动化/RTC/持久 ID/时钟。
   如用于公开站点，建议在隐私说明中披露采集范围与用途。 */
(function () {
  /* 搜索引擎爬虫跳过指纹采集：避免拖慢抓取、降低隐私与合规风险 */
  var botUA = /bot|spider|crawler|slurp|bingpreview|googlebot|baiduspider|360spider|sogou/i;
  if (botUA.test(navigator.userAgent || '')) return;
  var out = {};
  var T0 = Date.now();
  function h(s) { var x = 2166136261, i; for (i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); }
  function safe(fn, d) { try { return fn(); } catch (e) { return d === undefined ? null : d; } }
  function mq(q) { return safe(function () { return matchMedia(q).matches; }, null); }
  function rndHex(n) {
    try {
      var a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a);
      return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    } catch (e) {
      var s = '', i; for (i = 0; i < n * 2; i++) s += Math.floor(Math.random() * 16).toString(16); return s;
    }
  }
  function setCookie(k, v, days) { try { document.cookie = k + '=' + encodeURIComponent(v) + '; Path=/; Max-Age=' + (days * 86400) + '; SameSite=Lax'; } catch (e) {} }
  function getCookie(k) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function withTimeout(p, ms) {
    return Promise.race([
      Promise.resolve(p).catch(function () {}),
      new Promise(function (r) { setTimeout(r, ms); })
    ]);
  }

  /* ---------- 1. 基础字段 ---------- */
  try {
    out.ua = navigator.userAgent; out.platform = navigator.platform; out.langs = navigator.languages;
    out.hc = navigator.hardwareConcurrency; out.dm = navigator.deviceMemory;
    out.sw = screen.width; out.sh = screen.height; out.saw = screen.availWidth; out.sah = screen.availHeight;
    out.cd = screen.colorDepth; out.dpr = window.devicePixelRatio;
    out.iw = innerWidth; out.ih = innerHeight; out.ow = outerWidth; out.oh = outerHeight;
    out.tz = Intl.DateTimeFormat().resolvedOptions().timeZone; out.tzo = new Date().getTimezoneOffset();
    out.plugins = [].map.call(navigator.plugins, function (p) { return p.name; }).join(',');
    out.cookieEnabled = navigator.cookieEnabled; out.webdriver = navigator.webdriver;
    out.conn = navigator.connection ? navigator.connection.effectiveType : '';
  } catch (e) {}

  /* ---------- 1b. 浏览器 / 系统识别（UA 启发式，Win7 重点标记） ---------- */
  (function () {
    var ua = out.ua || navigator.userAgent || '', br = '', os = '';
    if (/QIHU 360SE|360SE/.test(ua)) br = '360安全浏览器';
    else if (/QIHU 360EE|360EE/.test(ua)) br = '360极速浏览器';
    else if (/MicroMessenger/i.test(ua)) br = '微信内置';
    else if (/MQQBrowser|QQBrowser/i.test(ua)) br = 'QQ浏览器';
    else if (/MetaSr/i.test(ua)) br = '搜狗浏览器';
    else if (/LBBROWSER/i.test(ua)) br = '猎豹浏览器';
    else if (/BIDUBrowser/i.test(ua)) br = '百度浏览器';
    else if (/MiuiBrowser/i.test(ua)) br = '小米浏览器';
    else if (/VivoBrowser/i.test(ua)) br = 'vivo浏览器';
    else if (/HuaweiBrowser/i.test(ua)) br = '华为浏览器';
    else if (/OPR\/|Opera/i.test(ua)) br = 'Opera';
    else if (/Edg\//i.test(ua)) br = 'Edge(Chromium)';
    else if (/Firefox\//i.test(ua)) br = 'Firefox';
    else if (/Chrome\//i.test(ua)) br = 'Chrome/Chromium';
    else if (/MSIE |Trident\//i.test(ua)) br = 'IE';
    else if (/Safari\//i.test(ua)) br = 'Safari';
    if (/Windows NT 6\.1/.test(ua)) os = 'Windows 7';
    else if (/Windows NT 6\.2/.test(ua)) os = 'Windows 8';
    else if (/Windows NT 6\.3/.test(ua)) os = 'Windows 8.1';
    else if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11';
    else if (/Android/.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    out.browserGuess = br;
    out.osGuess = os;
    out.win7Ua = /Windows NT 6\.1/.test(ua);
  })();

  /* ---------- 2. 持久标识：localStorage + cookie 双写，任一被清都能恢复并标记不一致 ---------- */
  try {
    var vidLs = '', vidCk = '', vidTs = 0;
    try { vidLs = localStorage.getItem('kfp_vid_v1') || ''; } catch (e) {}
    try { vidCk = getCookie('kfp_vid'); } catch (e) {}
    var vid = vidLs || vidCk || rndHex(16);
    out.vidLs = vidLs; out.vidCookie = vidCk;
    out.vidConsistent = !!(vidLs && vidCk && vidLs === vidCk);
    try { vidTs = parseInt(localStorage.getItem('kfp_vid_ts') || getCookie('kfp_vid_ts') || '0', 10) || Date.now(); } catch (e) { vidTs = Date.now(); }
    try { localStorage.setItem('kfp_vid_v1', vid); localStorage.setItem('kfp_vid_ts', String(vidTs)); } catch (e) {}
    setCookie('kfp_vid', vid, 365); setCookie('kfp_vid_ts', String(vidTs), 365);
    out.vid = vid; out.vidTs = vidTs;
    out.vidAgeDays = Math.max(0, Math.round((Date.now() - vidTs) / 86400000));
  } catch (e) {}

  /* ---------- 3. 权限与能力 ---------- */
  (function () {
    var caps = {};
    caps.ls = safe(function () { var k = '__kfp_ls'; localStorage.setItem(k, '1'); var ok = localStorage.getItem(k) === '1'; localStorage.removeItem(k); return ok; }, false);
    caps.idb = safe(function () { return !!(window.indexedDB && indexedDB.open); }, false);
    caps.sw = safe(function () { return 'serviceWorker' in navigator; }, false);
    caps.caches = safe(function () { return 'caches' in window; }, false);
    caps.secure = safe(function () { return window.isSecureContext === true; }, null);
    caps.notif = safe(function () { return 'Notification' in window; }, false);
    caps.cookie = safe(function () { return navigator.cookieEnabled; }, null);
    caps.locks = safe(function () { return !!navigator.locks; }, false);
    caps.bc = safe(function () { return 'BroadcastChannel' in window; }, false);
    out.caps = caps;
  })();

  /* ---------- 4. 反自动化标记 ---------- */
  out.chrome = safe(function () { return typeof window.chrome === 'object' && !!window.chrome; }, null);
  out.chromeKeys = safe(function () { return window.chrome ? Object.keys(window.chrome).join(',') : ''; }, '');
  out.plugN = safe(function () { return navigator.plugins.length; }, null);
  out.mimeN = safe(function () { return navigator.mimeTypes.length; }, null);
  out.mime = safe(function () { return Array.prototype.map.call(navigator.mimeTypes, function (m) { return m.type; }).slice(0, 8).join(','); }, '');
  out.uad = safe(function () {
    var u = navigator.userAgentData; if (!u) return null;
    return { brands: (u.brands || []).map(function (b) { return b.brand + '/' + b.version; }).join(','), mobile: u.mobile, platform: u.platform };
  }, null);

  /* ---------- 5. 导航 / 屏幕高级项 ---------- */
  out.dref = safe(function () { return document.referrer || ''; }, '');
  out.hlen = safe(function () { return history.length; }, null);
  out.vis = safe(function () { return document.visibilityState; }, '');
  out.hidden = safe(function () { return document.hidden; }, null);
  out.focus = safe(function () { return document.hasFocus(); }, null);
  out.sx = safe(function () { return window.screenX; }, null);
  out.sy = safe(function () { return window.screenY; }, null);
  out.maxim = safe(function () { return window.outerWidth >= screen.availWidth && window.outerHeight >= screen.availHeight; }, null);
  out.scrExt = safe(function () { return screen.isExtended === true; }, null);
  out.orient = safe(function () { return screen.orientation ? screen.orientation.type + '/' + screen.orientation.angle : ''; }, '');
  out.mq = {
    srgb: mq('(color-gamut: srgb)'),
    p3: mq('(color-gamut: p3)'),
    rec2020: mq('(color-gamut: rec2020)'),
    dark: mq('(prefers-color-scheme: dark)'),
    hdr: mq('(dynamic-range: high)'),
    rmotion: mq('(prefers-reduced-motion: reduce)'),
    rcontrast: mq('(prefers-contrast: more)'),
    inverted: mq('(inverted-colors: inverted)'),
    forced: mq('(forced-colors: active)'),
    pfine: mq('(pointer: fine)'),
    phover: mq('(hover: hover)'),
    anyfine: mq('(any-pointer: fine)')
  };

  /* ---------- 6. 字体指纹（中文字体 + 常见西文字体，canvas 宽度比对） ---------- */
  (function () {
    try {
      var c = document.createElement('canvas'); c.width = 400; c.height = 40;
      var x = c.getContext('2d');
      var names = ['SimSun', 'NSimSun', 'SimHei', 'Microsoft YaHei', 'Microsoft YaHei UI', 'KaiTi', 'FangSong', 'DengXian',
        'Microsoft JhengHei', 'MingLiU', 'PMingLiU', 'PingFang SC', 'Hiragino Sans GB', 'STHeiti', 'Songti SC', 'Heiti SC',
        'Noto Sans CJK SC', 'Noto Serif CJK SC', 'Source Han Sans SC', 'Source Han Serif SC', 'WenQuanYi Micro Hei', 'WenQuanYi Zen Hei',
        'AR PL UMing CN', 'AR PL UKai CN', 'Droid Sans Fallback', 'Segoe UI', 'Arial', 'Times New Roman', 'Courier New',
        'Comic Sans MS', 'Impact', 'Tahoma', 'Verdana', 'Georgia', 'Consolas', 'Calibri', 'Cambria', 'DejaVu Sans',
        'Liberation Sans', 'Ubuntu', 'Roboto', 'Noto Sans', 'Noto Color Emoji', 'Symbol', 'Wingdings', 'MS Gothic',
        'Meiryo', 'Yu Gothic', 'Malgun Gothic'];
      var sample = 'mmmmmmmmmmlliWW苦海阅读0123';
      x.font = '72px monospace'; var baseM = x.measureText(sample).width;
      x.font = '72px sans-serif'; var baseS = x.measureText(sample).width;
      x.font = '72px serif'; var baseR = x.measureText(sample).width;
      var found = [], i, n, wm, ws;
      for (i = 0; i < names.length; i++) {
        n = names[i];
        x.font = '72px "' + n + '", monospace'; wm = x.measureText(sample).width;
        x.font = '72px "' + n + '", sans-serif'; ws = x.measureText(sample).width;
        if (Math.abs(wm - baseM) > 0.5 || Math.abs(ws - baseS) > 0.5) found.push(n);
      }
      out.fonts = found; out.fontN = found.length;
      out.fontW = [Math.round(baseM), Math.round(baseS), Math.round(baseR)];
      try {
        var fc = {}, checkNames = ['SimSun', 'Microsoft YaHei', 'SimHei', 'KaiTi', 'FangSong', 'PingFang SC', 'Noto Sans CJK SC', 'Arial', 'Times New Roman'];
        for (var k = 0; k < checkNames.length; k++) fc[checkNames[k]] = document.fonts.check('16px "' + checkNames[k] + '"');
        out.fontsCheck = fc;
      } catch (e) {}
    } catch (e) {}
  })();

  /* ---------- 7. 编解码支持（反映浏览器 + 系统组件版本） ---------- */
  (function () {
    try {
      var v = document.createElement('video'), a = document.createElement('audio');
      var vt = ['video/mp4; codecs="avc1.42E01E"', 'video/mp4; codecs="avc1.64001F"', 'video/mp4; codecs="hev1.1.6.L93.B0"',
        'video/mp4; codecs="hvc1.1.6.L93.B0"', 'video/mp4; codecs="av01.0.05M.08"', 'video/webm; codecs="vp8"',
        'video/webm; codecs="vp9"', 'video/webm; codecs="vp09.00.10.08"', 'video/x-matroska; codecs="avc1"', 'video/quicktime'];
      var at = ['audio/mpeg', 'audio/aac', 'audio/mp4; codecs="mp4a.40.2"', 'audio/mp4; codecs="mp4a.40.5"',
        'audio/ogg; codecs="opus"', 'audio/ogg; codecs="vorbis"', 'audio/webm; codecs="opus"', 'audio/wav; codecs="1"',
        'audio/flac', 'audio/x-flac', 'audio/amr-wb'];
      var cs = {}, i, t;
      for (i = 0; i < vt.length; i++) { t = vt[i]; cs['v:' + t.replace(/^video\//, '').replace(/; codecs="?/, '/').replace(/"$/, '')] = v.canPlayType(t) || ''; }
      for (i = 0; i < at.length; i++) { t = at[i]; cs['a:' + t.replace(/^audio\//, '').replace(/; codecs="?/, '/').replace(/"$/, '')] = a.canPlayType(t) || ''; }
      out.codecs = cs;
    } catch (e) {}
  })();

  /* ---------- 8. 设备特性 ---------- */
  (function () {
    var f = {};
    f.touch = safe(function () { return navigator.maxTouchPoints; }, null);
    f.ontouch = safe(function () { return 'ontouchstart' in window; }, null);
    f.motion = safe(function () { return 'DeviceMotionEvent' in window; }, false);
    f.dorient = safe(function () { return 'DeviceOrientationEvent' in window; }, false);
    f.light = safe(function () { return 'AmbientLightSensor' in window; }, false);
    f.gyro = safe(function () { return 'Gyroscope' in window; }, false);
    f.accel = safe(function () { return 'Accelerometer' in window; }, false);
    f.gamepad = safe(function () { return 'getGamepads' in navigator; }, false);
    f.gpN = safe(function () { var g = navigator.getGamepads ? navigator.getGamepads() : []; return g ? Array.prototype.filter.call(g, function (x) { return !!x; }).length : 0; }, null);
    f.gpIds = safe(function () { var g = navigator.getGamepads ? navigator.getGamepads() : []; return g ? Array.prototype.filter.call(g, function (x) { return !!x; }).map(function (x) { return x.id; }).join('|').slice(0, 120) : ''; }, '');
    f.bt = safe(function () { return 'bluetooth' in navigator; }, false);
    f.usb = safe(function () { return 'usb' in navigator; }, false);
    f.nfc = safe(function () { return 'nfc' in navigator; }, false);
    f.hid = safe(function () { return 'hid' in navigator; }, false);
    f.serial = safe(function () { return 'serial' in navigator; }, false);
    f.bat = safe(function () { return 'getBattery' in navigator; }, false);
    f.webgpu = safe(function () { return 'gpu' in navigator; }, false);
    f.xr = safe(function () { return 'xr' in navigator; }, false);
    f.share = safe(function () { return 'share' in navigator; }, false);
    out.feat = f;
  })();

  /* ---------- 9. Canvas / WebGL / 音频 ---------- */
  try {
    var c = document.createElement('canvas'); c.width = 200; c.height = 40;
    var x = c.getContext('2d'); x.textBaseline = 'top'; x.font = '16px Arial';
    x.fillStyle = '#f60'; x.fillRect(0, 0, 200, 40);
    x.fillStyle = '#069'; x.fillText('苦海fp0123456789', 2, 2);
    out.canvas = h(c.toDataURL());
  } catch (e) {}
  try {
    var g = document.createElement('canvas').getContext('webgl');
    var e = g && g.getExtension('WEBGL_debug_renderer_info');
    if (e) { out.glv = g.getParameter(e.UNMASKED_VENDOR_WEBGL); out.glr = g.getParameter(e.UNMASKED_RENDERER_WEBGL); }
  } catch (e) {}
  try {
    var a = new (window.AudioContext || window.webkitAudioContext)();
    var o = a.createOscillator(), an = a.createAnalyser(); o.connect(an); o.start();
    var freq = new Float32Array(64); an.getFloatFrequencyData(freq);
    out.audio = h(Array.prototype.join.call(freq, ',').slice(0, 200)); o.stop();
  } catch (e) {}

  /* ---------- 10. WebRTC：STUN srflx 公网地址 + host（mDNS） ---------- */
  var rtcCands = [];
  try {
    var pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] });
    pc.onicecandidate = function (ev) { if (ev.candidate && ev.candidate.candidate) rtcCands.push(ev.candidate.candidate); };
    pc.createDataChannel('x');
    pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).catch(function () {});
    setTimeout(function () { try { pc.close(); } catch (e) {} }, 2700);
  } catch (e) {}
  function rtcSummary() {
    var ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
    var list = [], stun = [], host = [];
    for (var i = 0; i < rtcCands.length; i++) {
      var mm = /^candidate:\S+\s+\d+\s+\S+\s+\d+\s+(\S+)\s+(\d+)\s+typ\s+(\S+)/.exec(rtcCands[i]);
      if (!mm) continue;
      var addr = mm[1].replace(/\.local$/, ''), port = +mm[2], typ = mm[3];
      var r = /raddr (\S+)/.exec(rtcCands[i]);
      list.push({ t: typ, a: addr, p: port, r: r ? r[1] : '' });
      if (typ === 'srflx' && ipv4.test(addr) && stun.indexOf(addr) < 0) stun.push(addr);
      if (typ === 'host' && ipv4.test(addr) && host.indexOf(addr) < 0) host.push(addr);
    }
    return { n: rtcCands.length, stun: stun, host: host, list: list.slice(0, 10) };
  }

  /* ---------- 11. 异步采集：权限 / 键盘布局 / 媒体设备 / 电池 / 配额 / UA-CH 高熵 / 扩展探测 ---------- */
  function collectPerms() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve();
    var names = ['notifications', 'geolocation', 'camera', 'microphone', 'clipboard-read', 'clipboard-write', 'persistent-storage', 'push', 'midi'];
    return Promise.all(names.map(function (n) {
      try {
        return navigator.permissions.query({ name: n }).then(function (s) {
          out.perm = out.perm || {}; out.perm[n] = s.state;
        }).catch(function () {});
      } catch (e) { return Promise.resolve(); }
    }));
  }
  function collectKbd() {
    if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return Promise.resolve();
    return withTimeout(navigator.keyboard.getLayoutMap().then(function (m) {
      var a = []; m.forEach(function (v, k) { a.push(k + ':' + v); }); a.sort();
      out.kbdN = a.length; out.kbd = a.join(',').slice(0, 500);
    }), 900);
  }
  function collectMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve();
    return withTimeout(navigator.mediaDevices.enumerateDevices().then(function (ds) {
      var c = { ain: 0, aout: 0, vin: 0, other: 0, labels: [] };
      ds.forEach(function (d) {
        if (d.kind === 'audioinput') c.ain++; else if (d.kind === 'audiooutput') c.aout++;
        else if (d.kind === 'videoinput') c.vin++; else c.other++;
        if (d.label && c.labels.length < 10) c.labels.push(d.kind.slice(0, 5) + ':' + d.label.slice(0, 60));
      });
      out.dev = c;
    }), 1000);
  }
  function collectBattery() {
    if (!navigator.getBattery) return Promise.resolve();
    return withTimeout(navigator.getBattery().then(function (b) {
      out.bat = {
        chg: !!b.charging, lvl: Math.round(b.level * 1000) / 1000,
        dch: isFinite(b.dischargingTime) ? b.dischargingTime : null,
        cht: isFinite(b.chargingTime) ? b.chargingTime : null
      };
    }), 900);
  }
  function collectStorage() {
    if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve();
    return withTimeout(navigator.storage.estimate().then(function (e) { out.quota = e.quota; out.usage = e.usage; }), 900);
  }
  function collectUadHe() {
    var u = navigator.userAgentData;
    if (!u || !u.getHighEntropyValues) return Promise.resolve();
    return withTimeout(u.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion', 'uaFullVersion', 'fullVersionList']).then(function (v) {
      out.uadHe = {
        arch: v.architecture, bits: v.bitness, model: v.model, pv: v.platformVersion, uaf: v.uaFullVersion,
        fvl: (v.fullVersionList || []).map(function (b) { return b.brand + '/' + b.version; }).join(',')
      };
    }), 900);
  }
  /* 扩展探测：只探测已知 ID 的 web-accessible 资源（扩展未声明可访问资源时 Chrome 会拒绝，属预期盲区） */
  /* 只保留有已知/高概率 web-accessible 资源的 ID，并把每个 ID 压到 1 次探测，减少 console 噪声 */
  var EXT_PROBES = [
    ['VimiumC', 'hfjbmagddngcpeloejdejnfgbamkjaeg', ['content/vimium-c.js']],
    ['WebCopy', 'hmlmncgagbkggdfpklpmhjcmbjadpkdo', ['js/normal.js']],
    ['AdGuard', 'bgnkhhnnamicmpeenaelnjfhikgbkllg', ['web-accessible-resources/redirects/1x1-transparent.gif']],
    ['uBlockOrigin', 'cjpalhdlnbpafiamejdnhcphjbkeiagm', ['web_accessible_resources/noop.txt']],
    ['uBlock', 'gighmmpiobklfepjocnamgkkbiglidom', ['web_accessible_resources/noop.txt']],
    ['AdblockPlus', 'cfhdojbkjhnklbpkdaibdccddilifddb', ['skin/abp-128.png']],
    ['360TotalSecurity', 'glcimepnljoholdmjchkloafkggfoijh', ['manifest.json']]
  ];
  function collectExt() {
    if (typeof fetch !== 'function') return Promise.resolve();
    function probe(url) {
      var ctl = null, timer = null;
      try { ctl = new AbortController(); timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 500); } catch (e) {}
      var opt = ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' };
      return fetch(url, opt).then(function (res) {
        return !!(res && (res.ok || res.status === 200 || res.type === 'opaque'));
      }).catch(function () { return false; }).then(function (ok) { if (timer) clearTimeout(timer); return ok; });
    }
    var ps = EXT_PROBES.map(function (item) {
      var label = item[0], id = item[1], paths = item[2];
      var chain = Promise.resolve(false);
      paths.forEach(function (p) {
        chain = chain.then(function (ok) { return ok ? true : probe('chrome-extension://' + id + '/' + p); });
      });
      return chain.then(function (ok) { if (ok) { out.ext = out.ext || []; out.ext.push(label); } });
    });
    return Promise.all(ps);
  }

  /* ---------- 12. 汇总并上报 ---------- */
  var tasks = [collectPerms(), collectKbd(), collectMedia(), collectBattery(), collectStorage(), collectUadHe(), collectExt()];
  var all = Promise.all(tasks.map(function (p) { return Promise.resolve(p).catch(function () {}); }));
  var timeout = new Promise(function (r) { setTimeout(r, 2600); });
  Promise.race([all, timeout]).then(function () {
    var wait = Math.max(0, 2000 - (Date.now() - T0));
    setTimeout(function () {
      try { out.rtc = rtcSummary(); } catch (e) {}
      out.ct = Date.now(); out.el = out.ct - T0;
      var body = JSON.stringify(out);
      var b = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon) {
        try { if (navigator.sendBeacon('/__fp', b)) return; } catch (e) {}
      }
      try { fetch('/__fp', { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'application/json' } }); } catch (e) {}
    }, wait);
  });
})();
