// Cloudflare Worker —— kuhai.de5.net/__fp
// 绑定：KV 命名空间变量名 FP_KV（命名空间 kfp-data）
// 路由：kuhai.de5.net/__fp（zone: kuhai.de5.net）
// 部署方式：Cloudflare 面板手动粘贴（2026-12-19）；本文件为仓库内留档（v3，同日扩展 cf/时钟偏移字段）。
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
    const now = Date.now();
    const cfOut = {
      country: cf.country, region: cf.region, regionCode: cf.regionCode, city: cf.city, postalCode: cf.postalCode,
      continent: cf.continent, colo: cf.colo, latitude: cf.latitude, longitude: cf.longitude, timezone: cf.timezone,
      asn: cf.asn, asOrganization: cf.asOrganization,
      tls: cf.tlsVersion, cipher: cf.tlsCipher, proto: cf.httpProtocol, rtt: cf.clientTcpRtt,
      acceptEncoding: cf.clientAcceptEncoding,
    };
    // TLS ClientHello 特征（存在才写，不硬取）
    if (cf.tlsClientHelloLength !== undefined) cfOut.tlsHelloLen = cf.tlsClientHelloLength;
    if (cf.tlsClientRandom) cfOut.tlsRand = cf.tlsClientRandom;
    if (cf.tlsClientExtensionsSha1) cfOut.tlsExt1 = cf.tlsClientExtensionsSha1;
    if (cf.tlsClientExtensionsSha1Le) cfOut.tlsExt1Le = cf.tlsClientExtensionsSha1Le;
    // botManagement 仅套餐具备时存在，取不到就跳过
    if (cf.botManagement && typeof cf.botManagement.score === 'number') {
      cfOut.botScore = cf.botManagement.score;
      if (typeof cf.botManagement.verifiedBot === 'boolean') cfOut.botVerified = cf.botManagement.verifiedBot;
    }
    // 时钟偏移：服务器收到时刻 - 客户端 ct（含网络延迟，仅作时序旁证）
    const ct = client && typeof client.ct === 'number' && isFinite(client.ct) ? client.ct : null;
    const skewMs = ct !== null ? now - ct : null;
    const rec = {
      ts: new Date(now).toISOString(),
      ip: request.headers.get('cf-connecting-ip'),
      ua: request.headers.get('user-agent'),
      lang: request.headers.get('accept-language'),
      ref: request.headers.get('referer'),
      skewMs,
      cf: cfOut,
      client
    };
    const key = 'fp:' + now.toString(36) + ':' + Math.random().toString(36).slice(2, 8);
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
