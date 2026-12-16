#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gen-tools3.py — 工具页第 11-14 个，追加后由 gen-all.py 统一渲染。"""
import gen_tools as T
import gen_tools2  # 依次触发第 7-10 个 add

add = T.add

# ============ 11. contrast 对比度检查 ============
add(
    path="tools/contrast.html",
    title="颜色对比度检查（WCAG）· 在线工具 | 苦海工具箱",
    desc="按 WCAG 标准计算前景色与背景色的对比度，判断是否符合 AAA/AA 正文与大字要求。纯本地运行。",
    tag="设计辅助 · 本地运行",
    h1="对比度检查",
    lead="输入文字色和背景色，算出对比度并按 WCAG 标准判断可读性是否达标。",
    tool_html="""      <h2>对比度检查</h2>
      <div class="sp-row">
        <label>文字色<input class="sp-input" id="a" value="#1c2b3a" spellcheck="false"></label>
        <label>取色<input class="sp-input" id="pa" type="color" value="#1c2b3a"></label>
      </div>
      <div class="sp-row" style="margin-top:10px">
        <label>背景色<input class="sp-input" id="b" value="#fbf7ee" spellcheck="false"></label>
        <label>取色<input class="sp-input" id="pb" type="color" value="#fbf7ee"></label>
      </div>
      <div class="sp-demo" id="demo" style="background:#fbf7ee;color:#1c2b3a">正文示例 Aa 一 二 三</div>
      <div class="sp-out" id="out">输入颜色后显示结果</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="swap">对调两色</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "文字和背景的对比度直接决定内容能不能看清。WCAG 无障碍标准给出了明确阈值：普通正文至少 4.5:1，大字至少 3:1，最高级别的 AAA 正文要求 7:1。做网站配色时随手验一下，能避免浅灰字配白底这类看起来精致、读起来费劲的问题。",
        "这个工具按 WCAG 的相对亮度公式计算两种颜色的对比度，并逐条列出是否达到 AAA 正文、AA 正文和 AA 大字三档要求，还会用你给的颜色实时渲染一段示例文字。深底浅字和浅底深字都支持，点「对调两色」可以快速比较两种搭配。",
        "对比度只是可读性的一个维度，字号、字重、字体和背景图案同样有影响。达到 AA 是多数网站的基本目标，正文建议尽量向 AA 甚至 AAA 靠拢。所有计算在本地完成，不上传颜色，配色稿可以放心地在这里反复试。",
    ],
    faq=[
        ("4.5:1 和 3:1 分别是什么要求？", "WCAG AA 要求普通正文对比度至少 4.5:1，大号文字（约 18pt 或 14pt 粗体）至少 3:1。AAA 正文则要求 7:1。"),
        ("对比度怎么算出来的？", "先按 sRGB 换算每种颜色的相对亮度，再用（较亮值+0.05）除以（较暗值+0.05），得到 1:1 到 21:1 之间的比值。"),
        ("达标的颜色就一定好看吗？", "不一定。达标只说明可读性过关，美观还要看整体配色、层次的协调，工具帮你守住底线，审美仍需自己判断。"),
        ("颜色会上传吗？", "不会，纯本地计算。"),
    ],
    script="""  var a=$('a'), b=$('b'), pa=$('pa'), pb=$('pb'), demo=$('demo');
  function run() {
    var ca = hexToRgb(a.value), cb = hexToRgb(b.value);
    if (!ca || !cb) { $('out').textContent=''; return say('两边都要合法的 HEX', true); }
    var l1 = relLum(ca), l2 = relLum(cb);
    var ratio = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
    demo.style.background = rgbToHex(cb); demo.style.color = rgbToHex(ca);
    var rows = [ ['AAA 正文', ratio>=7, 7], ['AA 正文', ratio>=4.5, 4.5], ['AA 大字', ratio>=3, 3] ];
    var html = '<div class="sp-hit">对比度 ' + ratio.toFixed(2) + ' : 1</div>';
    rows.forEach(function(r){ html += '<div class="sp-hit">' + (r[1]?'✅ ':'❌ ') + r[0] + '（需 ≥ ' + r[2] + '）</div>'; });
    $('out').innerHTML = html;
    say(ratio>=7?'很稳，小字也清楚':ratio>=4.5?'正常可读，适合正文':ratio>=3?'只适合大字号':'偏糊，建议换色', ratio<3);
  }
  [a,b].forEach(function(x){ x.addEventListener('input', run); });
  pa.addEventListener('input', function(){ a.value=pa.value; run(); });
  pb.addEventListener('input', function(){ b.value=pb.value; run(); });
  $('swap').addEventListener('click', function(){ var t=a.value; a.value=b.value; b.value=t; pa.value=a.value; pb.value=b.value; run(); });
  run();""",
)

# ============ 12. html-entity HTML 实体转义 ============
add(
    path="tools/html-entity.html",
    title="HTML 实体转义工具 · 在线工具 | 苦海工具箱",
    desc="把特殊字符转成 HTML 实体，或把实体还原成字符，防止尖括号和引号被当成标签解析。纯本地运行。",
    tag="开发工具 · 本地运行",
    h1="HTML 实体转义",
    lead="转义 < > & \" ' 等字符，或在实体和字符之间来回转换。",
    tool_html="""      <h2>实体转义</h2>
      <label class="sp-label" for="src">原文 / 实体串</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:110px" placeholder="粘贴文本或 HTML 片段…"></textarea>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="esc">转义为实体</button>
        <button class="sp-btn ghost" type="button" id="unesc">还原实体</button>
      </div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:110px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "在网页里直接写小于号和引号，浏览器会把它们当成标签或属性的一部分，导致内容显示错乱甚至被注入脚本。HTML 实体转义把这些字符换成以 & 开头的写法，例如小于号变成 &lt;，这样它们就会作为普通文字显示出来。写代码示例、展示用户提交内容时经常需要。",
        "这个工具转义五个最容易出问题的字符：&、小于号、大于号、双引号和单引号。「还原实体」做相反的事，把 &lt; 之类的写法变回原来的字符，方便你检查一段转义过的文本到底是什么内容。",
        "在程序里处理用户输入时，正确做法通常是用语言或框架提供的转义函数，而不是只替换这五个字符。这个工具适合临时查看和转换小段文本。所有处理都在浏览器本地完成，内容不上传，处理含敏感信息的片段也不用担心外泄。",
    ],
    faq=[
        ("为什么要转义 & 号？", "因为 & 是实体的起始符。如果原文里有 & 又不转义，浏览器可能把它和后面的字符误认成实体，导致显示异常。所以 & 要第一个转义。"),
        ("转义和还原有什么区别？", "转义把特殊字符变成实体写法用于安全地显示；还原把实体变回字符，用来查看转义前的内容。两者方向相反。"),
        ("这个能防住所有注入吗？", "不能只靠替换几个字符防注入。真正的安全要用成熟的转义或模板机制，并对不同上下文（HTML、属性、脚本）分别处理。"),
        ("内容会上传吗？", "不会，纯本地处理。"),
    ],
    script="""  var src=$('src'), out=$('out');
  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;'); }
  function unesc(s){ var t=document.createElement('textarea'); t.innerHTML=s; return t.value; }
  $('esc').addEventListener('click', function(){ out.value=esc(src.value); say('已转义'); });
  $('unesc').addEventListener('click', function(){ try { out.value=unesc(src.value); say('已还原'); } catch(e){ say('还原失败', true); } });
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
)

# ============ 13. url-params URL 参数解析 ============
add(
    path="tools/url-params.html",
    title="URL 参数解析工具 · 在线工具 | 苦海工具箱",
    desc="把 URL 里的查询参数拆成键值对，也能把键值列表编码回 query 串。纯本地运行，附用法与常见问题。",
    tag="开发工具 · 本地运行",
    h1="URL 参数解析",
    lead="粘贴一条 URL 或 query 串，立即列出每个参数的名字和值。",
    tool_html="""      <h2>参数解析</h2>
      <label class="sp-label" for="src">URL / 参数（a=1&b=2）</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:90px"></textarea>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="parse">解析参数</button>
        <button class="sp-btn ghost" type="button" id="encode">编码为 query</button>
      </div>
      <label class="sp-label" for="out">结果（每行 key = value）</label>
      <textarea class="sp-area" id="out" spellcheck="false" style="min-height:120px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "调试接口和排查跳转链接时，经常需要看清一条 URL 到底带了哪些参数、每个值是什么。这个工具用浏览器标准的 URLSearchParams 解析查询串，自动帮你去掉问号前面的路径和井号后面的片段，把参数逐行列成 key = value 的形式。",
        "它还能做相反的操作：在结果框里按每行一个 key = value 编辑好，点「编码为 query」就会拼成规范的查询串，空格和特殊字符会按规则编码。重复的参数名以后出现的为准，这是 URLSearchParams 的默认行为，多数场景符合预期。",
        "解析和编码都在本地完成，不上传链接。粘贴带 token 或会话标识的 URL 时要留意，虽然内容不外传，但别把结果误发到聊天或文档里。处理完建议清空输入框，避免敏感参数留在浏览器当前页面。",
    ],
    faq=[
        ("中文参数值会乱码吗？", "不会。URLSearchParams 按 UTF-8 处理，解析时自动解码，编码时自动转码，中文和 emoji 都能正确往返。"),
        ("重复的参数怎么处理？", "同名参数取最后一个值。这是 URLSearchParams 的标准行为；如果你需要保留所有同名值，得用专门的遍历逻辑。"),
        ("为什么只显示 key = value 而不是原始串？", "目的是让你看清每个参数的含义。「编码为 query」会把编辑后的列表拼回标准查询串。"),
        ("链接会上传吗？", "不会，纯本地解析。"),
    ],
    script="""  var src=$('src'), out=$('out');
  function parse() {
    var q = src.value.trim(), i = q.indexOf('?');
    if (i >= 0) q = q.slice(i + 1);
    var h = q.indexOf('#'); if (h >= 0) q = q.slice(0, h);
    if (!q) { out.value=''; return say('没有参数'); }
    var sp = new URLSearchParams(q), lines = [];
    sp.forEach(function(v,k){ lines.push(k + ' = ' + v); });
    out.value = lines.join('\\n'); say('解析出 ' + Array.from(sp.keys()).length + ' 个参数');
  }
  function encode() {
    var sp = new URLSearchParams();
    out.value.split('\\n').forEach(function(line){ var i=line.indexOf('='); if (i>0) sp.set(line.slice(0,i).trim(), line.slice(i+1).trim()); });
    out.value = sp.toString(); say('已编码为 query 串');
  }
  $('parse').addEventListener('click', parse);
  $('encode').addEventListener('click', encode);
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
)

# ============ 14. base-convert 进制转换 ============
add(
    path="tools/base-convert.html",
    title="进制转换工具（二/八/十/十六进制）· 在线工具 | 苦海工具箱",
    desc="把一个非负整数转换成二进制、八进制、十进制和十六进制四种写法。纯本地运行，附进制转换常见问题。",
    tag="开发工具 · 本地运行",
    h1="进制转换",
    lead="输入一个十进制整数，一次看到它在二进制、八进制、十六进制下的写法。",
    tool_html="""      <h2>进制转换</h2>
      <label class="sp-label" for="dec">十进制非负整数</label>
      <input class="sp-input" id="dec" value="1024" spellcheck="false">
      <div class="sp-out" id="out" style="margin-top:12px">输入数字后显示结果</div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "计算机底层用二进制，程序员写颜色和权限时常用十六进制，Unix 文件权限用八进制。同一个数字换几种进制写出来，是排查位运算、读掩码和理解权限标记时的基本操作。这个工具输入一个十进制非负整数，同时给出二、八、十、十六进制四种表示。",
        "例如十进制 1024 转成二进制是 10000000000，十六进制是 400。十六进制用 A 到 F 表示 10 到 15，并统一转成大写显示，方便和文档里的写法对照。输入时只接受非负整数，小数和负数会给出提示，因为本工具只处理整数转换。",
        "要注意 JavaScript 的数字精度：超过 2 的 53 次方后整数可能不再精确，超大整数请用专门的任意精度工具。所有换算都在浏览器本地完成，输入内容不上传，拿来算权限位或掩码都很方便。",
    ],
    faq=[
        ("十六进制的 A-F 表示什么？", "表示 10 到 15。因为十进制单个符号只到 9，十六进制借用字母 A=10、B=11 一直到 F=15。"),
        ("为什么只接受非负整数？", "本工具面向位运算和权限掩码这类场景，都是非负整数。小数和负数的进制表示规则更复杂，这里不做。"),
        ("大数字算得准吗？", "JavaScript 能精确表示到 2 的 53 次方。更大的数会有精度损失，请用支持任意精度的工具处理。"),
        ("数字会上传吗？", "不会，纯本地换算。"),
    ],
    script="""  var dec=$('dec');
  function run() {
    var n = Number(dec.value.trim());
    if (!Number.isInteger(n) || n < 0) { $('out').textContent=''; return say('请输入非负整数', true); }
    $('out').innerHTML = '<div class="sp-hit">二进制：' + n.toString(2) + '</div>'
      + '<div class="sp-hit">八进制：' + n.toString(8) + '</div>'
      + '<div class="sp-hit">十进制：' + n.toString(10) + '</div>'
      + '<div class="sp-hit">十六进制：' + n.toString(16).toUpperCase() + '</div>';
    say('已转换');
  }
  dec.addEventListener('input', run);
  run();""",
)

if __name__ == "__main__":
    print("part3 added, total:", len(T.PAGES))
