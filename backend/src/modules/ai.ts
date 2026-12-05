// ================================================================
//  AI 音乐电台 DJ（ai）
//  --------------------------------------------------------------
//  职责边界：只做「情绪 → 一句安慰 + 一个搜歌关键词」。
//  真正的搜歌与播放交给现有 /api/music/search 和前端播放器，
//  所以本模块不碰音频、不存曲库、不产生额外带宽。
//
//  额度：每天 300 次（D1 表 ai_usage 计数，全局共享）。
//  D1 而不是 KV：计数是高频写，KV 免费额度每天只有 1000 次写，
//  和图片上传共用一份 KV 容易互相挤爆；D1 免费额度每天 10 万行写。
//
//  路由：
//    POST /api/ai/dj          { mood } → { reply, keyword, used, limit }
//    GET  /api/ai/dj/usage    → { used, limit, remain }
// ================================================================

import { Hono } from 'hono';
import type { Env } from '../types';

const routes = new Hono<Env>();

const DAILY_LIMIT = 300;
const MAX_MOOD_LEN = 200;
// 模型按顺序尝试：上游会下架模型（llama-3.1-8b 已被标记 deprecated），
// 所以不在代码里写死单一模型，任一条成功就用它，并把实际模型名回传方便排查。
const MODELS = [
  '@cf/qwen/qwen3.8-27b',
  '@cf/zai-org/glm-4.7-flash',
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct-fp8',
];
const MODEL_TIMEOUT_MS = 15000;

// AI 不可用（未绑定 / 超时 / 报错）时的兜底：本地关键词映射，
// 保证功能在免费额度耗尽或模型故障时依然能给出可用结果。
const FALLBACK_RULES: Array<{ test: RegExp; reply: string; keyword: string }> = [
  { test: /累|疲|加班|熬夜|困|撑不住/, reply: '辛苦了。先把肩膀放松，听点慢的，今晚不用再证明什么。', keyword: '轻音乐 舒缓' },
  { test: /烦|燥|生气|火大|气死/, reply: '这股火先放一放，来点节奏利落的，让情绪有地方去。', keyword: '摇滚 燃' },
  { test: /难过|伤心|失恋|哭|委屈/, reply: '难过就难过一会儿，不用急着好起来。这首陪你待着。', keyword: '伤感 情歌' },
  { test: /开心|高兴|爽|顺利|升职|考上/, reply: '这状态值得配一首更亮的歌，接着开心。', keyword: '欢快 流行' },
  { test: /睡不着|失眠|深夜|凌晨/, reply: '夜里脑子最吵，给它一点白噪音式的安静。', keyword: '助眠 纯音乐' },
  { test: /学习|工作|专注|写代码|看书/, reply: '进入状态就别停，来点不抢戏的背景音。', keyword: '纯音乐 专注' },
  { test: /无聊|发呆|闲/, reply: '那就随便听点新鲜的，说不定碰到一首会一直循环的。', keyword: '热门 推荐' },
];

const FALLBACK_DEFAULT = { reply: '收到。先给你一首合适的，边听边聊。', keyword: '热门 推荐' };

type AiUsageRow = { used: number };

async function createTable(db: D1Database): Promise<void> {
  await db
    .prepare('CREATE TABLE IF NOT EXISTS ai_usage (day TEXT PRIMARY KEY, used INTEGER NOT NULL DEFAULT 0)')
    .run();
}

function todayKey(): string {
  // 以北京时间切日，和用户感知一致
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

/**
 * 读当天计数。
 * 线上 D1 可能还没跑迁移，第一次查询会因缺表报错——此时补建表再查一次。
 * 正常路径只有一条 SELECT，不会每次请求都执行 DDL。
 */
async function readUsed(db: D1Database, day: string): Promise<number> {
  const sql = 'SELECT used FROM ai_usage WHERE day = ?';
  try {
    const row = await db.prepare(sql).bind(day).first<AiUsageRow>();
    return Number(row?.used || 0);
  } catch {
    await createTable(db);
    const row = await db.prepare(sql).bind(day).first<AiUsageRow>();
    return Number(row?.used || 0);
  }
}

/** 只有真正调用模型的请求才计数，超限的直接拒掉不消耗额度 */
async function reserve(db: D1Database, day: string): Promise<number> {
  const bump = async () =>
    db
      .prepare(
        'INSERT INTO ai_usage (day, used) VALUES (?, 1) ' +
          'ON CONFLICT(day) DO UPDATE SET used = used + 1'
      )
      .bind(day)
      .run();
  try {
    await bump();
  } catch {
    await createTable(db);
    await bump();
  }
  return readUsed(db, day);
}

/** 从模型输出里取出「回复」和「关键词」，格式不稳时也能兜住 */
function parseModelText(text: string): { reply: string; keyword: string } {
  const raw = String(text || '').trim();
  const kw = raw.match(/关键词[:：]\s*([^\n]+)/);
  let reply = raw;
  if (kw) {
    reply = raw.slice(0, kw.index ?? 0).trim();
  }
  const sentence = reply.split('\n').filter((l) => l.trim() && !/^(思考|分析|Thinking|Note)[:：]/i.test(l.trim())).pop() || '';
  return {
    reply: (sentence || FALLBACK_DEFAULT.reply).slice(0, 120),
    keyword: (kw ? kw[1] : '').replace(/["'“”「」]/g, '').trim().slice(0, 20) || FALLBACK_DEFAULT.keyword,
  };
}

/** 从不同模型的返回结构里取正文：llama 用 response，部分新模型走 OpenAI 风格 choices */
function pickText(out: any): string {
  if (!out) return '';
  if (typeof out === 'string') return out;
  if (typeof out.response === 'string') return out.response;
  if (typeof out.result?.response === 'string') return out.result.response;
  const c = out.choices?.[0]?.message?.content;
  if (typeof c === 'string') return c;
  return '';
}

/** 单次模型调用，超时或报错都返回 null，让上层换下一个模型 */
async function runModel(ai: any, model: string, mood: string): Promise<string | null> {
  const call = ai.run(model, {
    messages: [
      {
        role: 'system',
        content:
          '你是中文音乐电台 DJ，语气温和、不说教、不卖惨。用户说一句心情，你先共情一句（不超过 40 字），' +
          '再给一个 2-6 个字的中文搜歌关键词。只输出两行，不要任何解释、不要 Markdown：\n第一行：回复\n第二行：关键词：xxx',
      },
      { role: 'user', content: mood },
    ],
    max_tokens: 220,
    temperature: 0.7,
  });
  const out = await Promise.race([
    call,
    new Promise((_, reject) => setTimeout(() => reject(new Error('model timeout')), MODEL_TIMEOUT_MS)),
  ]);
  const text = pickText(out);
  return text || null;
}

function fallbackFor(mood: string): { reply: string; keyword: string } {
  for (const r of FALLBACK_RULES) {
    if (r.test.test(mood)) return { reply: r.reply, keyword: r.keyword };
  }
  return FALLBACK_DEFAULT;
}

// ==================== 情绪点歌 ====================
routes.post('/api/ai/dj', async (c) => {
  let body: any = {};
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }
  const mood = String(body?.mood || '').trim();
  if (!mood) return c.json({ message: '说点什么吧，比如「今天加班好累」' }, 400);
  if (mood.length > MAX_MOOD_LEN) return c.json({ message: `控制在 ${MAX_MOOD_LEN} 字以内` }, 400);

  const db = c.env.DB;
  const day = todayKey();

  try {
    const used = await readUsed(db, day);
    if (used >= DAILY_LIMIT) {
      return c.json(
        { message: `今天的 ${DAILY_LIMIT} 次 AI 对话额度用完了，明天再来`, used, limit: DAILY_LIMIT, remain: 0 },
        429
      );
    }
  } catch (e: any) {
    console.error('[AI] 额度检查失败:', e);
    return c.json({ message: '额度系统暂时不可用，稍后再试' }, 503);
  }

  let reply = '';
  let keyword = '';
  let degraded = false;
  let degradedReason = '';

  let modelUsed = '';
  const errors: string[] = [];
  try {
    const ai = (c.env as any).AI;
    if (!ai || typeof ai.run !== 'function') throw new Error('AI binding 未配置');

    let text = '';
    for (const model of MODELS) {
      try {
        const out = await runModel(ai, model, mood);
        if (out) { text = out; modelUsed = model; break; }
        errors.push(`${model}: empty`);
      } catch (e: any) {
        errors.push(`${model}: ${String(e?.message || e).slice(0, 80)}`);
      }
    }
    if (!text) throw new Error(errors.join(' | ').slice(0, 240));

    const parsed = parseModelText(text);
    reply = parsed.reply;
    keyword = parsed.keyword;
  } catch (e: any) {
    console.error('[AI] 模型调用失败，走本地兜底:', e?.message || e);
    const fb = fallbackFor(mood);
    reply = fb.reply;
    keyword = fb.keyword;
    degraded = true;
    // 只回传简短原因，便于线上排查（额度/绑定/模型名问题一眼看出）
    degradedReason = String(e?.message || e || 'unknown').slice(0, 160);
  }

  let used = 0;
  try {
    used = await reserve(db, day);
  } catch (e: any) {
    console.error('[AI] 计数失败:', e);
  }

  return c.json({
    reply,
    keyword,
    degraded,
    degraded_reason: degraded ? degradedReason : undefined,
    model: modelUsed || undefined,
    used,
    limit: DAILY_LIMIT,
    remain: Math.max(0, DAILY_LIMIT - used),
  });
});

// ==================== 剩余额度 ====================
routes.get('/api/ai/dj/usage', async (c) => {
  try {
    const db = c.env.DB;
    const used = await readUsed(db, todayKey());
    return c.json({ used, limit: DAILY_LIMIT, remain: Math.max(0, DAILY_LIMIT - used) });
  } catch (e: any) {
    return c.json({ message: '额度查询失败: ' + (e?.message || e) }, 503);
  }
});

export default routes;
