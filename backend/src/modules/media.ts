// ================================================================
//  媒体代理模块：音乐试听 / 小说阅读 / 影视搜索
//  统一处理「上游接口需要 CORS 与 UA、前端不能直连」的问题。
//  只做代理与数据裁剪，不涉及站内数据表。
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';

const routes = new Hono<Env>();

// ---------------- 音乐（网易云解析代理，Worker 侧转发） ----------------
// 手机端不能直连第三方解析站，统一由本 Worker 转发；
// 上游偶发 503 / Cloudflare 挑战页，这里做一次重试并识别 HTML 响应。

const GD_API = 'https://music-api.gdstudio.xyz/api.php';
const GD_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

/** 向解析站请求 JSON；返回 HTML 挑战页 / 非 JSON 时按失败处理 */
async function gdstudioFetch(params: Record<string, string>): Promise<any | null> {
  const qs = new URLSearchParams({ ...params }).toString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(`${GD_API}?${qs}`, {
      headers: { 'User-Agent': GD_UA, Accept: 'application/json' },
      signal: controller.signal,
    });
    const text = await resp.text();
    if (!resp.ok || /^\s*<html/i.test(text)) return null;
    try { return JSON.parse(text); } catch { return null; }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 把解析站行结构裁剪成前端统一格式 */
function mapGdRow(x: any) {
  const artist = Array.isArray(x.artist) ? x.artist.join('/') : (x.artist || '');
  return {
    id: x.id,
    name: x.name || '',
    artist,
    album: x.album || '',
    artwork: '',
    picId: x.pic_id || '',
    urlId: x.url_id || x.id,
    source: x.source || 'netease',
    duration: 0,
  };
}

// ---------------- 兜底源 A：Deezer（免 key，只给 30 秒试听直链） ----------------
// 适用场景：解析站被限流时仍能搜到歌、能听 30 秒（猜歌名/试听足够），
// 不适合当主播放器——完整音频需要 OAuth + DRM，拿不到。
async function deezerSearch(keyword: string): Promise<any[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(
      `https://api.deezer.com/search?q=${encodeURIComponent(keyword)}&limit=20`,
      { headers: { 'User-Agent': GD_UA, Accept: 'application/json' }, signal: controller.signal }
    );
    if (!resp.ok) return [];
    const data = (await resp.json()) as any;
    return (data?.data || [])
      .filter((t: any) => t?.title && t?.preview)
      .map((t: any) => ({
        id: 'dz' + t.id,
        name: t.title_short || t.title,
        artist: t.artist?.name || '',
        album: t.album?.title || '',
        artwork: t.album?.cover_medium || t.album?.cover || '',
        picId: '',
        urlId: String(t.id),
        source: 'deezer',
        preview: t.preview,
        duration: Math.round(t.duration || 30),
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ---------------- 兜底源 B：Audius（免 key，完整音频流，华语曲库很弱） ----------------
// 只作为最后一道：欧美独立音乐为主，但直链稳定、完全合规、不会被 CF 共享 IP 牵连。
const AUDIUS_APP = 'kuhai_radio';

async function audiusSearch(keyword: string): Promise<any[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(keyword)}&app_name=${AUDIUS_APP}&limit=20`,
      { headers: { Accept: 'application/json' }, signal: controller.signal }
    );
    if (!resp.ok) return [];
    const data = (await resp.json()) as any;
    return (data?.data || [])
      .filter((t: any) => t?.title && t?.id)
      .map((t: any) => {
        const art = t.artwork || {};
        return {
          id: 'au' + t.id,
          name: t.title,
          artist: t.user?.name || '',
          album: t.album_backlink ? '' : '',
          artwork: art['480x480'] || art['150x150'] || '',
          picId: '',
          urlId: String(t.id),
          source: 'audius',
          // 该地址 302 跳到音频节点，<audio> 可直接播，不需要再走 /api/music/url
          preview: `https://api.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=${AUDIUS_APP}`,
          duration: Math.round(t.duration || 0),
        };
      });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ---------------- 兜底源 A：酷我（中文曲库完整，直链是整首 MP3） ----------------
// 解析站被限流后，华语歌在 Deezer 几乎搜不到、Audius 只有翻唱，
// 酷我搜索 + antiserver 转链能直接拿到完整 mp3，作为第一顺位兜底。
const KUWO_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

function kuwoText(s: any): string {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, '')
    .trim();
}

async function kuwoSearch(keyword: string): Promise<any[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const url =
      `https://search.kuwo.cn/r.s?all=${encodeURIComponent(keyword)}` +
      '&ft=music&itemset=web_2013&client=kt&pn=0&rn=20&rformat=json&encoding=utf8';
    const resp = await fetch(url, {
      headers: { 'User-Agent': KUWO_UA, Accept: '*/*' },
      signal: controller.signal,
    });
    if (!resp.ok) return [];
    const text = await resp.text();
    // 上游返回的是单引号伪 JSON，先转双引号再解析
    let data: any = null;
    try {
      data = JSON.parse(text.replace(/'/g, '"'));
    } catch {
      return [];
    }
    return (data?.abslist || [])
      .filter((t: any) => t?.SONGNAME && (t?.MUSICRID || t?.DC_TARGETID))
      // 原曲优先：DJ 版 / 伴奏 / KTV / 翻唱 / 现场 / 串烧 排到后面；
      // 名字特别长的多半是拼盘或串烧，再降一档，避免第一首是演唱会大杂烩。
      .sort((a: any, b: any) => {
        const score = (x: any) => {
          const name = String(x.SONGNAME || '');
          let s = 0;
          if (/DJ|dj版|伴奏|KTV|翻唱|remix|Remix|混音|铃声|片段|live|Live|现场|演唱会|串烧|音乐节/i.test(name)) s += 2;
          if (name.length > 14) s += 1;
          return s;
        };
        return score(a) - score(b);
      })
      .map((t: any) => {
        const rid = String(t.MUSICRID || 'MUSIC_' + t.DC_TARGETID).replace(/^MUSIC_/, '');
        const pic = String(t.web_albumpic_short || '');
        return {
          id: 'kw' + rid,
          name: kuwoText(t.SONGNAME),
          artist: kuwoText(t.ARTIST),
          album: kuwoText(t.ALBUM),
          artwork: pic ? (pic.startsWith('http') ? pic : 'https://img1.kuwo.cn/star/albumcover/' + pic.replace(/^\//, '')) : '',
          picId: '',
          urlId: rid,
          source: 'kuwo',
          duration: Math.round(Number(t.DURATION) || 0),
        };
      });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** 酷我 rid → 整首 mp3 直链（antiserver 返回纯文本 URL） */
async function kuwoUrl(rid: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(
      `https://antiserver.kuwo.cn/anti.s?type=convert_url&format=mp3&response=url&rid=MUSIC_${encodeURIComponent(rid)}`,
      { headers: { 'User-Agent': KUWO_UA }, signal: controller.signal }
    );
    if (!resp.ok) return '';
    const text = (await resp.text()).trim();
    return /^https?:\/\//i.test(text) ? text : '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

routes.get('/api/music/search', async (c) => {
  const keyword = String(c.req.query('keyword') || '').trim();
  if (!keyword) return c.json({ songs: [] });

  // 0) KV 缓存：解析站按出口 IP 限流（返回 "Rate limit"），
  //    同一关键词 30 分钟内只打一次上游，首页热门 + 猜歌名会反复查同一批词。
  const cacheKey = 'msearch:v1:' + keyword.toLowerCase();
  const kv = c.env.IMG_KV;
  try {
    const hit = await kv.get(cacheKey, 'json');
    if (hit && Array.isArray((hit as any).songs) && (hit as any).songs.length) {
      return c.json({ songs: (hit as any).songs, source: (hit as any).source, cached: true });
    }
  } catch { /* 缓存读失败不影响主流程 */ }

  // 1) 网易云解析站
  const rows = await gdstudioFetch({ types: 'search', source: 'netease', name: keyword, count: '20', pages: '1' });
  if (Array.isArray(rows) && rows.length) {
    const songs = rows.map(mapGdRow);
    try { await kv.put(cacheKey, JSON.stringify({ songs, source: 'netease' }), { expirationTtl: 1800 }); } catch { /* 忽略 */ }
    return c.json({ songs, source: 'netease' });
  }

  // 2) 兜底 A：酷我（华语曲库完整，直链整首 MP3）
  const kwRows = await kuwoSearch(keyword);
  if (kwRows.length) {
    try { await kv.put(cacheKey, JSON.stringify({ songs: kwRows, source: 'kuwo' }), { expirationTtl: 1800 }); } catch { /* 忽略 */ }
    return c.json({ songs: kwRows, source: 'kuwo', note: '解析站限流，已切到酷我音源' });
  }

  // 3) 兜底 B：Deezer（免 key，30 秒试听直链）
  const dz = await deezerSearch(keyword);
  if (dz.length) {
    try { await kv.put(cacheKey, JSON.stringify({ songs: dz, source: 'deezer' }), { expirationTtl: 1800 }); } catch { /* 忽略 */ }
    return c.json({ songs: dz, source: 'deezer', note: '上游限流，当前为 Deezer 30 秒试听' });
  }

  // 3) 兜底 B：Audius（免 key，完整音频流）
  const au = await audiusSearch(keyword);
  if (au.length) {
    try { await kv.put(cacheKey, JSON.stringify({ songs: au, source: 'audius' }), { expirationTtl: 1800 }); } catch { /* 忽略 */ }
    return c.json({ songs: au, source: 'audius' });
  }

  // 4) 兜底 C：iTunes 30 秒预览（解析站不可用时仍能试听，preview 可直接播放）
  try {
    const resp = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(keyword)}&media=music&limit=20`
    );
    const data = (await resp.json()) as any;
    const songs = (data?.results || []).map((item: any) => ({
      id: item.trackId,
      name: item.trackName,
      artist: item.artistName,
      album: item.collectionName || '',
      artwork: item.artworkUrl100?.replace('100x100', '300x300') || '',
      picId: '',
      urlId: String(item.trackId || ''),
      source: 'itunes',
      preview: item.previewUrl || '',
      duration: Math.round(item.trackTimeMillis / 1000),
    }));
    if (songs.length) {
      try { await kv.put(cacheKey, JSON.stringify({ songs, source: 'itunes' }), { expirationTtl: 1800 }); } catch { /* 忽略 */ }
    }
    return c.json({ songs, source: 'itunes' });
  } catch (e: any) {
    console.error('音乐搜索兜底失败:', e);
    return c.json({ songs: [], error: '搜索失败: ' + e.message });
  }
});

routes.get('/api/music/pic', async (c) => {
  const id = String(c.req.query('id') || '').trim();
  const source = String(c.req.query('source') || 'netease');
  if (!id) return c.json({ url: '' });
  const data = await gdstudioFetch({ types: 'pic', source, id, size: '300' });
  return c.json({ url: data?.url || '' });
});

routes.get('/api/music/url', async (c) => {
  const id = String(c.req.query('id') || '').trim();
  const source = String(c.req.query('source') || 'netease');
  if (!id) return c.json({ url: '' });

  // Audius：直链可直接拼出来，不用打上游
  if (source === 'audius') {
    return c.json({ url: `https://api.audius.co/v1/tracks/${encodeURIComponent(id)}/stream?app_name=${AUDIUS_APP}` });
  }
  // Deezer：只有 30 秒 preview，前端搜索时已带 preview，这里拿不到不带 preview 时的直链
  if (source === 'deezer') return c.json({ url: '' });
  // 酷我：rid 换整首直链
  if (source === 'kuwo') {
    const u = await kuwoUrl(id);
    return c.json({ url: u });
  }

  // 解析站偶发 503，间隔后降码率重试一次
  let data = await gdstudioFetch({ types: 'url', source, id, br: '320' });
  if (!data?.url) {
    await new Promise((r) => setTimeout(r, 600));
    data = await gdstudioFetch({ types: 'url', source, id, br: '128' });
  }
  if (data?.url) return c.json({ url: data.url, br: data.br || 128 });

  return c.json({ url: '' });
});

// ---------------- 小说（中文维基文库 API 代理） ----------------
// 维基文库在国内被墙，手机端只能经由本 Worker 读取；公版/自由许可文本。

const WIKISOURCE_API = 'https://zh.wikisource.org/w/api.php';
// Wikimedia 要求请求带可辨识的 User-Agent，否则可能被 403
const WIKISOURCE_UA = 'KuhaiNovel/1.0 (https://kuhai.de5.net)';

/** 统一请求维基文库 API（带 KV 缓存 1 天，减少上游压力） */
async function wsJson(c: any, params: Record<string, string>): Promise<any> {
  const qs = new URLSearchParams({ ...params, format: 'json', utf8: '1' }).toString();
  const key = `novel:ws:${qs}`;
  try {
    const cached = await c.env.IMG_KV.get(key);
    if (cached) return JSON.parse(cached);
  } catch {
    /* KV 不可用时直接请求 */
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(`${WIKISOURCE_API}?${qs}`, {
      headers: { 'User-Agent': WIKISOURCE_UA, Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`维基文库返回 ${resp.status}`);
    const data = (await resp.json()) as any;
    try {
      await c.env.IMG_KV.put(key, JSON.stringify(data), { expirationTtl: 86400 });
    } catch {
      /* 缓存失败不影响结果 */
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

routes.get('/api/novel/search', async (c) => {
  const keyword = String(c.req.query('keyword') || '').trim();
  if (!keyword) return c.json({ books: [] });

  try {
    const data = await wsJson(c, {
      action: 'query',
      list: 'search',
      srsearch: keyword,
      srnamespace: '0',
      srlimit: '20',
    });
    const books = (data?.query?.search || []).map((it: any) => ({
      id: it.title,
      title: it.title,
      author: '中文维基文库',
      cover: '',
      category: '',
      description: String(it.snippet || '').replace(/<[^>]+>/g, ''),
      words: it.wordcount || 0,
      status: '',
    }));
    if (!books.length) return c.json({ books: [], error: '没有找到相关作品' });
    return c.json({ books, source: '中文维基文库（CC BY-SA）' });
  } catch (e: any) {
    return c.json({ books: [], error: e.message });
  }
});

routes.get('/api/novel/chapters', async (c) => {
  const id = String(c.req.query('id') || '').trim();
  if (!id) return c.json({ chapters: [] });

  try {
    const data = await wsJson(c, {
      action: 'query',
      prop: 'links',
      titles: id,
      plnamespace: '0',
      pllimit: '500',
    });
    // MediaWiki 默认把 pages 返回成对象（以 pageid 为键），这里统一取第一个
    const pages: any = data?.query?.pages || {};
    const page: any = Array.isArray(pages) ? pages[0] : Object.values(pages)[0];
    const titles: string[] = (page?.links || []).map((l: any) => l.title);

    let chapters = titles
      .filter((t) => t.startsWith(`${id}/`))
      .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN', { numeric: true }))
      .map((t, i) => ({ index: i, title: t.slice(id.length + 1), link: t }));

    // 没有子页面（单页作品）时整页作为一章
    if (!chapters.length) chapters = [{ index: 0, title: id, link: id }];

    return c.json({ chapters, total: chapters.length });
  } catch (e: any) {
    return c.json({ chapters: [], error: e.message });
  }
});

routes.get('/api/novel/content', async (c) => {
  const link = String(c.req.query('link') || '').trim();
  if (!link) return c.json({ content: '' });

  try {
    const data = await wsJson(c, {
      action: 'query',
      prop: 'extracts',
      explaintext: '1',
      titles: link,
    });
    const pages: any = data?.query?.pages || {};
    const page: any = Array.isArray(pages) ? pages[0] : Object.values(pages)[0];
    const text = page?.extract || '';
    // 去掉章节页顶部的导航行（如「回目录　下一回」）
    const cleaned = text
      .split('\n')
      .filter((line: string) =>
        line.replace(/[\s\u3000]/g, '').replace(/(回目录|上一回|下一回|目錄|目录)/g, '').length > 0
      )
      .join('\n')
      .trim();
    if (!cleaned) return c.json({ content: '', error: '该页面没有可读正文' });
    return c.json({ content: cleaned, source: '中文维基文库（CC BY-SA）' });
  } catch (e: any) {
    return c.json({ content: '', error: e.message });
  }
});

// ---------------- 影视（苹果 CMS 资源站代理） ----------------
// 上游多线路用 $$$ 分隔，每条线路内剧集用 # 分隔、每集「剧名$地址」。
// 不同站点会混入网页播放器 share 地址（非 m3u8），这里自动挑选 m3u8 直链最优线路，
// 并规整成前端可直接解析的「剧名$url#剧名$url」串。多个源依次兜底，避免单源被风控后整站不可用。

const VIDEO_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

// 备用采集源列表（按优先级排序；旧源 apibdzy 已被 Cloudflare 人机挑战拦截，仅留作兜底）
const VIDEO_SOURCES: string[] = [
  'http://subocaiji.com/api.php/provide/vod/',
  'https://ffzy5.tv/api.php/provide/vod/',
  'https://api.apibdzy.com/api.php/provide/vod/',
];

/** 解析一条线路内的剧集：「剧名$地址#剧名$地址」 */
function parseVideoLine(line: string): { name: string; url: string }[] {
  return line.split('#').map((ep) => {
    const idx = ep.indexOf('$');
    const name = idx >= 0 ? ep.slice(0, idx) : ep;
    const url = idx >= 0 ? ep.slice(idx + 1) : '';
    return { name: name.trim() || '播放', url: url.trim() };
  }).filter((ep) => ep.url);
}

/** 从多线路里挑 m3u8 直链最多的一条，规整成统一剧集串 */
function normalizePlayUrl(raw: string): string {
  if (!raw) return '';
  const lines = raw.split('$$$').map(parseVideoLine).filter((eps) => eps.length);
  if (!lines.length) return '';
  // 评分：m3u8 直链数量优先，其次剧集总数
  const lineScore = (eps: { url: string }[]) =>
    eps.filter((e) => /\.m3u8(\?|#|$)/i.test(e.url)).length * 1000 + eps.length;
  lines.sort((a, b) => lineScore(b) - lineScore(a));
  return lines[0].map((e) => `${e.name}$${e.url}`).join('#');
}

/** 向单个采集源请求搜索结果；超时 / 非 JSON / 空列表时返回 null，交由下一个源兜底 */
async function fetchVideoSource(base: string, keyword: string): Promise<any[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(`${base}?ac=videolist&wd=${encodeURIComponent(keyword)}`, {
      headers: { 'User-Agent': VIDEO_UA, Accept: 'application/json' },
      signal: controller.signal,
    });
    const text = await resp.text();
    let data: any = null;
    try { data = JSON.parse(text); } catch { data = null; }
    if (!resp.ok || !data || !Array.isArray(data.list)) return null;
    return data.list;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

routes.get('/api/video/search', async (c) => {
  const keyword = String(c.req.query('keyword') || '').trim();
  if (!keyword) return c.json({ list: [] });

  for (const base of VIDEO_SOURCES) {
    const rows = await fetchVideoSource(base, keyword);
    if (rows && rows.length) {
      const list = rows.map((item: any) => ({
        id: item.vod_id,
        name: item.vod_name,
        pic: item.vod_pic,
        blurb: item.vod_blurb || '',
        remarks: item.vod_remarks || '',
        typeName: item.type_name || '',
        year: item.vod_year || '',
        area: item.vod_area || '',
        playUrl: normalizePlayUrl(item.vod_play_url || ''),
      }));
      console.log(`[影视模块] 命中源 ${base}，返回 ${list.length} 条`);
      return c.json({ list, source: base });
    }
    console.warn(`[影视模块] 源不可用或无结果: ${base}`);
  }

  console.error('[影视模块] 所有采集源均不可用');
  return c.json({ list: [], error: '所有影视源暂不可用，请稍后再试' });
});

export default routes;
