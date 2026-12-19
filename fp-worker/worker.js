// Cloudflare Worker —— kuhai.de5.net/__fp
// 绑定：KV 命名空间变量名 FP_KV（命名空间 kfp-data）
// 路由：kuhai.de5.net/__fp（zone: kuhai.de5.net）
// 部署方式：Cloudflare 面板手动粘贴（2026-12-19），本文件为仓库内留档。
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (url.pathname !== '/__fp') return new Response('not found', { status: 404 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response('method not allowed', { status: 405, headers: cors });

    let client = null;
    try { client = await request.json(); } catch (e) {}
    const cf = request.cf || {};
    const rec = {
      ts: new Date().toISOString(),
      ip: request.headers.get('cf-connecting-ip'),
      ua: request.headers.get('user-agent'),
      lang: request.headers.get('accept-language'),
      ref: request.headers.get('referer'),
      cf: {
        country: cf.country, city: cf.city, region: cf.region, timezone: cf.timezone,
        asn: cf.asn, asOrganization: cf.asOrganization,
        tls: cf.tlsVersion, cipher: cf.tlsCipher, proto: cf.httpProtocol,
        rtt: cf.clientTcpRtt, acceptEncoding: cf.clientAcceptEncoding
      },
      client
    };
    const key = 'fp:' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 8);
    try {
      if (env.FP_KV) await env.FP_KV.put(key, JSON.stringify(rec), { expirationTtl: 2592000 });
      else console.log('FP_KV binding missing');
    } catch (e) {
      console.log('FP KV error: ' + (e && e.message));
    }
    console.log('FP ' + JSON.stringify(rec));
    return new Response(null, { status: 204, headers: cors });
  }
};
