/* 苦海站点访客设备指纹采集（2026-12-19）
   用途：安全溯源；POST /__fp → Worker kfp → KV FP_KV（TTL 30 天）。
   如用于公开站点，建议在隐私说明中披露采集范围与用途。 */
(function () {
  var out = {};
  function h(s){var x=2166136261,i;for(i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619);}return (x>>>0).toString(16);}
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
  var ips = [];
  try {
    var pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.onicecandidate = function (ev) {
      if (ev.candidate && ev.candidate.candidate) {
        var m = ev.candidate.candidate.match(/(\d{1,3}\.){3}\d{1,3}|[0-9a-fA-F:]{4,}/g);
        if (m) m.forEach(function (s) { ips.push(s); });
      }
    };
    pc.createDataChannel('x');
    pc.createOffer().then(function (o) { pc.setLocalDescription(o); });
  } catch (e) {}
  setTimeout(function () {
    out.rtc = ips.filter(function (v, i, a) { return a.indexOf(v) === i; });
    var b = new Blob([JSON.stringify(out)], { type: 'application/json' });
    if (navigator.sendBeacon) navigator.sendBeacon('/__fp', b);
    else fetch('/__fp', { method: 'POST', body: JSON.stringify(out), keepalive: true, headers: { 'Content-Type': 'application/json' } });
  }, 2000);
})();
