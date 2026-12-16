#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gen-tools4.py — 工具页第 15-18 个 + 统一渲染入口。"""
import gen_tools3  # 依次执行 gen_tools -> gen_tools2 -> gen_tools3 的 add
import gen_tools as T
import pagegen as G

add = T.add

# ============ 15. random 随机数与抽签 ============
add(
    path="tools/random.html",
    title="随机数与抽签工具 · 在线工具 | 苦海工具箱",
    desc="生成指定范围的随机整数，或从候选名单里不放回抽取。纯本地运行，附抽签用法与常见问题。",
    tag="实用工具 · 本地运行",
    h1="随机数与抽签",
    lead="生成随机整数，或从名单里随机抽人——点名、抽奖、分组都能用。",
    tool_html="""      <h2>随机数</h2>
      <div class="sp-row">
        <label>最小值<input class="sp-input" id="min" type="number" value="1"></label>
        <label>最大值<input class="sp-input" id="max" type="number" value="100"></label>
        <label>数量<input class="sp-input" id="count" type="number" value="1"></label>
        <button class="sp-btn" type="button" id="roll">生成随机数</button>
      </div>
      <h2>名单抽签</h2>
      <label class="sp-label" for="list">候选项（每行一项）</label>
      <textarea class="sp-area" id="list" spellcheck="false" style="min-height:100px" placeholder="每行一项，供抽签使用…"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="draw">随机抽签</button></div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:100px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "随机数是很多小场景的刚需：课堂点名、活动抽奖、随机分组、抽签决定顺序。这个工具提供两种用法。一种是生成指定范围内的随机整数，填好最小值和最大值，一次可以出好几个；另一种是从你粘贴的名单里随机抽取，抽中后不会重复，适合不放回的点名。",
        "名单抽签把每行当作一个候选项，抽取数量由上面的「数量」决定，但最多不超过名单人数。抽取过程先把名单复制一份再随机取，不会改动你填的原始名单，抽完可以再点一次重新抽。",
        "所有随机都在浏览器本地用 Math.random 完成，不上传名单，适合非正式的趣味场景。如果是需要公平可验证、不能被质疑的正式抽奖，请用专门的、可公开审计的抽奖方案，不要依赖这里的本地随机数。",
    ],
    faq=[
        ("抽签会抽到同一个人两次吗？", "不会。名单抽签采用不放回方式，抽中一项就从临时名单里移除，同一轮里每个人最多被抽中一次。"),
        ("随机数是真随机吗？", "用的是浏览器的 Math.random，属于伪随机，日常点名抽奖够用，但不适合密码学或需要公平审计的正式抽奖。"),
        ("名单会被保存或上传吗？", "不会。名单只存在于当前页面内存里，刷新即清空，也不发往任何服务器。"),
        ("能一次抽多个人吗？", "可以。上面的「数量」填几就抽几个，最多等于名单人数；抽完的结果会逐行显示在结果框。"),
    ],
    script="""  function roll() {
    var a=Number($('min').value), b=Number($('max').value), n=Math.max(1, Number($('count').value)||1);
    if (Number.isNaN(a)||Number.isNaN(b)||a>b) return say('范围不合法', true);
    var res=[]; for (var i=0;i<n;i++) res.push(String(Math.floor(Math.random()*(b-a+1))+a));
    $('out').value=res.join(', '); say('生成 '+n+' 个随机整数');
  }
  function draw() {
    var items=$('list').value.split('\\n').map(function(x){return x.trim();}).filter(Boolean);
    if (!items.length) return say('先在列表里填候选项', true);
    var n=Math.max(1, Math.min(Number($('count').value)||1, items.length));
    var pool=items.slice(), res=[];
    for (var i=0;i<n&&pool.length;i++){ var idx=Math.floor(Math.random()*pool.length); res.push(pool.splice(idx,1)[0]); }
    $('out').value=res.join('\\n'); say('抽中 '+res.length+' 项');
  }
  $('roll').addEventListener('click', roll);
  $('draw').addEventListener('click', draw);
  $('copy').addEventListener('click', function(){ cp($('out').value); });""",
)

# ============ 16. markdown 预览 ============
add(
    path="tools/markdown.html",
    title="Markdown 预览工具 · 在线工具 | 苦海工具箱",
    desc="把 Markdown 文本实时渲染成可读预览，支持标题、加粗、行内代码和列表。纯本地运行，内容不上传。",
    tag="写作辅助 · 本地运行",
    h1="Markdown 预览",
    lead="左边写 Markdown，右边即时看到排版效果，发文档前先预览一眼。",
    tool_html="""      <h2>Markdown 编辑与预览</h2>
      <div class="sp-two">
        <div><label class="sp-label" for="src">Markdown 原文</label><textarea class="sp-area" id="src" spellcheck="false" style="min-height:240px"># 一级标题
**加粗** 与 `行内代码`

- 列表项一
- 列表项二

这是一个普通段落。</textarea></div>
        <div><label class="sp-label">预览</label><div class="sp-out sp-md" id="preview" style="white-space:normal;min-height:240px"></div></div>
      </div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "Markdown 用简单的符号表达排版：井号是标题，两个星号包住文字是加粗，反引号包住是行内代码，短横线开头是列表。写文档、发帖子、提 issue 时很常见，但符号写对了没有、最终显示成什么样，常常要发出来才知道。这个工具让你在发布前先预览。",
        "左侧输入原文，右侧即时渲染，支持多级标题、加粗、行内代码和无序列表。渲染前会先把特殊字符转义，所以原文里的尖括号不会被当成标签执行，用来预览包含代码的片段也安全。改动会实时反映在预览区，不用点按钮。",
        "这里实现的是一小套常用语法，不是完整的 Markdown 解析器。表格、链接图片、引用块等更高级的语法不会渲染，会按普通段落显示。需要完整功能时请用专门的 Markdown 编辑器。所有处理在本地完成，内容不上传。",
    ],
    faq=[
        ("支持哪些语法？", "支持多级标题（#）、加粗（**文字**）、行内代码（`代码`）和无序列表（- 或 *）。表格、图片等高级语法不在支持范围。"),
        ("为什么表格没渲染成表格？", "这是精简预览，只覆盖最常用的一小组语法。表格会按普通文本显示，需要完整渲染请用专业 Markdown 工具。"),
        ("预览里的代码会执行吗？", "不会。渲染前先转义了尖括号，原文里的标签只会作为文字显示，不会运行，预览不受影响。"),
        ("内容会上传吗？", "不会，纯本地渲染。"),
    ],
    script="""  var src=$('src'), preview=$('preview');
  function inline(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>'); }
  function render() {
    var lines=src.value.split('\\n'), html=[], inList=false;
    function closeList(){ if(inList){ html.push('</ul>'); inList=false; } }
    lines.forEach(function(line){
      var h=line.match(/^(#{1,6})\\s+(.+)$/);
      if(h){ closeList(); var lv=Math.min(h[1].length,6); html.push('<h'+lv+'>'+inline(h[2])+'</h'+lv+'>'); return; }
      var li=line.match(/^\\s*[-*+]\\s+(.+)$/);
      if(li){ if(!inList){ html.push('<ul>'); inList=true; } html.push('<li>'+inline(li[1])+'</li>'); return; }
      closeList(); if(!line.trim()) return; html.push('<p>'+inline(line)+'</p>');
    });
    closeList(); preview.innerHTML=html.join(''); say('预览已更新');
  }
  src.addEventListener('input', render);
  render();""",
)

# ============ 17. text-diff 文本逐行对比 ============
add(
    path="tools/text-diff.html",
    title="文本逐行对比工具 · 在线工具 | 苦海工具箱",
    desc="对比两份文本，逐行列出新增、移除和相同的行数，并展示差异内容。纯本地运行，内容不上传。",
    tag="文本处理 · 本地运行",
    h1="文本逐行对比",
    lead="把新旧两版文本放进来，快速看出多了哪些行、少了哪些行。",
    tool_html="""      <h2>逐行对比</h2>
      <div class="sp-two">
        <div><label class="sp-label" for="oldT">旧文本（每行一句）</label><textarea class="sp-area" id="oldT" spellcheck="false" style="min-height:160px"></textarea></div>
        <div><label class="sp-label" for="newT">新文本（每行一句）</label><textarea class="sp-area" id="newT" spellcheck="false" style="min-height:160px"></textarea></div>
      </div>
      <div class="sp-btns"><button class="sp-btn" type="button" id="run">开始对比</button></div>
      <div class="sp-out" id="out" style="margin-top:12px">填入两段文本后点开始对比</div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "核对两份名单、比较配置改动、检查文案修订时，一眼扫过去很容易漏掉细微差别。这个工具按行对比两段文本：先去掉空行并忽略每行首尾空格，再统计新增了多少行、移除了多少行、有多少行两边都有，最后把具体差异列出来。",
        "它的比较单位是「整行内容」，所以最适合一行一句或一行一条的场景，例如名单、配置、清单。行内某个字改了，会被算作删了一行旧内容、加了一行新内容，而不是标出字符级的差异。表格和代码请用专门的 diff 工具。",
        "结果与差异展示最多列出前 20 条，避免超长文本刷屏，但统计数字是完整的。所有对比都在浏览器本地完成，两段文本不上传，拿来核对内部名单或配置也放心。",
    ],
    faq=[
        ("是按字符还是按行对比？", "按整行对比。某一行里改了一个字，会被当成移除旧行、新增新行。需要字符级差异请用专业 diff 工具。"),
        ("空行和行尾空格会影响结果吗？", "不会。工具会过滤空行并去掉每行首尾空格再比较，只关注有内容的行。"),
        ("为什么只列出 20 条差异？", "为了不让页面被超长结果刷爆。统计的新增、移除、相同行数是完整的，只是明细展示前 20 条。"),
        ("文本会上传吗？", "不会，纯本地对比。"),
    ],
    script="""  function run() {
    var a=$('oldT').value.split('\\n').map(function(x){return x.trim();}).filter(Boolean);
    var b=$('newT').value.split('\\n').map(function(x){return x.trim();}).filter(Boolean);
    var as=new Set(a), bs=new Set(b);
    var added=b.filter(function(x){return !as.has(x);});
    var removed=a.filter(function(x){return !bs.has(x);});
    var common=a.filter(function(x){return bs.has(x);}).length;
    var html='<div class="sp-hit">➕ 新增 '+added.length+' 行</div><div class="sp-hit">➖ 移除 '+removed.length+' 行</div><div class="sp-hit">✅ 共同 '+common+' 行</div>';
    added.slice(0,20).forEach(function(x){ html+='<div class="sp-hit">＋ '+x+'</div>'; });
    removed.slice(0,20).forEach(function(x){ html+='<div class="sp-hit">－ '+x+'</div>'; });
    $('out').innerHTML=html; say('对比完成');
  }
  $('run').addEventListener('click', run);""",
)

# ============ 18. gradient 渐变配色 ============
add(
    path="tools/gradient.html",
    title="CSS 渐变生成器 · 在线工具 | 苦海工具箱",
    desc="选两个颜色和角度，实时预览线性渐变并生成可直接复制的 CSS background 代码。纯本地运行。",
    tag="设计辅助 · 本地运行",
    h1="渐变配色生成",
    lead="挑两个颜色和角度，实时看渐变效果，复制生成的 CSS 就能用。",
    tool_html="""      <h2>渐变生成</h2>
      <div class="sp-row">
        <label>起始色<input class="sp-input" id="c1" type="color" value="#3b82f6"></label>
        <label>结束色<input class="sp-input" id="c2" type="color" value="#1e3a8a"></label>
        <label>角度<input class="sp-input" id="angle" type="number" value="135"></label>
      </div>
      <div class="sp-demo" id="demo" style="height:120px;margin-top:12px"></div>
      <label class="sp-label" for="out">CSS 代码</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:70px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制代码</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "渐变背景是网页里最常见的装饰之一，但手写 linear-gradient 要反复调颜色和角度才满意。这个工具把过程变简单：用取色器选起始色和结束色，填一个角度，页面实时显示渐变效果，同时生成可以直接粘贴进 CSS 的代码。",
        "角度决定渐变方向，0 度是从下往上，90 度是从左往右，135 度是常见的从左上到右下。取值可以是 0 到 360 的任意整数，填好或改动时预览会立刻更新。生成的代码是标准的 background 声明，复制到你的样式表里即可。",
        "这里做的是最基础的两色线性渐变，适合按钮、横幅、卡片背景等常见场景。多断点、径向渐变、锥形渐变等更复杂效果请在设计师工具或完整 CSS 生成器里完成。所有操作在本地进行，颜色值不上传。",
    ],
    faq=[
        ("角度分别对应什么方向？", "0 度向上，90 度向右，180 度向下，270 度向左，135 度是从左上到右下。数值按顺时针增加。"),
        ("生成的代码怎么用？", "把结果框里那行 background 声明复制到你的 CSS 里对应选择器下即可，例如 .banner { background: linear-gradient(...); }。"),
        ("支持三个以上的颜色吗？", "这个工具只做两色渐变。多断点渐变需要在 CSS 里手动加更多颜色停靠点，或用功能更全的生成器。"),
        ("颜色会上传吗？", "不会，纯本地生成。"),
    ],
    script="""  function run() {
    var a=Number($('angle').value)||135;
    var css='linear-gradient('+a+'deg, '+$('c1').value+', '+$('c2').value+')';
    $('demo').style.background=css; $('out').value='background: '+css+';';
    say('渐变已生成');
  }
  ['c1','c2','angle'].forEach(function(id){ $(id).addEventListener('input', run); });
  $('copy').addEventListener('click', function(){ cp($('out').value); });
  run();""",
)

# ============ 统一渲染入口 ============
if __name__ == "__main__":
    import sys
    outdir = G.FRONTEND
    print("工具页总数:", len(T.PAGES))
    for p in T.PAGES:
        dest = G.write(p)
        print("  生成", dest.relative_to(outdir))
