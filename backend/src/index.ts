// ================================================================
//  装配层：只做「创建 app / 中间件 / 挂载模块 / 健康检查」
//  --------------------------------------------------------------
//  业务代码一律在各领域模块里，本文件不再写任何一条业务路由。
// ================================================================

import { Hono } from 'hono';
import { cors } from 'hono/cors';

import type { Env } from './types';
// 领域模块（各自闭环；跨模块只有三处单向只读依赖：accounts→gate / admin→gate / health→gate）
import gateRoutes from './modules/gate';
import accountRoutes from './modules/accounts';
import userRoutes from './modules/users';
import notificationRoutes from './modules/notifications';
import adminRoutes from './modules/admin';
import healthRoutes from './modules/health';
import mediaRoutes from './modules/media';
import postRoutes from './modules/posts';
import gamePostRoutes from './modules/game-posts';
import blogRoutes from './modules/blogs';
import templateRoutes from './modules/templates';
import templateSubmissionRoutes from './modules/template-submissions';
import aiRoutes from './modules/ai';
import siteRoutes from './modules/site';
import reportRoutes from './modules/reports';
import spotifyRoutes from './modules/spotify';
import proxyRoutes from './modules/proxy';

const app = new Hono<Env>();

app.use('*', cors({
  origin: ['https://kuhai.de5.net', 'https://www.kuhai.de5.net', 'https://api.kuhai.de5.net'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Gate-Token'],
  maxAge: 600,
}));

app.route('/', gateRoutes);
app.route('/', accountRoutes);
app.route('/', userRoutes);
app.route('/', notificationRoutes);
app.route('/', adminRoutes);
app.route('/', healthRoutes);
app.route('/', mediaRoutes);
app.route('/', postRoutes);
app.route('/', gamePostRoutes);
app.route('/', blogRoutes);
app.route('/', templateRoutes);
app.route('/', templateSubmissionRoutes);
app.route('/', aiRoutes);
app.route('/', siteRoutes);
app.route('/', reportRoutes);
app.route('/', spotifyRoutes);
app.route('/', proxyRoutes);

// 健康检查
app.get('/', (c) => c.json({ ok: true, service: 'forum-api' }));

export default app;
