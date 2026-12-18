/* ============================================================
   workbench.js — 苦海工作台（/workbench）
   深空磨砂个人起始页：真实数据（天气/热搜/NBA/翻译/图标）全部经
   api.kuhai.de5.net 代理；本地状态统一 localStorage 前缀 kuhai_desktop_wb_。
   原生 ES module，无框架、无外部 CDN。
   ============================================================ */

const API = 'https://api.kuhai.de5.net';
const prox = (u) => API + '/api/proxy?target=' + encodeURIComponent(u);
const $ = (id) => document.getElementById(id);
const LS = {
  get(k, d) { try { const v = localStorage.getItem('kuhai_desktop_wb_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kuhai_desktop_wb_' + k, JSON.stringify(v)); } catch { /* 隐私模式忽略 */ } },
};
const p2 = (n) => String(n).padStart(2, '0');
const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------------- 数据：站点目录（T002 整理：二次元 / 其他） ---------------- */
const SITES_ANIME = [
  ['哔哩哔哩', 'https://www.bilibili.com', 'bilibili.com'],
  ['白鹭学园', 'https://srsg.moe/', 'srsg.moe'],
  ['萌哩', 'https://www.moely.link/', 'moely.link'],
  ['星尘星言', 'https://home.starsay.space/', 'home.starsay.space'],
  ['ACGN导航', 'https://acgnmap.com/', 'acgnmap.com'],
  ['二次元导航网', 'https://www.ecydhw.com/', 'ecydhw.com'],
  ['ManyACG', 'https://manyacg.top/', 'manyacg.top'],
  ['JoyACG', 'https://joyacg.com/', 'joyacg.com'],
  ['ACG DUDE', 'https://www.acgdude.cc/', 'acgdude.cc'],
];
const SITES_AI = [
  ['讯飞星火', 'https://xinghuo.xfyun.cn/', 'xinghuo.xfyun.cn'],
  ['讯飞内容运营大师', 'https://turbodesk.xfyun.cn/', 'turbodesk.xfyun.cn'],
  ['小鱼AI写作', 'https://www.xiaoyuxiezuo.com/', 'xiaoyuxiezuo.com'],
  ['搜图神器', 'https://soutushenqi.com/', 'soutushenqi.com'],
  ['客栈365', 'https://ai.kezhan365.com/', 'ai.kezhan365.com'],
  ['ChatPPT', 'https://www.chat-ppt.com/', 'chat-ppt.com'],
  ['字体家AI造字', 'https://www.ai.zitijia.com/', 'ai.zitijia.com'],
  ['怪瘦AI', 'https://www.guaishouai.com/', 'guaishouai.com'],
  ['光AI', 'https://www.lightai.com.cn/', 'lightai.com.cn'],
  ['AI先行者', 'https://www.aicbo.com/', 'aicbo.com'],
  ['eSheep', 'https://www.esheep.com/', 'esheep.com'],
  ['Suno 歌曲生成', 'https://suno.songin.ai/', 'suno.songin.ai'],
  ['AIhub', 'https://www.aihub.cn/', 'aihub.cn'],
  ['一起用AI', 'https://17yongai.com/', '17yongai.com'],
  ['0mo AI社区', 'https://0mo.com/', '0mo.com'],
  ['宣小二', 'https://www.xuanxiaoer.com/', 'xuanxiaoer.com'],
];
const SITES_STUDY = [
  ['爱课程（中国大学MOOC）', 'https://www.icourses.cn/', 'icourses.cn'],
  ['大学资源网', 'http://www.dxzy163.com/', 'dxzy163.com'],
  ['得到', 'https://www.igetget.com/', 'igetget.com'],
  ['学习强国', 'https://www.xuexi.cn/', 'xuexi.cn'],
  ['超星尔雅', 'http://erya.mooc.chaoxing.com/', 'erya.mooc.chaoxing.com'],
  ['终身教育平台', 'http://le.ouchn.cn/', 'le.ouchn.cn'],
  ['网易公开课', 'https://open.163.com/', 'open.163.com'],
  ['学堂在线', 'https://www.xuetangx.com/', 'xuetangx.com'],
  ['译学馆', 'https://www.yxgapp.com/', 'yxgapp.com'],
  ['超星学习通', 'https://apps.chaoxing.com/', 'apps.chaoxing.com'],
  ['千聊', 'https://pc.qlchat.com/', 'pc.qlchat.com'],
  ['夸克文档', 'https://doc.quark.cn/', 'doc.quark.cn'],
  ['KM查询', 'https://kmcha.com/', 'kmcha.com'],
];
const SITES_LIFE = [
  ['京东', 'https://www.jd.com/', 'jd.com'],
  ['闲鱼', 'https://www.goofish.com/', 'goofish.com'],
  ['多抓鱼', 'https://www.duozhuayu.com/', 'duozhuayu.com'],
  ['孔夫子旧书网', 'https://www.kongfz.com/', 'kongfz.com'],
  ['转转', 'http://www.zhuanzhuan.com/', 'zhuanzhuan.com'],
  ['找靓机', 'https://www.zhaoliangji.com/', 'zhaoliangji.com'],
  ['只二', 'https://www.goshare2.com/', 'goshare2.com'],
  ['妃鱼', 'https://www.feiyu.live/', 'feiyu.live'],
  ['有路网', 'https://www.youlu.net/', 'youlu.net'],
  ['胖虎奢侈品', 'https://ponhu.cn/', 'ponhu.cn'],
  ['包大师', 'https://www.ibaodashi.com/', 'ibaodashi.com'],
  ['京东拍拍二手', 'https://2.jd.com/', '2.jd.com'],
  ['阿里巴巴供应商', 'https://supplier.alibaba.com/', 'supplier.alibaba.com'],
];
const SITES_TOOL = [
  ['开源仓库', 'https://github.com/tao537/kuhai_reader_apk', 'github.com'],
  ['跟哈工具', 'https://www.genha.com/', 'genha.com'],
  ['狗狗查', 'https://www.ggcha.com/', 'ggcha.com'],
  ['光速图床', 'https://www.gsimg.com/', 'gsimg.com'],
  ['SimilarSites', 'https://www.similarsites.com/', 'similarsites.com'],
  ['万物皆可对比', 'https://versus.com/cn', 'versus.com'],
  ['书签地球', 'https://www.bookmarkearth.cn/', 'bookmarkearth.cn'],
  ['Win12 网页版', 'https://win12.gitapp.cn/', 'win12.gitapp.cn'],
  ['老照片修复', 'https://jpghd.com/', 'jpghd.com'],
  ['trace.moe', 'https://trace.moe/', 'trace.moe'],
];
const SITES_NAV = [
  ['快导航网', 'https://www.hifast.cn/', 'hifast.cn'],
  ['笔点导航', 'https://www.bidianer.com/', 'bidianer.com'],
  ['果汁导航', 'https://guozhivip.com/', 'guozhivip.com'],
  ['春秋搜索导航', 'https://www.chunqiuss.com/', 'chunqiuss.com'],
  ['豌豆PRO', 'https://www.wandou1.com/', 'wandou1.com'],
  ['网站搜索神器', 'https://www.aifun7.com/', 'aifun7.com'],
  ['只读', 'https://www.rdonly.com/', 'rdonly.com'],
  ['iMyShare', 'https://imyshare.com/', 'imyshare.com'],
  ['自媒体维基', 'https://www.zmt.wiki/', 'zmt.wiki'],
];
const SITES_MEDIA = [
  ['喜马拉雅', 'https://www.ximalaya.com/', 'ximalaya.com'],
  ['央视直播', 'https://tv.cctv.com/live/', 'tv.cctv.com'],
];
const SITES_FUN = [
  ['毒鸡汤', 'https://8zt.cc/', '8zt.cc'],
];
/* 办公 / 资讯：自旧版桌面（desktop.js）迁移，补齐工作台抽屉未覆盖的入口 */
const SITES_WORK = [
  ['腾讯文档', 'https://docs.qq.com', 'docs.qq.com'],
  ['飞书', 'https://www.feishu.cn', 'feishu.cn'],
  ['石墨文档', 'https://shimo.im', 'shimo.im'],
  ['Notion', 'https://www.notion.so', 'notion.so'],
  ['腾讯元宝', 'https://yuanbao.tencent.com', 'yuanbao.tencent.com'],
  ['智谱清言', 'https://chatglm.cn', 'chatglm.cn'],
  ['东方财富', 'https://www.eastmoney.com', 'eastmoney.com'],
  ['雪球', 'https://xueqiu.com', 'xueqiu.com'],
  ['澎湃新闻', 'https://www.thepaper.cn', 'thepaper.cn'],
  ['IT之家', 'https://www.ithome.com', 'ithome.com'],
  ['豆瓣电影榜', 'https://movie.douban.com/chart', 'movie.douban.com'],
];
/* 全部外链（去重，供抽屉「全部」标签用） */
/* 恢复的 150 条外链（184 条过滤 34 条后），2026-12-17 收尾。来源 logs/restored-184.csv。 */

const WB_RESTORED_SOFT = [
  ['软件下载 · th-sjy.com', 'http://www.th-sjy.com', 'th-sjy.com'],
  ['软件下载 · fffxx.com', 'https://fffxx.com', 'fffxx.com'],
  ['软件下载 · foxirj.com', 'https://foxirj.com', 'foxirj.com'],
  ['软件下载 · getknowledge.cn', 'https://getknowledge.cn/teach/data/software/886.html', 'getknowledge.cn'],
  ['软件下载 · ruancang.net', 'https://ruancang.net', 'ruancang.net'],
  ['软件下载 · 0daydown.com', 'https://www.0daydown.com', '0daydown.com'],
  ['软件下载 · 423down.com', 'https://www.423down.com', '423down.com'],
  ['软件下载 · 666888.best', 'https://www.666888.best', '666888.best'],
  ['软件下载 · fuzhugou.com', 'https://www.fuzhugou.com', 'fuzhugou.com'],
  ['软件下载 · ghxi.com', 'https://www.ghxi.com', 'ghxi.com'],
  ['软件下载 · ligonggong.com', 'https://www.ligonggong.com', 'ligonggong.com'],
  ['软件下载 · mefcl.com', 'https://www.mefcl.com', 'mefcl.com'],
  ['软件下载 · yrxitong.com', 'https://www.yrxitong.com', 'yrxitong.com'],
  ['软件下载 · yutu.cn', 'https://www.yutu.cn/popsoft.html', 'yutu.cn'],
  ['软件下载 · ziyuanxiong.cn', 'https://ziyuanxiong.cn', 'ziyuanxiong.cn'],
];
const WB_RESTORED_READ = [
  ['在线小说 · caomeiyx.cn', 'http://www.caomeiyx.cn', 'caomeiyx.cn'],
  ['在线漫画 · 1lib.tk', 'https://1lib.tk', '1lib.tk'],
  ['在线漫画 · alhs.xyz', 'https://alhs.xyz', 'alhs.xyz'],
  ['在线漫画 · book.jyacg.com', 'https://book.jyacg.com', 'book.jyacg.com'],
  ['在线小说 · gdqs.org', 'https://gdqs.org', 'gdqs.org'],
  ['在线漫画 · libgen.ink', 'https://libgen.ink', 'libgen.ink'],
  ['在线小说 · mikagogo.com', 'https://mikagogo.com', 'mikagogo.com'],
  ['在线小说 · sakuradisplay.com', 'https://sakuradisplay.com', 'sakuradisplay.com'],
  ['在线小说 · sharemoe.net', 'https://sharemoe.net', 'sharemoe.net'],
  ['在线小说 · taoo.xyz', 'https://taoo.xyz', 'taoo.xyz'],
  ['在线漫画 · w.linovelib.com', 'https://w.linovelib.com', 'w.linovelib.com'],
  ['在线小说 · gracg.com', 'https://www.gracg.com', 'gracg.com'],
  ['在线漫画 · mobinovels.com', 'https://www.mobinovels.com', 'mobinovels.com'],
  ['在线小说 · pajiai.com', 'https://www.pajiai.com', 'pajiai.com'],
  ['在线小说 · pixiv.net', 'https://www.pixiv.net', 'pixiv.net'],
  ['在线小说 · pixivision.net', 'https://www.pixivision.net/zh', 'pixivision.net'],
  ['在线漫画 · qidian.com', 'https://www.qidian.com/2cy', 'qidian.com'],
  ['在线漫画 · shencou.com', 'https://www.shencou.com', 'shencou.com'],
  ['在线漫画 · yamibo.com', 'https://www.yamibo.com', 'yamibo.com'],
  ['在线漫画 · yodu.org', 'https://www.yodu.org', 'yodu.org'],
];
const WB_RESTORED_ANIME = [
  ['ACG社区 · chunchao.ai', 'https://chunchao.ai/?ref=5fae35a5-0f95-479c-9927-0b54385f3abe', 'chunchao.ai'],
  ['ACG游戏 · dibidibi.cn', 'https://dibidibi.cn', 'dibidibi.cn'],
  ['AD', 'https://equity.tmall.com/tm?agentId=a2c637d264bc4dd6&bc_fl_src=tmall_market_llb_1_2700769&llbPlatform=_pube&llbOsd=1&di=__IDFA__&dim=__IMEI__&oaid=__OAID__&caid=__CAID__&sy=llb', 'equity.tmall.com'],
  ['在线动漫 · koharu.to', 'https://koharu.to', 'koharu.to'],
  ['DZMM – 与 AI 角色畅聊，创造无限可能 · l1', 'https://l1.kjncr.com/l2dh972', 'l1.kjncr.com'],
  ['ACG社区 · lspfls.xyz', 'https://lspfls.xyz', 'lspfls.xyz'],
  ['在线动漫 · man-wa.com', 'https://man-wa.com', 'man-wa.com'],
  ['在线动漫 · manhuapica.com', 'https://manhuapica.com', 'manhuapica.com'],
  ['在线动漫 · noy1.top', 'https://noy1.top', 'noy1.top'],
  ['ACG游戏 · space.bilibili.com', 'https://space.bilibili.com/23186444/favlist?fid=449370744', 'space.bilibili.com'],
  ['千速猫 · t.jopeki.com', 'https://t.jopeki.com/?pid=52', 't.jopeki.com'],
  ['在线动漫 · web.nicecat.cc', 'https://web.nicecat.cc', 'web.nicecat.cc'],
  ['在线动漫 · wnacg.date', 'https://wnacg.date', 'wnacg.date'],
  ['在线动漫 · acgndog.com', 'https://www.acgndog.com', 'acgndog.com'],
  ['ACG社区 · bbdacg1.com', 'https://www.bbdacg1.com/?ref=chooiin', 'bbdacg1.com'],
  ['ACG游戏 · missevan.com', 'https://www.missevan.com', 'missevan.com'],
  ['ACG社区 · nyantaku.com', 'https://www.nyantaku.com', 'nyantaku.com'],
  ['ACG游戏 · rainkmc.com', 'https://www.rainkmc.com', 'rainkmc.com'],
  ['姬游社 · sego99.com', 'https://www.sego99.com/?cy', 'sego99.com'],
  ['ACG社区 · xdgame.io', 'https://xdgame.io', 'xdgame.io'],
];
const WB_RESTORED_RES = [
  ['永硕网盘式个人页', 'http://thislinda.ys168.com', 'thislinda.ys168.com'],
  ['发现资源 · alyunpan.com', 'https://alyunpan.com', 'alyunpan.com'],
  ['发现资源 · bbs.leyuxyz.com', 'https://bbs.leyuxyz.com', 'bbs.leyuxyz.com'],
  ['发现资源 · iao.su', 'https://iao.su', 'iao.su'],
  ['发现资源 · pan666.cn', 'https://pan666.cn', 'pan666.cn'],
  ['盘搜-网盘搜索', 'https://pansoo.com', 'pansoo.com'],
  ['发现资源 · tuostudy.com', 'https://tuostudy.com', 'tuostudy.com'],
  ['百思派电影网站', 'https://www.bestpipe.cn/?utm_source=WZ-ziyuanfenxiang&utm_medium=WZziyuanfenxiang-tuijian&utm_id=WZ-ziyuanfenxiang', 'bestpipe.cn'],
  ['发现资源 · chenbo.info', 'https://www.chenbo.info', 'chenbo.info'],
  ['火车太堵', 'https://www.hctd1.com/?utm_source=WZ-ziyuanfenxiang&utm_medium=WZziyuanfenxiang-huo che&utm_id=WZ-ziyuanfenxiang', 'hctd1.com'],
  ['发现资源 · panjdzy.com', 'https://www.panjdzy.com', 'panjdzy.com'],
  ['发现资源 · yunpanziyuan.xyz', 'https://www.yunpanziyuan.xyz', 'yunpanziyuan.xyz'],
  ['莆田潮牌鞋服-工厂', 'https://xie.yixuev.com?ziyuan', 'xie.yixuev.com'],
  ['发现资源 · yunpan1.24kdh.cn', 'https://yunpan1.24kdh.cn', 'yunpan1.24kdh.cn'],
];
const WB_RESTORED_PIC = [
  ['在线美图 · acgwz.com', 'https://acgwz.com', 'acgwz.com'],
  ['在线美图 · bgm.tv', 'https://bgm.tv', 'bgm.tv'],
  ['在线美图 · dimtown.com', 'https://dimtown.com', 'dimtown.com'],
  ['Vercel 托管页面', 'https://forlandingpage.vercel.app', 'forlandingpage.vercel.app'],
  ['在线美图 · fufugal.com', 'https://fufugal.com', 'fufugal.com'],
  ['在线美图 · mcyacg.com', 'https://mcyacg.com', 'mcyacg.com'],
  ['在线美图 · hacg.mov', 'https://www.hacg.mov', 'hacg.mov'],
  ['在线美图 · mikuclub.win', 'https://www.mikuclub.win', 'mikuclub.win'],
  ['在线美图 · mtuacg.org', 'https://www.mtuacg.org', 'mtuacg.org'],
  ['在线美图 · nyato.com', 'https://www.nyato.com', 'nyato.com'],
];
const WB_RESTORED_LIFE = [
  ['韩剧网', 'https://hanju.com', 'hanju.com'],
  ['娱乐生活 · soupian.one', 'https://soupian.one', 'soupian.one'],
  ['娱乐生活 · 518dir.com', 'https://www.518dir.com', '518dir.com'],
  ['娱乐生活 · 51kanju.cn', 'https://www.51kanju.cn', '51kanju.cn'],
  ['娱乐生活 · acgdy.cn', 'https://www.acgdy.cn', 'acgdy.cn'],
  ['娱乐生活 · free8.cn', 'https://www.free8.cn', 'free8.cn'],
  ['娱乐生活 · keke1.app', 'https://www.keke1.app', 'keke1.app'],
  ['娱乐生活 · zengxia.com', 'https://www.zengxia.com', 'zengxia.com'],
  ['娱乐生活 · yingheapp.com', 'https://yingheapp.com', 'yingheapp.com'],
  ['娱乐生活 · zhuiyingmao2.com', 'https://zhuiyingmao2.com', 'zhuiyingmao2.com'],
];
const WB_RESTORED_TOOL = [
  ['工具大全 · soutushenqi.com', 'http://soutushenqi.com/home', 'soutushenqi.com'],
  ['免费一键生成PPT', 'https://www.islide.cc/ai-beta?mtm_campaign=KDH', 'islide.cc'],
  ['工具大全 · lightai.com.cn', 'https://www.lightai.com.cn/square', 'lightai.com.cn'],
  ['免费自动生成PPT', 'https://www.qzoffice.com?from=ziyuan', 'qzoffice.com'],
  ['工具大全 · xiaoyuxiezuo.com', 'https://www.xiaoyuxiezuo.com/AI_A23948E', 'xiaoyuxiezuo.com'],
];
const WB_RESTORED_MORE = [
  ['QQ 客服 / 联系链接', 'http://wpa.qq.com/msgrd?V=3&uin=78812275Site=QQ&Menu=yes', 'wpa.qq.com'],
  ['公安备案信息页', 'http://www.beian.gov.cn/portal/registerSystemInfo?recordcode=51012402001027', 'beian.gov.cn'],
  ['陕西猕猴桃基地', 'http://www.bhcsg.com', 'bhcsg.com'],
  ['2026年度最新招标 入围招标', 'http://www.gxsczb.com', 'gxsczb.com'],
  ['svip影院', 'http://www.svip145.com', 'svip145.com'],
  ['51吃瓜', 'https://818chigua2.com', '818chigua2.com'],
  ['值得一看 · 8zt.cc', 'https://8zt.cc/index.html', '8zt.cc'],
  ['ACG目录', 'https://acgmulu.com?utm_source=www.2dhz.com', 'acgmulu.com'],
  ['ACG里世界', 'https://acgn.zone', 'acgn.zone'],
  ['Blog · anime1.me', 'https://anime1.me', 'anime1.me'],
  ['工信部备案信息页', 'https://beian.miit.gov.cn', 'beian.miit.gov.cn'],
  ['Blog · bky88.cc', 'https://bky88.cc/cbgnw', 'bky88.cc'],
  ['小火の土豆栽培园', 'https://blog.moeli-desu.com', 'blog.moeli-desu.com'],
  ['Gal领域', 'https://galgame.zone?utm_source=www.2dhz.com', 'galgame.zone'],
  ['GAL图书馆', 'https://gallibrary.pw', 'gallibrary.pw'],
  ['绮梦ACG', 'https://game.acgs.one', 'game.acgs.one'],
  ['英语辅导', 'https://m.beijing.gedu.org', 'm.beijing.gedu.org'],
  ['摩豆智能', 'https://maudelclaw.ai', 'maudelclaw.ai'],
  ['梦璃', 'https://moeli-desu.com', 'moeli-desu.com'],
  ['南宁房产网', 'https://nn.yjzf.com', 'nn.yjzf.com'],
  ['常用推荐 · pan.baidu.com', 'https://pan.baidu.com', 'pan.baidu.com'],
  ['Tensou', 'https://tensou.app', 'tensou.app'],
  ['Tron能量租赁', 'https://tronzl.com', 'tronzl.com'],
  ['Blog · aafun.cc', 'https://www.aafun.cc', 'aafun.cc'],
  ['二刺螈导航', 'https://www.acg123.co', 'acg123.co'],
  ['ACG导航', 'https://www.acgdh.cc', 'acgdh.cc'],
  ['Blog · agedm.org', 'https://www.agedm.org', 'agedm.org'],
  ['高防cdn', 'https://www.aiwcloud.com', 'aiwcloud.com'],
  ['常用推荐 · aliyundrive.com', 'https://www.aliyundrive.com', 'aliyundrive.com'],
  ['闪电图床', 'https://www.boltp.com', 'boltp.com'],
  ['Crx搜搜', 'https://www.crxsoso.com', 'crxsoso.com'],
  ['全球经济资讯', 'https://www.fxbrokertrust.com/zh-cn/insights/news', 'fxbrokertrust.com'],
  ['网站优化', 'https://www.hwtb.org', 'hwtb.org'],
  ['Blog · iwara.tv', 'https://www.iwara.tv', 'iwara.tv'],
  ['Blog · jzsdm1.com', 'https://www.jzsdm1.com', 'jzsdm1.com'],
  ['常用推荐 · kedou.life', 'https://www.kedou.life', 'kedou.life'],
  ['常用推荐 · kol123.com', 'https://www.kol123.com', 'kol123.com'],
  ['鲲 Galgame 论坛', 'https://www.kungal.com', 'kungal.com'],
  ['螺杆泵', 'https://www.lfpumps.com', 'lfpumps.com'],
  ['整装管理软件', 'https://www.liansi.com/wms', 'liansi.com'],
  ['Blog · lmm88.com', 'https://www.lmm88.com', 'lmm88.com'],
  ['Blog · mgnacg.com', 'https://www.mgnacg.com', 'mgnacg.com'],
  ['AI一键论文', 'https://www.qianbixiezuo.com?i=opyZ', 'qianbixiezuo.com'],
  ['Shaolin', 'https://www.shaolinmart.com', 'shaolinmart.com'],
  ['Blog · tucao.fun', 'https://www.tucao.fun', 'tucao.fun'],
  ['值得一看 · ufov8.com', 'https://www.ufov8.com', 'ufov8.com'],
  ['Performance Learning', 'https://www.umu.com/ask', 'umu.com'],
  ['外贸网站推广', 'https://www.xamqy.cn', 'xamqy.cn'],
  ['樱花导航', 'https://www.yvura.com', 'yvura.com'],
  ['温湿度控制仪表', 'https://www.yycj.com.cn', 'yycj.com.cn'],
  ['采购与招标网 入围招标 食堂招标', 'https://www.zgzbcgw.net', 'zgzbcgw.net'],
  ['全国招标采购与投标网', 'https://www.zgzczb.com', 'zgzczb.com'],
  ['设备招标 服务招标 工程招标', 'https://www.zyzbcg.cn', 'zyzbcg.cn'],
  ['腾讯域名页面', 'https://wx.qq.com', 'wx.qq.com'],
  ['腾讯域名页面', 'https://y.qq.com', 'y.qq.com'],
  ['智瑞创想', 'https://zhiruicx.com', 'zhiruicx.com'],
];
const SITES_ALL = (() => {
  const seen = new Set(); const out = [];
  for (const g of [SITES_ANIME, SITES_AI, SITES_STUDY, SITES_LIFE, SITES_TOOL, SITES_NAV, SITES_MEDIA, SITES_FUN, SITES_WORK]) {
    for (const it of g) { if (!seen.has(it[1])) { seen.add(it[1]); out.push(it); } }
  }
  return out;
})();
const SITES_HOT = [
  ['知乎', 'https://www.zhihu.com', 'zhihu.com'],
  ['微博', 'https://weibo.com', 'weibo.com'],
  ['豆瓣', 'https://www.douban.com', 'douban.com'],
  ['GitHub', 'https://github.com', 'github.com'],
  ['MDN', 'https://developer.mozilla.org/zh-CN/', 'developer.mozilla.org'],
  ['V2EX', 'https://www.v2ex.com', 'v2ex.com'],
  ['少数派', 'https://sspai.com', 'sspai.com'],
  ['36氪', 'https://36kr.com', '36kr.com'],
  ['小红书', 'https://www.xiaohongshu.com', 'xiaohongshu.com'],
  ['网易云音乐', 'https://music.163.com', 'music.163.com'],
];
const INNER_LINKS = [
  ['简约版（桌面）', '/'], ['经典首页', '/portal'], ['站点导航', '/nav'], ['智能助手导航', '/ai-nav'],
  ['工具箱', '/tools'], ['2FA 验证码', '/tools/totp'], ['苦海论坛', '/forum'], ['苦海音乐', '/music'],
  ['公版书库', '/novel'], ['街机游戏', '/games'], ['模板广场', '/templates'], ['Linux 速查', '/cheatsheets/linux'],
];
const CATS = {
  ai: { title: 'AI 工具', items: [
    ['讯飞星火', 'https://xinghuo.xfyun.cn/', 'xinghuo.xfyun.cn'],
    ['ChatPPT', 'https://www.chat-ppt.com/', 'chat-ppt.com'],
    ['eSheep 绘画', 'https://www.esheep.com/', 'esheep.com'],
    ['小鱼AI写作', 'https://www.xiaoyuxiezuo.com/', 'xiaoyuxiezuo.com'],
    ['豆包', 'https://www.doubao.com/chat/', 'doubao.com'],
    ['DeepSeek', 'https://chat.deepseek.com/', 'chat.deepseek.com'],
    ['Kimi', 'https://kimi.moonshot.cn/', 'kimi.moonshot.cn'],
    ['通义千问', 'https://chat.qwen.ai/', 'chat.qwen.ai'],
    ['文心一言', 'https://yiyan.baidu.com/', 'yiyan.baidu.com'],
    ['AIhub', 'https://www.aihub.cn/', 'aihub.cn'],
    ['怪瘦AI', 'https://www.guaishouai.com/', 'guaishouai.com'],
    ['Suno 歌曲生成', 'https://suno.songin.ai/', 'suno.songin.ai'],
  ] },
  code: { title: '编程开发', items: [
    ['GitHub', 'https://github.com', 'github.com'],
    ['MDN', 'https://developer.mozilla.org/zh-CN/', 'developer.mozilla.org'],
    ['Stack Overflow', 'https://stackoverflow.com', 'stackoverflow.com'],
    ['V2EX', 'https://www.v2ex.com', 'v2ex.com'],
    ['Cloudflare', 'https://dash.cloudflare.com', 'dash.cloudflare.com'],
    ['regex101', 'https://regex101.com', 'regex101.com'],
    ['Can I use', 'https://caniuse.com', 'caniuse.com'],
    ['菜鸟教程', 'https://www.runoob.com', 'runoob.com'],
  ] },
  design: { title: '设计素材', items: [
    ['eSheep 绘画', 'https://www.esheep.com/', 'esheep.com'],
    ['字体家AI造字', 'https://www.ai.zitijia.com/', 'ai.zitijia.com'],
    ['搜图神器', 'https://soutushenqi.com/', 'soutushenqi.com'],
    ['TinyPNG', 'https://tinypng.com', 'tinypng.com'],
    ['Canva', 'https://www.canva.cn', 'canva.cn'],
    ['Figma', 'https://www.figma.com', 'figma.com'],
    ['站酷', 'https://www.zcool.com.cn', 'zcool.com.cn'],
    ['花瓣', 'https://huaban.com', 'huaban.com'],
  ] },
  fun: { title: '摸鱼放松', items: [
    ['毒鸡汤', 'https://8zt.cc/', '8zt.cc'],
    ['知乎', 'https://www.zhihu.com', 'zhihu.com'],
    ['微博', 'https://weibo.com', 'weibo.com'],
    ['哔哩哔哩', 'https://www.bilibili.com', 'bilibili.com'],
    ['豆瓣', 'https://www.douban.com', 'douban.com'],
    ['百度贴吧', 'https://tieba.baidu.com', 'tieba.baidu.com'],
  ] },
  media: { title: '影音娱乐', items: [
    ['苦海音乐', '/music'],
    ['哔哩哔哩', 'https://www.bilibili.com', 'bilibili.com'],
    ['QQ 音乐', 'https://y.qq.com', 'y.qq.com'],
    ['网易云音乐', 'https://music.163.com', 'music.163.com'],
    ['喜马拉雅', 'https://www.ximalaya.com/', 'ximalaya.com'],
    ['央视直播', 'https://tv.cctv.com/live/', 'tv.cctv.com'],
    ['Spotify', 'https://open.spotify.com', 'open.spotify.com'],
    ['豆瓣电影', 'https://movie.douban.com', 'movie.douban.com'],
  ] },
};

const AI_TILES = [
  { n: '历史今天', u: 'https://www.lssdjt.com/', d: 'lssdjt.com', e: '📜', c1: '#f2a65a', c2: '#c56a24' },
  { n: 'AI文档对话', u: 'https://www.doubao.com/chat/', d: 'doubao.com', e: '💬', c1: '#6d8cff', c2: '#3d56c8' },
  { n: 'AI图片生成', u: 'https://www.esheep.com/', d: 'esheep.com', e: '🎨', c1: '#b76bf0', c2: '#7a3bc0' },
  { n: 'AI PPT', u: 'https://www.chat-ppt.com/', d: 'chat-ppt.com', e: '📊', c1: '#ff8f6b', c2: '#d2572e' },
  { n: 'AI写作', u: 'https://www.xiaoyuxiezuo.com/', d: 'xiaoyuxiezuo.com', e: '✍️', c1: '#5fd0a8', c2: '#2a9b74' },
  { n: 'Chat AI', u: 'https://chat.deepseek.com/', d: 'chat.deepseek.com', e: '🤖', c1: '#7d8cff', c2: '#4b56d6' },
  { n: '数据图表', u: 'https://www.lddgo.net/', d: 'lddgo.net', e: '📈', c1: '#f0b24a', c2: '#c58a1d' },
  { n: 'AI思维导图', u: 'https://gitmind.cn/', d: 'gitmind.cn', e: '🧠', c1: '#8e6bf0', c2: '#5b3bc0' },
];
const REPO_TILE = { n: '开源仓库', u: 'https://github.com/tao537/kuhai_reader_apk', d: 'github.com', e: '🐙', c1: '#4a5160', c2: '#1f232c' };
const DOCK = [
  { n: '音乐', u: '/music', e: '🎵', c1: '#3f6fd8', c2: '#1d3f9a' },
  { n: '书库', u: '/novel', e: '📚', c1: '#c58a55', c2: '#7a4a22' },
  { n: '工具', u: '/tools', e: '🧰', c1: '#8fa3bd', c2: '#4a5d7a' },
  { n: '街机', u: '/games', e: '🕹️', c1: '#8f5be0', c2: '#4d2a9e' },
  { n: '模板', u: '/templates', e: '📋', c1: '#e59a52', c2: '#b5611f' },
  { n: '论坛', u: '/forum', e: '💬', c1: '#4f7fd0', c2: '#2a4a96' },
  { n: 'AI 导航', u: '/ai-nav', e: '✨', c1: '#8f7ae6', c2: '#5d4bb0' },
  { n: '站点导航', u: '/nav', e: '🧭', c1: '#4d9c93', c2: '#225b55' },
];

/* ---------------- 通用 ---------------- */
function toast(msg) {
  const t = $('wbToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('wb-show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('wb-show'), 1800);
}
async function getJson(url, ms = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
function iconEl(item, cls, fallbackText) {
  const ic = document.createElement('span');
  ic.className = cls;
  ic.style.setProperty('--t1', item.c1 || '#6a7dff');
  ic.style.setProperty('--t2', item.c2 || '#4652c8');
  const fb = fallbackText || item.e || (item.n || '•').slice(0, 1);
  ic.textContent = fb;
  if (item.d) {
    const img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    /* 首字常驻，favicon 加载成功才盖上去；失败或挂起都保留文字 */
    img.className = 'wb-favicon';
    img.addEventListener('load', () => img.classList.add('wb-favicon-on'), { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = prox('https://favicon.im/' + item.d);
    ic.appendChild(img);
  }
  return ic;
}

/* ---------------- 星空 ---------------- */
function buildStars() {
  const box = $('wbStars');
  if (!box) return;
  let seed = 20261217;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 120; i++) {
    const st = document.createElement('i');
    const size = rnd() < 0.84 ? 1 : (rnd() < 0.75 ? 2 : 3);
    st.style.cssText = `left:${(rnd() * 100).toFixed(2)}%;top:${(rnd() * 80).toFixed(2)}%;width:${size}px;height:${size}px;--dur:${(2.6 + rnd() * 3.4).toFixed(2)}s;--delay:${(rnd() * 3).toFixed(2)}s`;
    frag.appendChild(st);
  }
  box.appendChild(frag);
}

/* ---------------- 时钟 / 日历 ---------------- */
function dayOfYear(d) { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
function weekOfYear(d) { return Math.ceil((dayOfYear(d) + new Date(d.getFullYear(), 0, 1).getDay()) / 7); }
function lunarText(d) {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
    const m = parts.find((x) => x.type === 'month');
    const n = Number(parts.find((x) => x.type === 'day')?.value || 0);
    const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const day = !n ? '' : n <= 10 ? '初' + (n === 10 ? '十' : CN[n]) : n < 20 ? '十' + CN[n - 10] : n === 20 ? '二十' : n < 30 ? '廿' + CN[n - 20] : '三十';
    return `农历 ${m ? m.value : ''}${day}`;
  } catch { return '农历'; }
}
let lastDayKey = '';
function renderClock() {
  const now = new Date();
  $('wbClock').textContent = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
  const wd = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(now);
  $('wbDate').textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${wd} · ${lunarText(now)}`;
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  if (key !== lastDayKey) { lastDayKey = key; renderCalendar(now); renderHoliday(); renderHabit(); renderTodo(); }
}
function renderCalendar(now) {
  $('wbCalMonth').textContent = `${now.getFullYear()}年${now.getMonth() + 1}月`;
  $('wbCalDay').textContent = now.getDate();
  $('wbCalWeek').textContent = `第 ${dayOfYear(now)} 天 · 第 ${weekOfYear(now)} 周`;
  $('wbCalLunar').textContent = lunarText(now);
  const grid = $('wbCalGrid');
  grid.textContent = '';
  const y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1);
  const offset = (first.getDay() + 6) % 7; // 周一为一周开始
  const start = new Date(y, m, 1 - offset);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = d.getDate();
    if (d.getMonth() !== m) b.classList.add('wb-out');
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === m && d.getDate() === now.getDate()) b.classList.add('wb-today');
    b.setAttribute('aria-label', `${d.getMonth() + 1}月${d.getDate()}日`);
    frag.appendChild(b);
  }
  grid.appendChild(frag);
}

/* ---------------- 天气（uapis.cn via /api/proxy） ---------------- */
const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '绍兴', '武汉', '西安', '南京', '重庆', '苏州', '天津'];
const W_EMOJI = [['晴', '☀️'], ['云', '☁️'], ['阴', '🌥️'], ['雨', '🌧️'], ['雪', '❄️'], ['雾', '🌫️'], ['雷', '⛈️'], ['风', '💨']];
function weatherEmoji(w) { for (const [k, e] of W_EMOJI) if (String(w || '').includes(k)) return e; return '🌤️'; }
async function loadWeather() {
  const sel = $('wbCity');
  const city = LS.get('city', '北京');
  if (sel.options.length) sel.value = city;
  try {
    const d = await getJson(prox('https://uapis.cn/api/v1/misc/weather?city=' + encodeURIComponent(city) + '&extended=true&forecast=true'));
    if (typeof d.temperature !== 'number') throw new Error('bad weather');
    $('wbTemp').innerHTML = Math.round(d.temperature) + '<small>°</small>';
    $('wbWeatherIcon').textContent = weatherEmoji(d.weather);
    $('wbWeatherText').textContent = `${d.city || city} · ${d.weather || '—'}`;
    $('wbWeatherRange').textContent = `低 ${typeof d.temp_min === 'number' ? Math.round(d.temp_min) : '--'}° · 高 ${typeof d.temp_max === 'number' ? Math.round(d.temp_max) : '--'}°`;
    $('wbWeatherAqi').textContent = (typeof d.aqi === 'number') ? `AQI ${d.aqi} · ${d.aqi_category || ''}` : 'AQI 暂无数据';
  } catch {
    $('wbTemp').innerHTML = '--<small>°</small>';
    $('wbWeatherIcon').textContent = '🌫️';
    $('wbWeatherText').textContent = '天气暂时无法获取';
    $('wbWeatherRange').textContent = '接口暂不可用，稍后自动重试';
    $('wbWeatherAqi').textContent = 'AQI --';
    if (wRetry++ < 1) setTimeout(loadWeather, 6000);
  }
}
let wRetry = 0;

/* ---------------- 全网热搜（uapis 热榜 via /api/proxy） ---------------- */
const HOT_LABEL = { baidu: '百度热搜', weibo: '微博热搜', zhihu: '知乎热榜', '36kr': '36氪热榜' };
let hotType = LS.get('hot_tab', 'baidu');
function fmtHot(it) {
  let s = it.hot_value ? String(it.hot_value) : '';
  if (!s && it.extra && Array.isArray(it.extra.info)) {
    const m = it.extra.info.join(' ').match(/热度[:：]?\s*([\d.,]+\s*万?)/);
    if (m) s = m[1].replace(/\s+/g, '');
  }
  if (/^\d+(\.\d+)?$/.test(s) && Number(s) >= 10000) s = (Number(s) / 10000).toFixed(1) + '万';
  return s;
}
function renderHot(d, cached) {
  const list = $('wbHotList');
  list.textContent = '';
  const items = (d && Array.isArray(d.list)) ? d.list.slice(0, 9) : [];
  if (!items.length) throw new Error('empty hot list');
  items.forEach((it, i) => {
    const li = document.createElement('li');
    const num = document.createElement('span');
    num.className = 'wb-hot-num';
    num.textContent = i + 1;
    const a = document.createElement('a');
    a.className = 'wb-hot-title';
    a.href = it.url || '#';
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = it.title || '';
    a.title = it.title || '';
    const v = document.createElement('span');
    v.className = 'wb-hot-v';
    v.textContent = fmtHot(it);
    li.append(num, a, v);
    list.appendChild(li);
  });
  let t = '';
  if (d && d.update_time) {
    const dt = new Date(d.update_time);
    if (!isNaN(dt.getTime())) t = `${p2(dt.getHours())}:${p2(dt.getMinutes())}`;
  }
  $('wbHotFoot').textContent = `${cached ? '缓存 · ' : ''}${HOT_LABEL[hotType] || '全网热搜'}${t ? ' · 更新于 ' + t : ''}`;
}
async function loadHot() {
  hotRetry = hotRetry || 0;
  document.querySelectorAll('#wbHotTabs .wb-tab').forEach((b) => {
    const on = b.dataset.hot === hotType;
    b.classList.toggle('wb-on', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('wbHotList').innerHTML = '<li class="wb-wait">正在获取真实热榜…</li>';
  try {
    const d = await getJson(prox('https://uapis.cn/api/v1/misc/hotboard?type=' + encodeURIComponent(hotType)), 15000);
    hotRetry = 0;
    LS.set('hot_cache_' + hotType, { ts: Date.now(), d });
    renderHot(d, false);
  } catch {
    const c = LS.get('hot_cache_' + hotType, null);
    try {
      if (c && c.d) renderHot(c.d, true); else throw new Error('no cache');
    } catch {
      $('wbHotList').innerHTML = '<li class="wb-wait">暂时无法获取实时热搜，稍后会自动重试</li>';
      $('wbHotFoot').textContent = HOT_LABEL[hotType] || '全网热搜';
      if (hotRetry++ < 1) setTimeout(loadHot, 7000);
    }
  }
}
let hotRetry = 0;

/* ---------------- NBA 比分（ESPN scoreboard via /api/proxy） ---------------- */
let nbaGames = [];
let nbaIdx = 0;
async function loadNba() {
  try {
    const d = await getJson(prox('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard'), 15000);
    nbaRetry = 0;
    nbaGames = d.events || [];
    LS.set('nba_cache', { ts: Date.now(), games: nbaGames });
    renderNba(false);
  } catch {
    const c = LS.get('nba_cache', null);
    if (c && c.games && c.games.length) { nbaGames = c.games; renderNba(true); }
    else {
      $('wbNbaBody').innerHTML = '<div class="wb-wait">体育数据暂时无法获取</div>';
      $('wbNbaFoot').textContent = 'NBA · 接口暂不可用';
      if (nbaRetry++ < 1) setTimeout(loadNba, 7000);
    }
  }
}
let nbaRetry = 0;
function renderNba(cached) {
  const body = $('wbNbaBody');
  const foot = $('wbNbaFoot');
  body.textContent = '';
  $('wbNbaNext').hidden = nbaGames.length <= 1;
  if (!nbaGames.length) { body.innerHTML = '<div class="wb-wait">今日暂无比赛</div>'; foot.textContent = 'NBA'; return; }
  nbaIdx = ((nbaIdx % nbaGames.length) + nbaGames.length) % nbaGames.length;
  const g = nbaGames[nbaIdx];
  const comp = (g.competitions && g.competitions[0]) || {};
  const cs = comp.competitors || [];
  const home = cs.find((c) => c.homeAway === 'home') || cs[0] || {};
  const away = cs.find((c) => c.homeAway === 'away') || cs[1] || {};
  const st = (g.status && g.status.type) || {};
  const dt = g.date ? new Date(g.date) : null;
  const meta = dt && !isNaN(dt.getTime()) ? `${p2(dt.getMonth() + 1)}-${p2(dt.getDate())} ${p2(dt.getHours())}:${p2(dt.getMinutes())}` : '';
  const m = document.createElement('div');
  m.className = 'wb-nba-meta';
  m.textContent = meta;
  const row = document.createElement('div');
  row.className = 'wb-nba-row';
  const team = (c) => {
    const t = document.createElement('div');
    t.className = 'wb-nba-team';
    const lg = document.createElement('span');
    lg.className = 'wb-nba-logo';
    const tm = c.team || {};
    const abbr = (tm.abbreviation || '?').slice(0, 3);
    lg.textContent = abbr;
    const src = tm.logo || (tm.abbreviation ? `https://a.espncdn.com/i/teamlogos/nba/500/${String(tm.abbreviation).toLowerCase()}.png` : '');
    if (src) {
      const img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      img.className = 'wb-favicon';
      img.addEventListener('load', () => img.classList.add('wb-favicon-on'), { once: true });
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = src;
      lg.appendChild(img);
    }
    const nm = document.createElement('span');
    nm.className = 'wb-nba-name';
    nm.textContent = tm.displayName || tm.shortDisplayName || abbr;
    t.append(lg, nm);
    return t;
  };
  const mid = document.createElement('div');
  mid.className = 'wb-nba-score';
  const finished = st.state === 'in' || st.state === 'post';
  if (finished && away.score != null && home.score != null) {
    mid.textContent = `${away.score} - ${home.score}`;
  } else {
    mid.innerHTML = '<span class="wb-nba-vs">VS</span>';
  }
  row.append(team(away), mid, team(home));
  const stt = document.createElement('div');
  stt.className = 'wb-nba-status';
  stt.textContent = st.shortDetail || st.description || '';
  body.append(m, row, stt);
  foot.textContent = `NBA${cached ? '（缓存）' : ''}${nbaGames.length > 1 ? ` · ${nbaIdx + 1}/${nbaGames.length} 场 · 点 › 切换` : ''}`;
}

/* ---------------- 待办事项（localStorage） ---------------- */
let todos = LS.get('todo_v1', []);
function saveTodos() { LS.set('todo_v1', todos); }
function renderTodo() {
  const list = $('wbTodoList');
  list.textContent = '';
  const total = todos.length;
  const done = todos.filter((t) => t.done).length;
  $('wbTodoBadge').textContent = `${done}/${total}`;
  $('wbTodoFill').style.width = total ? Math.round((done / total) * 100) + '%' : '0';
  if (!total) {
    const li = document.createElement('li');
    li.className = 'wb-wait';
    li.textContent = '还没有待办，添加一条试试';
    list.appendChild(li);
    return;
  }
  for (const t of todos) {
    const li = document.createElement('li');
    li.className = 'wb-todo-item' + (t.done ? ' wb-done' : '');
    const chk = document.createElement('button');
    chk.type = 'button'; chk.className = 'wb-todo-check';
    chk.setAttribute('aria-label', t.done ? '标为未完成' : '标为已完成');
    chk.textContent = t.done ? '✓' : '';
    chk.addEventListener('click', () => { t.done = !t.done; saveTodos(); renderTodo(); });
    const tx = document.createElement('span');
    tx.className = 'wb-todo-text';
    tx.textContent = t.text;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'wb-todo-del'; del.textContent = '✕';
    del.setAttribute('aria-label', '删除待办');
    del.addEventListener('click', () => { todos = todos.filter((x) => x.id !== t.id); saveTodos(); renderTodo(); });
    li.append(chk, tx, del);
    list.appendChild(li);
  }
}

/* ---------------- 实时翻译（/api/translate） ---------------- */
let transTl = LS.get('trans_tl', 'zh');
let transTimer = null;
const LANG_NAME = { zh: '中文', en: '英文', ja: '日文', ko: '韩文' };
function detectLang(s) {
  if (/[\u3040-\u30ff]/.test(s)) return 'ja';
  if (/[\uac00-\ud7af]/.test(s)) return 'ko';
  if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  return 'en';
}
function syncTransLangs() {
  document.querySelectorAll('#wbTransLangs button').forEach((b) => b.classList.toggle('wb-on', b.dataset.tl === transTl));
}
function onTransInput() {
  clearTimeout(transTimer);
  const q = $('wbTransIn').value.trim();
  const out = $('wbTransOut');
  if (!q) {
    out.classList.remove('wb-err');
    out.textContent = '自动识别中 / 英 / 日 / 韩';
    $('wbTransFoot').textContent = '实时翻译';
    return;
  }
  out.classList.remove('wb-err');
  out.textContent = '翻译中…';
  transTimer = setTimeout(() => runTrans(q), 550);
}
async function runTrans(q) {
  const sl = detectLang(q);
  let tl = transTl;
  if (sl === tl) tl = sl === 'zh' ? 'en' : 'zh';
  $('wbTransFoot').textContent = `自动识别：${LANG_NAME[sl]} → ${LANG_NAME[tl]}`;
  const out = $('wbTransOut');
  try {
    const r = await fetch(`${API}/api/translate?q=${encodeURIComponent(q)}&sl=auto&tl=${tl}`);
    if (!r.ok) throw new Error('http ' + r.status);
    const d = await r.json();
    if (!d || !d.text) throw new Error('empty');
    out.classList.remove('wb-err');
    out.textContent = d.text;
  } catch {
    out.classList.add('wb-err');
    out.textContent = '翻译接口暂不可用，请稍后重试';
  }
}

/* ---------------- 备忘录（localStorage） ---------------- */
let memos = LS.get('memo_v1', ['欢迎使用苦海工作台']);
function saveMemos() { LS.set('memo_v1', memos); }
function renderMemo() {
  const list = $('wbMemoList');
  list.textContent = '';
  if (!memos.length) {
    const li = document.createElement('li');
    li.className = 'wb-memo-empty';
    li.textContent = '还没有便签，点右上角 ＋ 写一条';
    list.appendChild(li);
    return;
  }
  memos.forEach((m, i) => {
    const li = document.createElement('li');
    li.className = 'wb-memo-item';
    const sp = document.createElement('span');
    sp.textContent = m;
    const del = document.createElement('button');
    del.type = 'button'; del.textContent = '✕'; del.setAttribute('aria-label', '删除便签');
    del.addEventListener('click', () => { memos.splice(i, 1); saveMemos(); renderMemo(); });
    li.append(sp, del);
    list.appendChild(li);
  });
}

/* ---------------- 习惯打卡（localStorage） ---------------- */
const HABITS = [
  { id: 'water', n: '喝水', g: '8 杯', e: '💧' },
  { id: 'read', n: '阅读', g: '30 分钟', e: '📖' },
  { id: 'sport', n: '运动', g: '30 分钟', e: '🏃' },
];
let habit = LS.get('habit_v1', {});
function dateKey(d) { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
function habitStreak() {
  let n = 0;
  const d = new Date();
  const has = (k) => Array.isArray(habit[k]) && habit[k].length > 0;
  if (!has(dateKey(d))) d.setDate(d.getDate() - 1);
  while (has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderHabit() {
  const list = $('wbHabitList');
  const today = habit[dateKey(new Date())] || [];
  list.textContent = '';
  for (const h of HABITS) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    const on = today.includes(h.id);
    b.className = 'wb-habit-item' + (on ? ' wb-done' : '');
    b.setAttribute('aria-pressed', String(on));
    const e = document.createElement('span'); e.className = 'wb-h-e'; e.textContent = h.e;
    const n = document.createElement('span'); n.className = 'wb-h-n'; n.textContent = h.n;
    const g = document.createElement('span'); g.className = 'wb-h-g'; g.textContent = h.g;
    b.append(e, n, g);
    b.addEventListener('click', () => {
      const k = dateKey(new Date());
      const cur = Array.isArray(habit[k]) ? habit[k].slice() : [];
      const i = cur.indexOf(h.id);
      if (i >= 0) cur.splice(i, 1); else cur.push(h.id);
      habit[k] = cur;
      LS.set('habit_v1', habit);
      renderHabit();
    });
    li.appendChild(b);
    list.appendChild(li);
  }
  $('wbHabitBadge').textContent = `今日 ${today.length}/${HABITS.length}`;
  $('wbHabitFoot').textContent = `连续 ${habitStreak()} 天`;
}

/* ---------------- 假期倒计时 ---------------- */
const HOLIDAYS = [
  { n: '元旦', m: 1, d: 1 },
  { n: '劳动节', m: 5, d: 1 },
  { n: '儿童节', m: 6, d: 1 },
  { n: '国庆节', m: 10, d: 1 },
];
let holIdx = Number(LS.get('holiday_idx', 0)) || 0;
function renderHoliday() {
  const h = HOLIDAYS[((holIdx % HOLIDAYS.length) + HOLIDAYS.length) % HOLIDAYS.length];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let t = new Date(now.getFullYear(), h.m - 1, h.d);
  if (t < today) t = new Date(now.getFullYear() + 1, h.m - 1, h.d);
  const days = Math.round((t - today) / 86400000);
  $('wbCountName').textContent = h.n;
  $('wbCountDate').textContent = `${h.m}-${h.d}`;
  $('wbCountDays').textContent = days;
}

/* ---------------- 磁贴（常用资讯文件夹 + AI 工具 + 自定义 + 设置 + 添加） ---------------- */
function tileAnchor(item, extraClass) {
  const a = document.createElement('a');
  a.className = 'wb-tile' + (extraClass ? ' ' + extraClass : '');
  a.href = item.u;
  a.title = item.n;
  if (/^https?:/.test(item.u)) { a.target = '_blank'; a.rel = 'noopener'; }
  a.appendChild(iconEl(item, 'wb-tile-ic'));
  const nm = document.createElement('span');
  nm.className = 'wb-tile-name';
  nm.textContent = item.n;
  a.appendChild(nm);
  return a;
}
function tileButton(cls, label, iconText, t1, t2, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wb-tile';
  const ic = document.createElement('span');
  ic.className = 'wb-tile-ic ' + cls;
  ic.textContent = iconText;
  ic.style.setProperty('--t1', t1); ic.style.setProperty('--t2', t2);
  const nm = document.createElement('span');
  nm.className = 'wb-tile-name';
  nm.textContent = label;
  b.append(ic, nm);
  b.addEventListener('click', onClick);
  return b;
}
function renderTiles() {
  const wrap = $('wbTiles');
  wrap.textContent = '';

  // 常用资讯文件夹
  const folder = document.createElement('button');
  folder.type = 'button';
  folder.className = 'wb-tile';
  folder.title = '常用资讯：热门网站 / 二次元 / 其他 / 站内入口';
  const fic = document.createElement('span');
  fic.className = 'wb-tile-ic wb-folder-ic';
  const tones = [['#6d8cff', '#3d56c8'], ['#ff8f6b', '#d2572e'], ['#5fd0a8', '#2a9b74'], ['#b76bf0', '#7a3bc0']];
  SITES_HOT.slice(0, 4).forEach((s, i) => {
    const mini = document.createElement('span');
    mini.textContent = s[0].slice(0, 1);
    mini.style.setProperty('--a', tones[i][0]); mini.style.setProperty('--b', tones[i][1]);
    fic.appendChild(mini);
  });
  const fnm = document.createElement('span'); fnm.className = 'wb-tile-name'; fnm.textContent = '常用资讯';
  const fsub = document.createElement('span'); fsub.className = 'wb-tile-sub'; fsub.textContent = '热门网站';
  folder.append(fic, fnm, fsub);
  folder.addEventListener('click', () => openSitesDrawer());
  wrap.appendChild(folder);

  // 苦海阅读开源仓库（常驻入口）
  wrap.appendChild(tileAnchor(REPO_TILE));

  // AI 工具 8 个
  for (const t of AI_TILES) wrap.appendChild(tileAnchor(t));

  // 自定义图标
  const custom = LS.get('custom_v1', []);
  custom.forEach((c, idx) => {
    const a = tileAnchor({ n: c.n, u: c.u, d: (() => { try { return new URL(c.u).hostname.replace(/^www\./, ''); } catch { return ''; } })(), e: c.n.slice(0, 1), c1: '#7f8fd8', c2: '#4453a8' });
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'wb-tile-x'; x.textContent = '✕';
    x.setAttribute('aria-label', '删除自定义图标 ' + c.n);
    x.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      custom.splice(idx, 1);
      LS.set('custom_v1', custom);
      renderTiles();
      toast('已删除自定义图标');
    });
    a.appendChild(x);
    wrap.appendChild(a);
  });

  // 设置 / 添加
  wrap.appendChild(tileButton('wb-tile-set', '设置', '⚙', '#8f9bb8', '#4d5a7a', openSettings));
  wrap.appendChild(tileButton('wb-tile-add', '添加', '＋', '#7c8cc0', '#4d5b98', openAddModal));
}

/* ---------------- Dock ---------------- */
function renderDock() {
  const box = $('wbDock');
  box.textContent = '';
  for (const d of DOCK) {
    const a = document.createElement('a');
    a.className = 'wb-dock-ic';
    a.href = d.u;
    a.setAttribute('aria-label', d.n);
    a.style.setProperty('--d1', d.c1); a.style.setProperty('--d2', d.c2);
    a.textContent = d.e;
    const tip = document.createElement('span');
    tip.className = 'wb-dock-tip';
    tip.textContent = d.n;
    a.appendChild(tip);
    box.appendChild(a);
  }
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'wb-dock-ic wb-dock-more';
  more.setAttribute('aria-label', '更多站内入口');
  more.textContent = '⋯';
  const tip = document.createElement('span');
  tip.className = 'wb-dock-tip';
  tip.textContent = '更多站内入口';
  more.appendChild(tip);
  more.addEventListener('click', () => openInnerDrawer());
  box.appendChild(more);
}

/* ---------------- 抽屉 ---------------- */
const drawerState = { title: '', tabs: [], tab: 0, search: '' };
function toItem(arr) {
  if (Array.isArray(arr)) return { n: arr[0], u: arr[1], d: arr[2] || '' };
  return arr;
}
function renderDrawer() {
  $('wbDrawerTitle').textContent = drawerState.title;
  const tabsBox = $('wbDrawerTabs');
  tabsBox.textContent = '';
  tabsBox.hidden = drawerState.tabs.length <= 1;
  drawerState.tabs.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wb-drawer-tab' + (i === drawerState.tab ? ' wb-on' : '');
    b.textContent = t.n;
    b.addEventListener('click', () => { drawerState.tab = i; drawerState.search = ''; $('wbDrawerSearch').value = ''; renderDrawer(); });
    tabsBox.appendChild(b);
  });
  const searchWrap = $('wbDrawerSearchWrap');
  searchWrap.hidden = drawerState.tabs.length <= 1;
  const cur = drawerState.tabs[drawerState.tab] || { list: [] };
  const q = drawerState.search.trim().toLowerCase();
  const grid = $('wbDrawerGrid');
  grid.textContent = '';
  const list = cur.list.map(toItem).filter((it) => !q || it.n.toLowerCase().includes(q) || (it.d || '').toLowerCase().includes(q));
  if (!list.length) {
    const p = document.createElement('div');
    p.className = 'wb-wait';
    p.textContent = '没有匹配的入口';
    grid.appendChild(p);
    return;
  }
  for (const it of list) {
    const a = document.createElement('a');
    a.className = 'wb-link';
    a.href = it.u;
    a.title = it.n;
    if (/^https?:/.test(it.u)) { a.target = '_blank'; a.rel = 'noopener'; }
    a.appendChild(iconEl(it, 'wb-link-ic'));
    const tx = document.createElement('span');
    tx.className = 'wb-link-tx';
    const b = document.createElement('b'); b.textContent = it.n;
    const em = document.createElement('em'); em.textContent = it.d || (it.u.startsWith('/') ? '站内' : '');
    tx.append(b, em);
    a.appendChild(tx);
    if (/^https?:/.test(it.u)) {
      const ar = document.createElement('span'); ar.className = 'wb-link-arrow'; ar.textContent = '↗';
      a.appendChild(ar);
    }
    grid.appendChild(a);
  }
}
function showDrawer() {
  $('wbMask').hidden = false;
  $('wbDrawer').hidden = false;
  renderDrawer();
}
function openSitesDrawer() {
  drawerState.title = '常用资讯';
  drawerState.tabs = [
    { n: '热门', list: SITES_HOT },
    { n: '全部外链', list: SITES_ALL },
    { n: '二次元', list: SITES_ANIME },
    { n: 'AI', list: SITES_AI },
    { n: '学习', list: SITES_STUDY },
    { n: '生活', list: SITES_LIFE },
    { n: '工具', list: SITES_TOOL },
    { n: '导航', list: SITES_NAV },
    { n: '影音', list: SITES_MEDIA },
    { n: '社区', list: SITES_FUN },
    { n: '办公资讯', list: SITES_WORK },
    { n: '恢复·软件', list: WB_RESTORED_SOFT },
    { n: '恢复·阅读', list: WB_RESTORED_READ },
    { n: '恢复·二次元', list: WB_RESTORED_ANIME },
    { n: '恢复·资源', list: WB_RESTORED_RES },
    { n: '恢复·美图', list: WB_RESTORED_PIC },
    { n: '恢复·生活', list: WB_RESTORED_LIFE },
    { n: '恢复·工具', list: WB_RESTORED_TOOL },
    { n: '恢复·更多', list: WB_RESTORED_MORE },
    { n: '站内', list: INNER_LINKS },
  ];
  drawerState.tab = 0; drawerState.search = '';
  $('wbDrawerSearch').value = '';
  showDrawer();
}
function openInnerDrawer() {
  drawerState.title = '更多站内入口';
  drawerState.tabs = [{ n: '全部', list: INNER_LINKS }];
  drawerState.tab = 0; drawerState.search = '';
  showDrawer();
}

/* ---------------- 右侧模式栏：分类模式（原地替换主区，数据复用现有站点目录） ---------------- */
const WB_MODES = [
  { id: 'home',   label: '主页',   ico: '⌂', lists: null },
  { id: 'study',  label: '学习',   ico: '✎', lists: [SITES_STUDY] },
  { id: 'anime',  label: '二次元', ico: '✦', lists: [SITES_ANIME, WB_RESTORED_ANIME] },
  { id: 'fun',    label: '娱乐',   ico: '♪', lists: [SITES_MEDIA, SITES_FUN, CATS.fun.items, CATS.media.items, WB_RESTORED_LIFE] },
  { id: 'office', label: '办公',   ico: '▤', lists: [SITES_WORK, CATS.code.items, CATS.design.items] },
  { id: 'life',   label: '生活',   ico: '☕', lists: [SITES_LIFE] },
  { id: 'ai',     label: 'AI',     ico: '✧', lists: [SITES_AI, CATS.ai.items, AI_TILES] },
  { id: 'tools',  label: '工具',   ico: '🧰', lists: [SITES_TOOL, SITES_NAV, SITES_HOT] },
];
const MODE_KEY = 'mode_v1';
let wbMode = 'home';
function modeList(modeId) {
  const def = WB_MODES.find((m) => m.id === modeId);
  if (!def || !def.lists) return [];
  const seen = new Set(); const out = [];
  for (const arr of def.lists) {
    for (const raw of arr) {
      const it = toItem(raw);
      if (!it || !it.u || seen.has(it.u)) continue;
      seen.add(it.u); out.push(it);
    }
  }
  return out;
}
function renderMode() {
  const def = WB_MODES.find((m) => m.id === wbMode) || WB_MODES[0];
  document.body.dataset.wbMode = def.id;
  document.querySelectorAll('.wb-rbtn[data-mode]').forEach((b) => {
    const on = b.dataset.mode === def.id;
    b.classList.toggle('wb-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const panel = $('wbModePanel');
  if (!panel) return;
  if (def.id === 'home') { panel.hidden = true; return; }
  const list = modeList(def.id);
  $('wbModeTitle').textContent = def.label + '模式';
  $('wbModeCount').textContent = list.length + ' 个入口';
  const grid = $('wbModeGrid');
  grid.textContent = '';
  if (!list.length) {
    const p = document.createElement('div');
    p.className = 'wb-mode-empty';
    p.textContent = '这个分类暂时没有入口';
    grid.appendChild(p);
  } else {
    for (const it of list) {
      const a = document.createElement('a');
      a.className = 'wb-mode-app';
      a.href = it.u;
      a.title = it.n;
      if (/^https?:/.test(it.u)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.appendChild(iconEl(it, 'wb-tile-ic'));
      const nm = document.createElement('span');
      nm.className = 'wb-tile-name';
      nm.textContent = it.n;
      a.appendChild(nm);
      grid.appendChild(a);
    }
  }
  panel.hidden = false;
}
function setMode(id) {
  if (!WB_MODES.some((m) => m.id === id)) id = 'home';
  if (id === wbMode) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  wbMode = id;
  LS.set(MODE_KEY, id);
  closeDrawer();
  closeWallPop();
  renderMode();
  window.scrollTo({ top: 0, behavior: 'auto' });
  toast(id === 'home' ? '回到主页' : '已切换到「' + WB_MODES.find((m) => m.id === id).label + '」');
}
function closeDrawer() {
  $('wbMask').hidden = true; $('wbDrawer').hidden = true;
}

/* ---------------- 壁纸：3 套夜空预设（深空/极光/暮色）+ 随机 + 本地自定义图片 ---------------- */
const SKY_NAMES = ['深空', '极光', '暮色'];
const SKY_KEY = 'sky_v1';
const SKY_PHOTO_KEY = 'sky_photo_v1';
function skyState() {
  const photo = LS.get(SKY_PHOTO_KEY, '');
  const raw = LS.get(SKY_KEY, '0');
  const mode = raw === 'photo' && photo ? 'photo' : String(Math.max(0, Math.min(2, Number(raw) || 0)));
  return { mode, photo };
}
function applySky() {
  const st = skyState();
  const sky = document.querySelector('.wb-sky');
  document.body.dataset.sky = st.mode;
  if (sky) {
    if (st.mode === 'photo') sky.style.backgroundImage = 'linear-gradient(180deg, rgba(5,8,26,.5), rgba(8,10,32,.6)), url("' + st.photo + '")';
    else sky.style.backgroundImage = '';
  }
  const pop = $('wbWallPop');
  if (pop) {
    pop.querySelectorAll('#wbWallSw button').forEach((b) => b.setAttribute('aria-pressed', String(st.mode === b.dataset.sky)));
    const clear = $('wbWallClear');
    if (clear) clear.hidden = !st.photo;
  }
}
function setSkyPreset(i, note) {
  const idx = ((i % 3) + 3) % 3;
  LS.set(SKY_KEY, String(idx));
  applySky();
  if (note) toast(note);
}
function randomSky() {
  const st = skyState();
  const cur = st.mode === 'photo' ? -1 : Number(st.mode);
  let next = cur;
  while (next === cur) next = Math.floor(Math.random() * 3);
  setSkyPreset(next, '随机壁纸：' + SKY_NAMES[next]);
}
function compressSkyImage(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('读取图片失败'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        try {
          const sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
          const steps = [[1600, .78], [1280, .7], [1024, .62], [800, .55], [640, .5]];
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
            if (out.length <= 1100000) break;
          }
          if (out.length > 1300000) throw new Error('图片过大，请换一张更小的');
          resolve(out);
        } catch (err) { reject(err); }
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}
async function handleSkyFile(file) {
  const tip = $('wbWallTip');
  try {
    if (tip) tip.textContent = '正在压缩处理图片…';
    const data = await compressSkyImage(file);
    try { localStorage.setItem('kuhai_desktop_wb_' + SKY_PHOTO_KEY, JSON.stringify(data)); } catch { throw new Error('图片太大，浏览器存储已满'); }
    LS.set(SKY_KEY, 'photo');
    applySky();
    if (tip) tip.textContent = '自定义壁纸已应用（仅保存在本机浏览器）';
    toast('已应用自定义壁纸');
  } catch (err) {
    const msg = String((err && err.message) || err || '处理失败');
    if (tip) tip.textContent = msg;
    toast('自定义壁纸失败：' + msg);
  }
}
function openWallPop() {
  const pop = $('wbWallPop'); const btn = $('wbWallOpen');
  if (!pop) return;
  pop.hidden = false;
  if (btn) btn.setAttribute('aria-expanded', 'true');
  applySky();
}
function closeWallPop() {
  const pop = $('wbWallPop'); const btn = $('wbWallOpen');
  if (pop) pop.hidden = true;
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

/* ---------------- 弹窗：添加自定义 / 设置 ---------------- */
function openAddModal() { $('wbModalMask').hidden = false; $('wbModal').hidden = false; $('wbAddName').focus(); }
function openSettings() {
  syncSetLive();
  $('wbModalMask').hidden = false;
  $('wbSetModal').hidden = false;
}
function closeModals() {
  $('wbModalMask').hidden = true;
  $('wbModal').hidden = true;
  $('wbSetModal').hidden = true;
}
function syncSetLive() {
  const on = document.body.dataset.live !== '0';
  $('wbSetLive').textContent = on ? '开' : '关';
  $('wbSetLive').setAttribute('aria-pressed', String(on));
}
function applyLive() {
  const live = LS.get('live', true) && !REDUCE;
  document.body.dataset.live = live ? '1' : '0';
  document.body.classList.toggle('wb-still', !live);
  document.querySelector('[data-rail="live"]').setAttribute('aria-pressed', String(live));
}

/* ---------------- 站内搜索（应用过滤） ---------------- */
let engine = LS.get('engine', 'baidu'); // baidu | site
function syncEngine() {
  $('wbEngineBtn').textContent = engine === 'baidu' ? '百度' : '站内';
  $('wbSearchInput').placeholder = engine === 'baidu' ? '百度一下，你就知道' : '在站内入口里查找…';
}
function allSearchItems() {
  const arr = [];
  for (const t of AI_TILES) arr.push({ n: t.n, u: t.u, d: t.d });
  for (const c of LS.get('custom_v1', [])) arr.push({ n: c.n, u: c.u, d: '' });
  for (const k of Object.keys(CATS)) for (const it of CATS[k].items) arr.push(toItem(it));
  for (const it of [...SITES_HOT, ...SITES_ALL, ...INNER_LINKS]) arr.push(toItem(it));
  return arr;
}
function filterTiles(q) {
  const kq = q.trim().toLowerCase();
  document.querySelectorAll('#wbTiles .wb-tile').forEach((el) => {
    const nm = (el.querySelector('.wb-tile-name')?.textContent || '').toLowerCase();
    el.classList.toggle('wb-dim', !!kq && !nm.includes(kq));
  });
}
function siteSearch(q) {
  const kq = q.toLowerCase();
  const hit = allSearchItems().find((it) => it.n.toLowerCase().includes(kq) || (it.d || '').toLowerCase().includes(kq));
  if (!hit) { toast('站内没有找到「' + q + '」相关入口'); return; }
  if (/^https?:/.test(hit.u)) window.open(hit.u, '_blank', 'noopener');
  else location.href = hit.u;
}

/* ---------------- 事件绑定 ---------------- */
function bind() {
  // 引擎切换 / 搜索
  syncEngine();
  $('wbEngineBtn').addEventListener('click', () => {
    engine = engine === 'baidu' ? 'site' : 'baidu';
    LS.set('engine', engine);
    syncEngine();
    if (engine === 'baidu') filterTiles('');
    else filterTiles($('wbSearchInput').value);
  });
  $('wbSearchInput').addEventListener('input', (e) => { if (engine === 'site') filterTiles(e.target.value); });
  $('wbSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('wbSearchInput').value.trim();
    if (!q) return;
    if (engine === 'baidu') window.open('https://www.baidu.com/s?wd=' + encodeURIComponent(q), '_blank', 'noopener');
    else siteSearch(q);
  });
  $('wbLangBtn').addEventListener('click', () => {
    $('wbTransIn').focus();
    $('wbTransIn').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('wbKbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K';
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault();
      $('wbSearchInput').focus();
      $('wbSearchInput').select();
    }
    if (e.key === 'Escape') { closeDrawer(); closeModals(); closeWallPop(); }
  });

  // 右侧模式栏：点分类原地切换主区内容（不弹抽屉），滚轮保留给页面上下滚动
  document.querySelectorAll('.wb-rbtn[data-mode]').forEach((b) => {
    b.addEventListener('click', () => setMode(b.dataset.mode));
  });
  document.querySelectorAll('.wb-rbtn[data-rail]').forEach((b) => {
    b.addEventListener('click', () => {
      const act = b.dataset.rail;
      if (act === 'add') { openAddModal(); return; }
      if (act === 'settings') { openSettings(); return; }
      if (act === 'wall') {
        const pop = $('wbWallPop');
        if (pop && pop.hidden) openWallPop(); else closeWallPop();
        return;
      }
      if (act === 'live') {
        const on = document.body.dataset.live === '0';
        LS.set('live', on);
        applyLive();
        toast(on ? '背景动效已开启' : '背景动效已关闭');
      }
    });
  });

  // 壁纸面板：预设 / 随机 / 自定义图片
  $('wbWallClose').addEventListener('click', closeWallPop);
  $('wbWallSw').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sky]');
    if (!b) return;
    setSkyPreset(Number(b.dataset.sky), '已切换壁纸：' + SKY_NAMES[Number(b.dataset.sky)]);
  });
  $('wbWallRandom').addEventListener('click', randomSky);
  $('wbWallFile').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) handleSkyFile(f);
  });
  $('wbWallClear').addEventListener('click', () => {
    try { localStorage.removeItem('kuhai_desktop_wb_' + SKY_PHOTO_KEY); } catch { /* ignore */ }
    LS.set(SKY_KEY, '0');
    applySky();
    const tip = $('wbWallTip');
    if (tip) tip.textContent = '已清除自定义壁纸，恢复默认夜空。';
    toast('已清除自定义壁纸');
  });
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const pop = $('wbWallPop');
    if (!pop || pop.hidden) return;
    if (e.target.closest && (e.target.closest('#wbWallPop') || e.target.closest('#wbWallOpen'))) return;
    closeWallPop();
  });

  // 天气城市
  const sel = $('wbCity');
  for (const c of CITIES) {
    const o = document.createElement('option');
    o.value = c; o.textContent = c;
    sel.appendChild(o);
  }
  sel.value = LS.get('city', '北京');
  sel.addEventListener('change', () => { LS.set('city', sel.value); loadWeather(); });

  // 热搜
  document.querySelectorAll('#wbHotTabs .wb-tab').forEach((b) => {
    b.addEventListener('click', () => { hotType = b.dataset.hot; LS.set('hot_tab', hotType); loadHot(); });
  });
  $('wbHotRefresh').addEventListener('click', () => { loadHot(); toast('正在刷新热搜'); });

  // NBA 切换
  $('wbNbaNext').addEventListener('click', () => { nbaIdx++; renderNba(false); });

  // 待办
  $('wbTodoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('wbTodoInput');
    const v = inp.value.trim();
    if (!v) return;
    todos.push({ id: Date.now() + Math.random().toString(36).slice(2, 6), text: v, done: false });
    saveTodos(); renderTodo();
    inp.value = '';
  });

  // 翻译
  syncTransLangs();
  $('wbTransIn').addEventListener('input', onTransInput);
  document.querySelectorAll('#wbTransLangs button').forEach((b) => {
    b.addEventListener('click', () => {
      transTl = b.dataset.tl;
      LS.set('trans_tl', transTl);
      syncTransLangs();
      if ($('wbTransIn').value.trim()) onTransInput();
    });
  });

  // 备忘录
  $('wbMemoAdd').addEventListener('click', () => {
    const f = $('wbMemoForm');
    f.hidden = !f.hidden;
    if (!f.hidden) $('wbMemoInput').focus();
  });
  $('wbMemoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('wbMemoInput');
    const v = inp.value.trim();
    if (!v) return;
    memos.push(v); saveMemos(); renderMemo();
    inp.value = '';
    $('wbMemoForm').hidden = true;
  });

  // 假期倒计时
  const cycleHoliday = () => { holIdx = (holIdx + 1) % HOLIDAYS.length; LS.set('holiday_idx', holIdx); renderHoliday(); };
  $('wbCountCard').addEventListener('click', cycleHoliday);
  $('wbCountCard').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleHoliday(); } });

  // 更新卡
  if (LS.get('update_closed', false)) $('wbUpdate').hidden = true;
  $('wbUpdateClose').addEventListener('click', () => { $('wbUpdate').hidden = true; LS.set('update_closed', true); });

  // 抽屉 / 弹窗
  $('wbMask').addEventListener('click', closeDrawer);
  $('wbDrawerBack').addEventListener('click', closeDrawer);
  $('wbDrawerSearch').addEventListener('input', (e) => { drawerState.search = e.target.value; renderDrawer(); });
  $('wbModalMask').addEventListener('click', closeModals);
  $('wbModalCancel').addEventListener('click', closeModals);
  $('wbSetClose').addEventListener('click', closeModals);
  $('wbAddForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('wbAddName').value.trim();
    let u = $('wbAddUrl').value.trim();
    if (!n) { toast('请填写名称'); return; }
    if (!u) { toast('请填写网址'); return; }
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { new URL(u); } catch { toast('网址格式不正确'); return; }
    const custom = LS.get('custom_v1', []);
    custom.push({ n, u });
    LS.set('custom_v1', custom);
    $('wbAddName').value = ''; $('wbAddUrl').value = '';
    closeModals(); renderTiles(); toast('已添加「' + n + '」');
  });
  $('wbSetLive').addEventListener('click', () => {
    const on = document.body.dataset.live === '0';
    if (REDUCE) { toast('系统已开启「减少动态效果」，动效保持关闭'); return; }
    LS.set('live', on);
    applyLive(); syncSetLive();
  });
  $('wbSetClear').addEventListener('click', () => {
    if (!window.confirm('确定清空待办 / 备忘录 / 打卡 / 自定义图标等本地数据？')) return;
    try {
      const ks = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('kuhai_desktop_wb_')) ks.push(k);
      }
      ks.forEach((k) => localStorage.removeItem(k));
    } catch { /* ignore */ }
    closeModals();
    location.reload();
  });
}

/* ---------------- 启动 ---------------- */
function init() {
  buildStars();
  applySky();
  applyLive();
  wbMode = LS.get(MODE_KEY, 'home') || 'home';
  if (!WB_MODES.some((m) => m.id === wbMode)) wbMode = 'home';
  renderMode();
  bind();
  renderClock();
  renderMemo();
  renderHabit();
  renderHoliday();
  renderTiles();
  renderDock();
  loadWeather();
  loadHot();
  loadNba();
  setInterval(renderClock, 1000);
  setInterval(() => { if (!document.hidden) loadHot(); }, 5 * 60 * 1000);
  setInterval(() => { if (!document.hidden) loadWeather(); }, 15 * 60 * 1000);
  setInterval(() => { if (!document.hidden) loadNba(); }, 60 * 1000);
}
init();
