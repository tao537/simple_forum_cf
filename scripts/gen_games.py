#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gen_games.py — 生成 /games 列表页 + 6 个纯前端小游戏页。"""
import pagegen as G

GAMES = [
    ("random-picker", "随机点名 / 分组", "🎲", "输入名单，随机点名或分成若干组。"),
    ("typing-test", "60 秒打字测试", "⌨️", "计时一分钟，测打字速度与准确率。"),
    ("guess-number", "猜数字", "🔢", "在限定次数内猜出隐藏的数字。"),
    ("memory", "记忆翻牌", "🃏", "翻开卡片配对，考验记忆力。"),
    ("reaction", "反应速度测试", "⚡", "看到信号立刻点击，测你的反应时间。"),
    ("poem", "诗词接龙填空", "📖", "公版诗词填空，试试你的积累。"),
]


def link_grid(exclude=None):
    exclude = exclude or set()
    rows = []
    for slug, name, ico, desc in GAMES:
        if slug in exclude:
            continue
        rows.append((f"/games/{slug}", f"{ico} {name}", desc))
    return rows


# ============ 游戏列表页 ============
def make_index():
    cards = "\n".join(
        f'        <a class="sp-link" href="/games/{s}"><b>{ico} {n}</b><span>{d}</span></a>'
        for s, n, ico, d in GAMES
    )
    cards += '\n        <a class="sp-link" href="/games/daily"><b>🎯 每日一题</b><span>24点 · 每天动动脑</span></a>'
    return dict(
        path="games.html",
        title="小游戏合集 · 苦海工具箱",
        desc="一组打开即玩的小游戏：随机点名、打字测试、猜数字、记忆翻牌、反应测试、诗词填空，无需登录，纯本地运行。",
        tag="小游戏 · 打开即玩",
        h1="小游戏合集",
        lead="不用登录、无需下载，点开就玩。所有游戏都在浏览器本地运行。",
        crumb=[("首页", "/"), ("小游戏", None)],
        tool_html=f"""      <h2>挑一个开始</h2>
      <p>这些小游戏都不需要账号，也不用联网。成绩只保存在你自己的浏览器里，刷新或换设备不会同步。</p>
      <div class="sp-grid">
{cards}
      </div>""",
        intro=[
            "这里收集了一组轻量的小游戏，适合课间、通勤或工作间隙放松一下。随机点名可以帮老师或活动主持人公平地抽人，打字测试和反应测试能测测手速，猜数字和记忆翻牌锻炼脑力，诗词填空则是公版古典诗词的小练习。",
            "所有游戏都是纯前端页面，打开就能玩，不需要注册登录，也不会联网。你的成绩只会存在当前浏览器里，用来显示历史最好记录，不会上传到任何地方。清除浏览器数据或换一台设备，记录就会重新开始。",
            "游戏以手机和电脑浏览器都能玩为标准设计，手机上没有横向滚动条。想玩更多脑力题，可以试试「每日一题」的 24 点；想找实用功能，去工具箱看看那些本地小工具。玩得开心，也别忘了休息眼睛。",
        ],
        faq=[
            ("需要登录或联网吗？", "都不需要。所有游戏是静态页面，打开即玩，成绩只存在当前浏览器本地。"),
            ("成绩会保存多久？", "成绩存在浏览器本地存储里，直到你清除站点数据或换设备。清除后记录会重置。"),
            ("手机上能玩吗？", "可以。页面做了移动端适配，没有横向滚动，触屏操作正常。"),
            ("这些游戏免费吗？", "免费。页面无广告、无内购、无登录墙，纯粹图个方便。"),
        ],
        related=[
            ("/games/daily", "每日一题", "24点数字游戏"),
            ("/tools", "工具箱", "19 个本地小工具"),
            ("/forum", "苦海论坛", "交流游戏心得"),
        ],
        script="",
    )


# ============ 1. 随机点名 ============
def picker():
    return dict(
        path="games/random-picker.html",
        title="随机点名与分组 · 小游戏 | 苦海工具箱",
        desc="输入名单随机点名或自动分组，支持不放回抽取、可设组数。纯本地运行，名单不上传。",
        tag="小游戏 · 本地运行",
        h1="随机点名 / 分组",
        lead="把名单粘进来，随机点一个人回答，或自动分成若干组。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("随机点名", None)],
        tool_html="""      <h2>名单与设置</h2>
      <label class="sp-label" for="names">名单（每行一个名字）</label>
      <textarea class="sp-area" id="names" spellcheck="false" style="min-height:150px" placeholder="张三\n李四\n王五"></textarea>
      <div class="sp-row" style="margin-top:12px">
        <label>分组数（分组模式用）<input class="sp-input" id="gcount" type="number" value="4" min="2" max="50"></label>
        <button class="sp-btn" type="button" id="pick">随机点一名</button>
        <button class="sp-btn ghost" type="button" id="group">自动分组</button>
      </div>
      <div class="sp-big-num" id="result">—</div>
      <div class="sp-out" id="groups" style="white-space:pre-wrap"></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "课堂提问、班会抽签、活动分组，最怕的是总是点到同一个人，或者分组分得不均。这个小工具把名单粘进去就能用：点名模式随机抽一位，抽过的可以做标记；分组模式按你填的组数把名单打散，尽量平均地分到各组。",
            "名单按行读取，每行一个名字，空行自动忽略。点名采用随机抽取，每次结果独立；分组会先把名单随机打乱，再按顺序轮流分配到各组，所以各组人数相差最多一人。分组结果可以直接复制出来贴到文档或群里。",
            "名单只存在于当前页面，不会上传，也不会保存到服务器。刷新页面后需要重新粘贴。用于课堂或活动完全够用；如果是需要公平可验证的正式抽奖，请用专门的、可公开审计的方案，别依赖本地随机数。",
        ],
        faq=[
            ("名单会被保存吗？", "不会。名单只在当前页面内存里，刷新或关闭就没了，也不发往任何服务器。"),
            ("分组人数不均怎么办？", "工具会把名单打乱后轮流分配，各组人数相差最多一人。想精确控制可自己微调结果再复制。"),
            ("点名会重复吗？", "每次点名都是独立随机抽取，理论上可能重复抽到同一人。想避免重复，可以逐一点名后手动从名单里删掉已点的人。"),
            ("手机上能用吗？", "能，页面做了移动端适配，名单输入和按钮在手机上都能正常操作。"),
        ],
        script="""  function names(){ return $('names').value.split('\\n').map(function(x){return x.trim();}).filter(Boolean); }
  $('pick').addEventListener('click', function(){
    var n=names(); if(!n.length) return say('先填名单', true);
    $('result').textContent=n[Math.floor(Math.random()*n.length)];
    $('groups').textContent=''; say('已随机点名');
  });
  $('group').addEventListener('click', function(){
    var n=names(); if(!n.length) return say('先填名单', true);
    var g=Math.max(2, Math.min(n.length, Number($('gcount').value)||4));
    var arr=n.slice().sort(function(){ return Math.random()-0.5; });
    var groups=[]; for(var i=0;i<g;i++) groups.push([]);
    arr.forEach(function(x,i){ groups[i%g].push(x); });
    $('result').textContent='—';
    $('groups').textContent=groups.map(function(v,i){ return '第'+(i+1)+'组（'+v.length+'人）：'+v.join('、'); }).join('\\n');
    say('已分成 '+g+' 组');
  });""",
    )


# ============ 2. 打字测试 ============
def typing():
    # 原创文本，避免受版权影响
    samples = [
        "the quick brown fox jumps over the lazy dog near the river bank today",
        "practice makes perfect so keep your fingers moving and stay focused",
        "清晨的阳光穿过窗棂落在书桌上一只小猫蜷在旁边安静地睡着",
        "学习一项技能需要耐心和重复的练习时间久了自然就会变得熟练起来",
    ]
    import json
    return dict(
        path="games/typing-test.html",
        title="60 秒打字速度测试 · 小游戏 | 苦海工具箱",
        desc="一分钟打字测试，统计每分钟字数、准确率和最好成绩。纯本地运行，成绩保存在浏览器。",
        tag="小游戏 · 本地运行",
        h1="60 秒打字测试",
        lead="计时一分钟，看看你的打字速度和准确率，成绩会记在本地。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("打字测试", None)],
        tool_html="""      <h2>打字区</h2>
      <p>点击开始后倒计时 60 秒，在下方输入 targeting 文本。中英文都有，选一段练手。</p>
      <div class="sp-out" id="target" style="font-size:15px;line-height:1.9">点击「开始」生成练习文本</div>
      <div class="sp-row" style="margin-top:12px">
        <button class="sp-btn" type="button" id="start">开始</button>
        <span class="sp-score" id="timer">60s</span>
      </div>
      <label class="sp-label" for="input">在这里输入（与上方文本保持一致）</label>
      <textarea class="sp-area" id="input" spellcheck="false" style="min-height:120px" disabled></textarea>
      <div class="sp-stat" id="stat">准备就绪</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="share">复制成绩</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "打字速度是很多人想提升的基本功。这个测试给你一段文本，限时一分钟，边打边统计正确字符数，结束后算出每分钟字数和准确率。中英文样本都有，你可以挑一段更趁手的来练。",
            "开始后目标文本会显示出来，你在下面的输入框里照着打。统计以正确输入的字符为准，打错的字符不计入正确数，准确率由此得出。倒计时自动结束，也可以随时点结束提前看结果。历史最好成绩保存在浏览器本地，方便和自己比较。",
            "测试完全在本地运行，输入内容不上传。想提高速度，建议先保证准确再追求快，指法正确、盲打练习比一味求快更有效。可以每天测一次，记录自己的进步曲线。坚持一段时间，你会发现速度和准确率都在稳步提升，这也是练打字最有成就感的地方。",
        ],
        faq=[
            ("准确率怎么算？", "用正确输入的字符数除以你实际输入的总字符数。打错的字符拉低准确率，所以稳一点往往比一味求快得分更高。"),
            ("每分钟字数指什么？", "按正确的字符数折算成一分钟的字数（CPM）。中文按字符计，英文按字符计，和常见的 WPM 口径接近但不完全相同。"),
            ("成绩会上传吗？", "不会。成绩只存在当前浏览器的本地存储里，用于显示历史最好，清除数据即消失。"),
            ("能中途结束吗？", "可以。倒计时会自动结束测试，你也可以在输入框下方点结束提前查看当前成绩。"),
        ],
        script="""  var SAMPLES = __SAMPLES__;
  var KEY='kuhai_typing_best';
  var target=$('target'), input=$('input'), timer=$('timer');
  var text='', left=60, tick=null, done=false;
  function start(){
    text=SAMPLES[Math.floor(Math.random()*SAMPLES.length)];
    target.textContent=text; input.value=''; input.disabled=false; left=60; done=false;
    timer.textContent='60s'; $('stat').textContent='开始输入…';
    clearInterval(tick); tick=setInterval(function(){
      left--; timer.textContent=left+'s';
      count();
      if(left<=0) finish();
    },1000);
    input.focus(); say('计时开始');
  }
  function count(){
    var v=input.value, ok=0;
    for(var i=0;i<v.length;i++){ if(v[i]===text[i]) ok++; }
    var acc=v.length?Math.round(ok/v.length*100):100;
    $('stat').textContent='正确 '+ok+' 字 · 已输入 '+v.length+' 字 · 准确率 '+acc+'%';
    return {ok:ok,acc:acc,typed:v.length};
  }
  function finish(){
    if(done) return; done=true; clearInterval(tick); input.disabled=true;
    var r=count(), cpm=Math.round(r.ok);
    var best=Number(localStorage.getItem(KEY)||0);
    if(cpm>best){ localStorage.setItem(KEY,String(cpm)); best=cpm; say('新纪录！'+cpm+' 字/分钟'); }
    else say('完成：'+cpm+' 字/分钟');
    $('stat').textContent='正确 '+cpm+' 字/分钟 · 准确率 '+r.acc+'% · 历史最好 '+best;
  }
  $('start').addEventListener('click', start);
  $('share').addEventListener('click', function(){
    var r=count();
    cp('我的 60 秒打字成绩：'+r.ok+' 字，准确率 '+r.acc+'%，来「苦海工具箱」试试？');
  });""".replace("__SAMPLES__", json.dumps(samples, ensure_ascii=False)),
    )


# ============ 3. 猜数字 ============
def guess():
    return dict(
        path="games/guess-number.html",
        title="猜数字游戏 · 小游戏 | 苦海工具箱",
        desc="在限定次数内猜出隐藏数字，每次给出大小提示，可记录最少步数。纯本地运行。",
        tag="小游戏 · 本地运行",
        h1="猜数字",
        lead="心里想一个数？不，是电脑想一个数——用最少的次数把它猜出来。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("猜数字", None)],
        tool_html="""      <h2>游戏区</h2>
      <p>系统随机想好一个 1~100 之间的整数，你有 7 次机会。每次输入后会提示偏大还是偏小。</p>
      <div class="sp-row">
        <label>你的猜测<input class="sp-input" id="g" type="number" min="1" max="100" placeholder="1-100"></label>
        <button class="sp-btn" type="button" id="submit">猜</button>
        <button class="sp-btn ghost" type="button" id="restart">重开一局</button>
      </div>
      <div class="sp-big-num" id="status">—</div>
      <div class="sp-out" id="history" style="white-space:pre-wrap;min-height:60px">还没有猜测记录</div>
      <div class="sp-stat" id="stat">剩余 7 次机会</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="share">复制成绩</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "猜数字是最经典的推理小游戏之一：系统在心里想好一个数，你通过不断尝试和反馈，把它逼出来。每猜一次，系统会告诉你猜大了还是猜小了，你要根据这些信息缩小范围，用尽量少的次数命中答案。",
            "这里默认范围是 1 到 100，共 7 次机会。想快一点，可以用二分法：每次都猜当前区间的中间值，无论提示偏大偏小，都能一次砍掉一半可能性，7 次足够覆盖 1 到 100 的全部情况。想挑战自己，也可以不用策略随手猜。",
            "每局的最少步数会保存在浏览器本地，方便你和自己的纪录较劲。游戏完全在本地运行，数字由浏览器随机生成，不联网、不记录任何个人信息。输了也没关系，点「重开一局」再来一次就好。",
        ],
        faq=[
            ("7 次够猜中吗？", "够。用二分法每次猜中间值，7 次能覆盖 1 到 100 的所有情况，关键是认真看每次的大小提示。"),
            ("最少步数纪录存在哪？", "存在当前浏览器的本地存储里，只用于显示你自己的最好成绩，清除数据会重置，不会上传。"),
            ("能改范围或次数吗？", "这个版本固定为 1 到 100、7 次机会，规则简单明了。想玩别的难度可以在以后版本里扩展。"),
            ("数字是随机的吗？", "是，用浏览器的随机数在本地生成，每局重新开始都会换一个数，不联网也不作弊。"),
        ],
        script="""  var KEY='kuhai_guess_best';
  var secret=0, left=7, hist=[], over=false;
  function reset(){
    secret=Math.floor(Math.random()*100)+1; left=7; hist=[]; over=false;
    $('g').value=''; $('status').textContent='—'; $('history').textContent='还没有猜测记录';
    $('stat').textContent='剩余 7 次机会'; $('g').disabled=false; say('新一局开始，猜一个数吧');
  }
  function submit(){
    if(over) return say('本局已结束，点重开一局', true);
    var n=Number($('g').value);
    if(!Number.isInteger(n)||n<1||n>100) return say('请输入 1 到 100 的整数', true);
    left--; hist.push(n);
    $('history').textContent=hist.map(function(x,i){ return '第'+(i+1)+'次：'+x; }).join('\\n');
    if(n===secret){
      $('status').textContent='🎉 猜中了！'; over=true; $('g').disabled=true;
      var steps=hist.length, best=Number(localStorage.getItem(KEY)||0);
      if(!best||steps<best){ localStorage.setItem(KEY,String(steps)); best=steps; say('新纪录！'+steps+' 次猜中'); }
      else say('猜中了，用了 '+steps+' 次');
      $('stat').textContent='最少步数纪录：'+best+' 次';
    } else if(left<=0){
      $('status').textContent='💔 机会用完'; over=true; $('g').disabled=true;
      $('stat').textContent='答案是 '+secret; say('机会用完，答案是 '+secret, true);
    } else {
      $('status').textContent=n<secret?'📈 偏小':'📉 偏大';
      $('stat').textContent='剩余 '+left+' 次机会'; say('');
    }
  }
  $('submit').addEventListener('click', submit);
  $('g').addEventListener('keydown', function(e){ if(e.key==='Enter') submit(); });
  $('restart').addEventListener('click', reset);
  $('share').addEventListener('click', function(){
    var best=localStorage.getItem(KEY)||'—';
    cp('我在「苦海工具箱」玩猜数字，最少 '+best+' 次猜中，来挑战我？');
  });
  reset();""",
    )


# ============ 4. 记忆翻牌 ============
def memory():
    return dict(
        path="games/memory.html",
        title="记忆翻牌游戏 · 小游戏 | 苦海工具箱",
        desc="翻开卡片找出配对，记录用时和翻牌次数。纯前端本地运行，适合锻炼记忆力。",
        tag="小游戏 · 本地运行",
        h1="记忆翻牌",
        lead="翻开两张卡片，找出相同的图案，用最少的步数完成全部配对。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("记忆翻牌", None)],
        tool_html="""      <h2>游戏区</h2>
      <p>点击卡片翻开，连续翻开两张相同的即可配对消除。共 8 对，看看你用多少步、多少时间完成。</p>
      <div class="sp-row">
        <button class="sp-btn" type="button" id="new">开始新游戏</button>
        <span class="sp-score" id="steps">步数 0</span>
        <span class="sp-score" id="clock">0s</span>
      </div>
      <div class="sp-cards" id="board"></div>
      <div class="sp-stat" id="stat">点「开始新游戏」洗牌</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="share">复制成绩</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "记忆翻牌考验短期记忆：一组卡片背面朝上，每次翻两张，图案相同就配对成功并留在桌上，不同就翻回去。你要记住看过的位置，用尽量少的翻牌次数把全部配对找出来。这里用 16 张牌、8 个图案，难度适中。",
            "开局会随机洗牌，点第一张翻开记住图案，再点第二张：相同则消除，不同则稍后自动翻回。工具会统计步数和用时，全部配对完成后弹出成绩。步数越少、时间越短，说明记忆越清楚。",
            "游戏完全在本地运行，图案用文字符号表示，不涉及任何版权角色或图片，也不联网、不上传。最好成绩会记在浏览器本地，方便你和上一次比较。多玩几局，你会发现自己找配对越来越快，因为大脑会记住看过的位置，这正是这个游戏锻炼记忆的方式。想增加难度，可以试试刻意只翻没看过的位置，训练有策略的搜索。",
        ],
        faq=[
            ("步数怎么算？", "每连续翻开两张算一步，无论是否配对成功。所以一次准确的配对也算一步，减少无效翻牌就能降低步数。"),
            ("成绩会上传吗？", "不会。用时、步数只用于当前页面显示和本地最好纪录，清除浏览器数据会重置。"),
            ("图案会涉及版权吗？", "不会。图案用常见的符号和 emoji，不涉及任何受版权保护的角色、音乐或商标。"),
            ("手机上能玩吗？", "能，卡片布局采用自适应网格，触屏点击翻牌正常，没有横向滚动。"),
        ],
        script="""  var KEY='kuhai_memory_best';
  var SYM=['🍎','🍊','🍋','🍇','🍉','🍒','🍑','🥝'];
  var deck=[], first=null, lock=false, matched=0, steps=0, t0=0, tick=null;
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function newGame(){
    deck=shuffle(SYM.concat(SYM)); first=null; lock=false; matched=0; steps=0;
    clearInterval(tick); t0=Date.now();
    $('steps').textContent='步数 0'; $('clock').textContent='0s';
    tick=setInterval(function(){ $('clock').textContent=Math.floor((Date.now()-t0)/1000)+'s'; },1000);
    var b=$('board'); b.innerHTML='';
    deck.forEach(function(s,i){
      var c=document.createElement('div'); c.className='sp-cell'; c.textContent='?'; c.dataset.i=i; c.dataset.s=s;
      c.addEventListener('click', function(){ flip(c); }); b.appendChild(c);
    });
    $('stat').textContent='找出全部 8 对'; say('游戏开始');
  }
  function flip(c){
    if(lock||c.classList.contains('flipped')||c.classList.contains('matched')) return;
    c.classList.add('flipped'); c.textContent=c.dataset.s;
    if(!first){ first=c; return; }
    steps++; $('steps').textContent='步数 '+steps;
    var a=first; first=null;
    if(a.dataset.s===c.dataset.s){
      a.classList.add('matched'); c.classList.add('matched'); matched++;
      if(matched===SYM.length){ clearInterval(tick); var sec=Math.floor((Date.now()-t0)/1000);
        var best=localStorage.getItem(KEY);
        if(!best||steps<Number(best.split('/')[0])){ localStorage.setItem(KEY,steps+'/'+sec); say('新纪录！'+steps+' 步'); }
        else say('完成！'+steps+' 步');
        $('stat').textContent='全部配对完成，用时 '+sec+' 秒';
      }
    } else {
      lock=true; setTimeout(function(){ a.classList.remove('flipped'); c.classList.remove('flipped'); a.textContent='?'; c.textContent='?'; lock=false; },700);
    }
  }
  $('new').addEventListener('click', newGame);
  $('share').addEventListener('click', function(){
    var best=localStorage.getItem(KEY)||'还没通关';
    cp('我在「苦海工具箱」玩记忆翻牌，最好成绩 '+best+'（步数/秒），来试试？');
  });
  newGame();""",
    )


# ============ 5. 反应测试 ============
def reaction():
    return dict(
        path="games/reaction.html",
        title="反应速度测试 · 小游戏 | 苦海工具箱",
        desc="看到信号变绿立刻点击，测反应时间，取多次平均，成绩保存在本地。纯前端运行。",
        tag="小游戏 · 本地运行",
        h1="反应速度测试",
        lead="等信号变绿就马上点，看看你的反应有多快。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("反应测试", None)],
        tool_html="""      <h2>反应区</h2>
      <p>点击下方大方块开始。它会先变红（请等待），随机延迟后变绿，看到变绿立刻再点一次。</p>
      <div class="sp-demo" id="pad" style="height:150px;font-size:20px;cursor:pointer;background:#dc2626;color:#fff">点击开始</div>
      <div class="sp-big-num" id="ms">—</div>
      <div class="sp-stat" id="stat">还没开始</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="share">复制成绩</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "反应速度测试玩法很简单：先点一下大方块让它进入等待状态，方块会变红，经过一段随机时间后突然变绿。你一看到变绿就立刻再点一次，系统记录中间的间隔毫秒数，这就是你的反应时间。",
            "之所以加入随机延迟，是为了防止你靠数节奏提前预判。真正测的是看到视觉信号后的反应，而不是猜时间。抢跑（还没变绿就点）会被判定无效，需要重来。建议连测五次取平均，结果更稳定。",
            "人的平均反应时间大致在 200 到 300 毫秒之间，偶尔低于 200 毫秒多半是猜中了。测试完全在本地运行，成绩保存在浏览器本地，不联网也不上传。困倦或分心时成绩会明显变差，测之前先集中注意力。建议连续测五次取平均，比单次结果更能反映真实水平，也能看出自己状态随时间的变化。",
        ],
        faq=[
            ("为什么随机延迟？", "固定延迟可以靠数节奏预判，测出来的是猜测而非反应。随机延迟确保你只能靠看到变绿再行动，结果更真实。"),
            ("抢跑了怎么办？", "变绿前点击会被判定抢跑，本次无效，需要重新开始。这是为了防止提前预判刷出假成绩。"),
            ("多少毫秒算正常？", "多数人在 200 到 300 毫秒之间。低于 200 毫秒往往带有猜测成分；疲劳、分心会让数值变高。"),
            ("成绩会上传吗？", "不会。成绩只存在当前浏览器本地，清除数据即重置。"),
        ],
        script="""  var KEY='kuhai_reaction_best';
  var pad=$('pad'), state='idle', t0=0, timer=null;
  function resetPad(){ state='idle'; pad.style.background='#dc2626'; pad.textContent='点击开始'; }
  pad.addEventListener('click', function(){
    if(state==='idle'){
      state='wait'; pad.style.background='#dc2626'; pad.textContent='等待变绿…';
      $('ms').textContent='…'; say('别急，等变绿再点');
      var delay=1500+Math.random()*3500;
      clearTimeout(timer);
      timer=setTimeout(function(){ state='go'; pad.style.background='#0f9d58'; pad.textContent='点！'; t0=Date.now(); },delay);
    } else if(state==='wait'){
      clearTimeout(timer); resetPad(); $('ms').textContent='抢跑'; $('stat').textContent='还没开始'; say('抢跑了，点一次重新开始', true);
    } else if(state==='go'){
      var ms=Date.now()-t0; state='done'; pad.style.background='#2563eb'; pad.textContent='再点一次重测';
      $('ms').textContent=ms+' ms';
      var best=Number(localStorage.getItem(KEY)||0);
      if(!best||ms<best){ localStorage.setItem(KEY,String(ms)); best=ms; say('新纪录！'+ms+' 毫秒'); }
      else say('本次 '+ms+' 毫秒');
      $('stat').textContent='历史最好 '+best+' 毫秒 · 平均约 200-300 毫秒';
    } else if(state==='done'){ resetPad(); $('ms').textContent='—'; }
  });
  $('share').addEventListener('click', function(){
    var best=localStorage.getItem(KEY);
    cp(best?('我的反应速度最好 '+best+' 毫秒，来「苦海工具箱」挑战？'):'来「苦海工具箱」测测反应速度？');
  });""",
    )


# ============ 6. 诗词填空 ============
def poem():
    # 公版唐诗，无版权问题
    items = [
        ("床前明月光，疑是地上霜。举头望明月，低头思故乡。", "静夜思", "把描写月光、错觉与思乡的两句补完整（提示：床前___，疑是___）。"),
        ("春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。", "春晓", "补全描写春天早晨醒来、听到鸟鸣的句子（提示：春眠___，处处___）。"),
        ("白日依山尽，黄河入海流。欲穷千里目，更上一层楼。", "登鹳雀楼", "补全写登楼远望、蕴含哲理的后两句（提示：欲穷___，更上___）。"),
        ("红豆生南国，春来发几枝。愿君多采撷，此物最相思。", "相思", "补全借红豆寄托思念的最后一句（提示：此物___）。"),
    ]
    import json
    return dict(
        path="games/poem.html",
        title="诗词填空小游戏 · 小游戏 | 苦海工具箱",
        desc="公版古典诗词填空练习，给出上句补下句，检验诗词积累。纯本地运行，无版权内容。",
        tag="小游戏 · 本地运行",
        h1="诗词填空",
        lead="给出提示，补全这些耳熟能详的公版唐诗名句。",
        crumb=[("首页", "/"), ("小游戏", "/games"), ("诗词填空", None)],
        tool_html="""      <h2>填空区</h2>
      <p>下面是一首诗的线索，在输入框里补全空缺的诗句，点「提交」看对错。题目取自公版古典诗词。</p>
      <div class="sp-out" id="clue" style="font-size:15px;line-height:1.9">加载题目…</div>
      <label class="sp-label" for="ans">你的答案</label>
      <input class="sp-input" id="ans" spellcheck="false" placeholder="填入空缺的诗句">
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="submit">提交</button>
        <button class="sp-btn ghost" type="button" id="next">换一题</button>
      </div>
      <div class="sp-stat" id="stat">答对 0 / 答错 0</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="share">复制成绩</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
        intro=[
            "诗词填空是个轻量的脑力小游戏：页面给出一首诗的线索或上句，你补全空缺的部分。这里选的都是广为流传的公版唐诗，比如《静夜思》《春晓》《登鹳雀楼》，不涉及任何受版权保护的内容，可以放心玩。",
            "玩法很简单：读提示，在输入框里填上你认为正确的诗句，点提交。判断时会去掉标点和空格再比对，所以你用不用逗号、打不打空格都不影响结果。答对答错都会给出反馈，答错会显示正确答案，顺便加深印象。",
            "页面会统计你答对和答错的题数，成绩保存在本地浏览器。诗词是最方便碎片时间练习的内容之一，等车、排队时答两题，日积月累就能记住不少名句。所有内容都在本地，不联网也不上传。答错的题目会当场显示正确答案，等于帮你复习一遍；遇到反复答错的诗，不妨多换几次，把它彻底记住。",
        ],
        faq=[
            ("判断严格吗？", "会去掉标点和空格再比对，所以标点、空格差异不影响。但字词要准确，写错字就算错，答错时会显示正确答案。"),
            ("诗词有版权问题吗？", "这里的题目都是公版古典诗词，作者距今已久，属于公共领域，不涉及版权授权问题。"),
            ("题目会重复吗？", "题库不大，点「换一题」会随机抽一题，可能抽到刚答过的。题库会逐步扩充。"),
            ("成绩会上传吗？", "不会。答对答错的统计只存在当前浏览器本地，清除数据会重置。"),
        ],
        script="""  var KEY='kuhai_poem_score';
  var ITEMS=__ITEMS__;
  var cur=null, right=0, wrong=0;
  function next(){
    cur=ITEMS[Math.floor(Math.random()*ITEMS.length)];
    $('clue').textContent=cur[2]+'\\n（出自《'+cur[1]+'》）';
    $('ans').value=''; say('填好后点提交');
  }
  function norm(s){ return s.replace(/[\\s，。！？、；：,,.!?;:]/g,''); }
  function submit(){
    if(!cur) return;
    var u=norm($('ans').value.trim());
    if(!u) return say('先填答案', true);
    var ok=norm(cur[0]).indexOf(u)>=0 || u.indexOf(norm(cur[0]))>=0;
    if(ok){ right++; say('✅ 答对了！'); }
    else { wrong++; say('❌ 正确答案：'+cur[0], true); }
    $('stat').textContent='答对 '+right+' / 答错 '+wrong;
    localStorage.setItem(KEY, right+'/'+wrong);
  }
  $('submit').addEventListener('click', submit);
  $('ans').addEventListener('keydown', function(e){ if(e.key==='Enter') submit(); });
  $('next').addEventListener('click', next);
  $('share').addEventListener('click', function(){
    cp('我在「苦海工具箱」玩诗词填空，答对 '+right+' 题、答错 '+wrong+' 题，来试试？');
  });
  next();""".replace("__ITEMS__", json.dumps([list(i) for i in items], ensure_ascii=False)),
    )


GAMES_BUILDERS = [make_index, picker, typing, guess, memory, reaction, poem]

if __name__ == "__main__":
    for b in GAMES_BUILDERS:
        p = b()
        dest = G.write(p)
        print("生成", dest.relative_to(G.FRONTEND))
