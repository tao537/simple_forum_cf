#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen-tools.py — 生成 18 个工具独立页（json 已单独存在，不重做）
每页功能从 tools.js 等价移植为纯本地 JS，不调 /api/*，不上传。
"""
import pagegen as G

# 公共 JS 助手由 pagegen.COMMON_JS 统一注入，这里只放页面数据。
PAGES = []

def add(**kw):
    PAGES.append(kw)

# ============ 1. 文本统计与清洗 /tools/text ============
add(
    path="tools/text.html",
    title="文本统计与清洗 · 在线工具 | 苦海工具箱",
    desc="统计文本字符数、行数，一键去重行、删空行、排序、清理首尾空格。纯本地运行，内容不上传，附用法说明与常见问题。",
    tag="文本处理 · 本地运行",
    h1="文本统计与清洗",
    lead="粘贴一段文本，实时看到字符与行数统计，并能一键去掉重复行、空行、排序或清理空格。",
    tool_html="""      <h2>文本清洗台</h2>
      <label class="sp-label" for="src">原文</label>
      <textarea class="sp-area" id="src" spellcheck="false" placeholder="把文本粘进来…"></textarea>
      <div class="sp-stat" id="stat">0 字符（不含空白 0） · 0 行（非空 0）</div>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="dedup">去重行</button>
        <button class="sp-btn ghost" type="button" id="noempty">去空行</button>
        <button class="sp-btn ghost" type="button" id="asc">升序排序</button>
        <button class="sp-btn ghost" type="button" id="desc">降序排序</button>
        <button class="sp-btn ghost" type="button" id="trim">清理首尾空格</button>
      </div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "整理名单、日志或接口返回的一长串文本时，最费时的往往不是内容本身，而是那些重复的空行、混乱的顺序和看不清的字数。这个工具把最常见的几步清洗动作放在一页里：粘贴文本后，字符数、行数和不含空白的字符数会实时更新，你马上知道手里这段文字有多少内容。",
        "「去重行」会删除内容完全相同的行，只保留第一次出现的那一行；「去空行」删掉所有空白行；升序和降序按中文拼音顺序排列，适合给名单排序；「清理首尾空格」则把每一行两端的空白去掉，中间不受影响。这些操作都只改文本，不联网、不保存。",
        "需要提醒的是，清洗直接改写在输入框里，操作前如果想保留原文，可以先复制到别处。所有处理都在浏览器本地完成，不会把内容发到任何服务器，处理敏感名单时也能放心使用。",
    ],
    faq=[
        ("字符数为什么分「含空白」和「不含空白」？", "含空白统计所有字符，包括空格、换行和制表符；不含空白把这两类都去掉，更接近「实际字数」，写文案时限字数通常看这个。"),
        ("去重的判断标准是什么？", "按整行内容完全一致判断，两个只是空格数量不同的行不算重复。想先统一格式，可点「清理首尾空格」再去重。"),
        ("排序按什么规则？", "按中文拼音（localeCompare 中文规则）排列，英文按字典序。数字会当作文本处理，所以 10 可能排在 2 前面，这是文本排序的正常现象。"),
        ("内容会被上传吗？", "不会。这是纯静态页面，全部计算在浏览器内完成，刷新或关闭页面内容就没了。"),
    ],
    script="""  var src = $('src'), stat = $('stat');
  function recount() {
    var s = src.value, noSpace = s.replace(/\\s/g, '').length;
    var lines = s ? s.split('\\n') : [], nonEmpty = lines.filter(function(l){ return l.trim(); }).length;
    stat.textContent = s.length + ' 字符（不含空白 ' + noSpace + '） · ' + lines.length + ' 行（非空 ' + nonEmpty + '）';
  }
  function apply(label, fn) { src.value = fn(src.value.split('\\n')).join('\\n'); recount(); say(label); }
  src.addEventListener('input', recount);
  $('dedup').addEventListener('click', function(){ apply('已去掉重复行', function(ls){ return Array.from(new Set(ls)); }); });
  $('noempty').addEventListener('click', function(){ apply('已删除空行', function(ls){ return ls.filter(function(l){ return l.trim(); }); }); });
  $('asc').addEventListener('click', function(){ apply('已按升序排序', function(ls){ return ls.slice().sort(function(a,b){ return a.localeCompare(b,'zh'); }); }); });
  $('desc').addEventListener('click', function(){ apply('已按降序排序', function(ls){ return ls.slice().sort(function(a,b){ return b.localeCompare(a,'zh'); }); }); });
  $('trim').addEventListener('click', function(){ apply('已清理每行首尾空格', function(ls){ return ls.map(function(l){ return l.trim(); }); }); });
  recount();""",
)

# ============ 2. case 大小写与命名转换 ============
def _case_script():
    return r"""
  var src = $('src'), out = $('out');
  function words(s) {
    return s.replace(/[\-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').split(/\s+/).filter(Boolean);
  }
  function run(label, fn) { out.value = fn(src.value); say(label); }
  $('upper').addEventListener('click', function(){ run('已转大写', function(s){ return s.toUpperCase(); }); });
  $('lower').addEventListener('click', function(){ run('已转小写', function(s){ return s.toLowerCase(); }); });
  $('title').addEventListener('click', function(){ run('已转标题式', function(s){ return s.replace(/\b\w/g, function(c){ return c.toUpperCase(); }); }); });
  $('camel').addEventListener('click', function(){ run('已转小驼峰', function(s){ var w=words(s); return w.map(function(x,i){ return i===0?x.toLowerCase():x.charAt(0).toUpperCase()+x.slice(1).toLowerCase(); }).join(''); }); });
  $('snake').addEventListener('click', function(){ run('已转下划线', function(s){ return words(s).map(function(x){ return x.toLowerCase(); }).join('_'); }); });
  $('kebab').addEventListener('click', function(){ run('已转短横线', function(s){ return words(s).map(function(x){ return x.toLowerCase(); }).join('-'); }); });
  $('copy').addEventListener('click', function(){ cp(out.value); });
"""

PAGES.append(dict(
    path="tools/case.html",
    title="大小写与命名转换 · 在线工具 | 苦海工具箱",
    desc="在 camelCase、snake_case、kebab-case、全大写、首字母大写之间互转，适合写代码变量与文件名。纯本地运行，内容不上传。",
    tag="文本处理 · 本地运行",
    h1="大小写与命名转换",
    lead="把一句普通文字转成代码里常用的命名格式：驼峰、下划线、短横线，或切换大小写。",
    tool_html="""      <h2>命名转换器</h2>
      <label class="sp-label" for="src">原文（例如：user profile name）</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:80px">user profile name</textarea>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="upper">全大写</button>
        <button class="sp-btn ghost" type="button" id="lower">全小写</button>
        <button class="sp-btn ghost" type="button" id="title">首字母大写</button>
        <button class="sp-btn ghost" type="button" id="camel">camelCase</button>
        <button class="sp-btn ghost" type="button" id="snake">snake_case</button>
        <button class="sp-btn ghost" type="button" id="kebab">kebab-case</button>
      </div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:80px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "写代码时经常要在同一个概念的不同命名风格之间来回切：数据库字段用下划线，前端变量用小驼峰，CSS 类名和 URL 用短横线，常量用全大写。手改既慢又容易漏，尤其词一多就出错。这个工具把一段文字拆成词，再按目标风格拼回去。",
        "它先识别空格、短横线、下划线和大小写的边界。例如 userProfileName 会被拆成 user / profile / name 三个词，然后按需拼成 user_profile_name 或 user-profile-name。全大写、全小写、首字母大写这三种模式则不拆词，直接对整个字符串变换。",
        "转换完全在本地进行，不上传内容。对中文来说，命名转换主要针对英文标识符；如果原文含中文，大小写变换对中文无效，但分词与拼接仍可正常工作。生成结果后建议扫一眼，确认简写和专有名词是否符合你的项目约定。",
    ],
    faq=[
        ("camelCase 和 PascalCase 有什么区别？", "小驼峰首字母小写（userName），大驼峰首字母大写（UserName）。本工具的「camelCase」是小驼峰，需要大驼峰时可在结果基础上把首字母手动大写。"),
        ("为什么 myURL 拆词结果不理想？", "连续大写缩写是命名转换的通病。myURL 可能拆成 my / U / R / L。遇到缩写较多的词，建议先在原文里用空格分开再转换。"),
        ("中文能转换吗？", "大小写对中文没有意义，但分词和用下划线、短横线拼接仍可用。这个工具主要面向英文标识符。"),
        ("内容会被保存吗？", "不会，全部在浏览器内完成，刷新页面即清空。"),
    ],
    script="""  var src = $('src'), out = $('out');
  function words(s) { return s.replace(/[\\-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').split(/\\s+/).filter(Boolean); }
  function run(label, fn) { out.value = fn(src.value); say(label); }
  $('upper').addEventListener('click', function(){ run('已转大写', function(s){ return s.toUpperCase(); }); });
  $('lower').addEventListener('click', function(){ run('已转小写', function(s){ return s.toLowerCase(); }); });
  $('title').addEventListener('click', function(){ run('已转标题式', function(s){ return s.replace(/\\b\\w/g, function(c){ return c.toUpperCase(); }); }); });
  $('camel').addEventListener('click', function(){ run('已转小驼峰', function(s){ var w=words(s); return w.map(function(x,i){ return i===0?x.toLowerCase():x.charAt(0).toUpperCase()+x.slice(1).toLowerCase(); }).join(''); }); });
  $('snake').addEventListener('click', function(){ run('已转下划线', function(s){ return words(s).map(function(x){ return x.toLowerCase(); }).join('_'); }); });
  $('kebab').addEventListener('click', function(){ run('已转短横线', function(s){ return words(s).map(function(x){ return x.toLowerCase(); }).join('-'); }); });
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
))

# ============ 3. regex 正则测试 ============
PAGES.append(dict(
    path="tools/regex.html",
    title="正则表达式测试器 · 在线工具 | 苦海工具箱",
    desc="在线测试正则表达式，支持 g/i/m 旗标、捕获组、逐条列出命中位置与分组。纯本地运行，附正则用法与常见问题。",
    tag="开发工具 · 本地运行",
    h1="正则表达式测试",
    lead="写下正则和测试文本，即时看到每一处命中、所在位置和捕获组，调试表达式很方便。",
    tool_html="""      <h2>正则测试台</h2>
      <div class="sp-two">
        <div><label class="sp-label" for="pat">正则表达式</label><input class="sp-input" id="pat" placeholder="如 \\d{3,}" spellcheck="false"></div>
        <div><label class="sp-label" for="flags">旗标</label><input class="sp-input" id="flags" value="gi" spellcheck="false"></div>
      </div>
      <label class="sp-label" for="src">测试文本</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:120px"></textarea>
      <div class="sp-btns"><button class="sp-btn" type="button" id="run">执行匹配</button></div>
      <label class="sp-label">命中结果</label>
      <div class="sp-out" id="out">还没有匹配结果</div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "正则表达式写起来快，验证起来却常常让人头疼：到底有没有匹配、匹配了几处、捕获组取到的是不是想要的内容。这个测试器把这些问题一次性回答清楚。左边填表达式和旗标，下面放测试文本，点执行就能逐条看到命中结果。",
        "旗标里 g 表示全局匹配（找出所有命中），i 表示忽略大小写，m 表示多行模式。带上 g 时，工具会列出每一处命中的起始位置、匹配到的文本，以及各个捕获组；不带 g 时只匹配第一处。结果最多列出前 200 条，避免超长文本把页面卡住。",
        "表达式写错时，页面会直接显示错误信息，而不是静默失败，方便你定位少写的括号或非法的量词。所有匹配都在浏览器本地进行，测试文本不会离开你的设备，拿来调试含敏感信息的日志也合适。",
    ],
    faq=[
        ("为什么要加 g 旗标？", "不加 g 只返回第一处匹配；加上 g 才会遍历整段文本，配合 matchAll 列出所有命中。想统计出现次数时一定要带 g。"),
        ("捕获组在哪里看？", "每条命中后面会列出括号捕获到的分组内容，多个分组用斜杠分隔。没写括号时就没有分组。"),
        ("正则报错「Invalid regular expression」怎么办？", "通常是括号没配对、量词写错或反斜杠被转义。这里填写的是表达式本身，\\d 就直接写 \\d，不要额外加引号。"),
        ("测试文本会上传吗？", "不会。匹配在浏览器里完成，页面是纯静态的。"),
    ],
    script="""  var pat=$('pat'), flags=$('flags'), src=$('src'), out=$('out');
  function run() {
    var re;
    try { re = new RegExp(pat.value, flags.value || ''); }
    catch (e) { say('正则写错了：' + e.message, true); return; }
    var text = src.value;
    var hits = re.global ? Array.from(text.matchAll(re)) : null;
    if (!re.global) {
      var m = text.match(re);
      if (!m) { out.textContent = '没有匹配到'; say('没有匹配到', true); return; }
      out.textContent = '命中 1 处：' + m[0];
      say('命中 1 处（去掉 g 旗标只匹配第一个）');
      return;
    }
    if (!hits.length) { out.textContent = '没有匹配到'; say('没有匹配到', true); return; }
    var lines = hits.slice(0, 200).map(function(m, i) {
      var g = m.slice(1).filter(function(x){ return x !== undefined; });
      return '#' + (i+1) + '  位置 ' + m.index + '  「' + m[0] + '」' + (g.length ? '  分组：' + g.join(' / ') : '');
    });
    out.textContent = lines.join('\\n');
    out.style.whiteSpace = 'pre-wrap';
    say('命中 ' + hits.length + ' 处' + (hits.length > 200 ? '（只列出前 200）' : ''));
  }
  $('run').addEventListener('click', run);
  src.addEventListener('input', run);
  pat.addEventListener('input', run);""",
))

# ============ 4. urlcode URL 编解码 ============
PAGES.append(dict(
    path="tools/url-encode.html",
    title="URL 编解码工具 · 在线工具 | 苦海工具箱",
    desc="对 URL 或参数值做 encodeURIComponent / decodeURIComponent 编解码，支持中文。纯本地运行，内容不上传。",
    tag="开发工具 · 本地运行",
    h1="URL 编解码",
    lead="把参数值编码成 URL 安全形式，或把 %xx 编码还原成原文，中文也能正确处理。",
    tool_html="""      <h2>URL 编解码</h2>
      <label class="sp-label" for="src">原文 / 编码串</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:100px" placeholder="粘贴 URL 或参数值…"></textarea>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="enc">URL 编码</button>
        <button class="sp-btn ghost" type="button" id="dec">URL 解码</button>
      </div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:100px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "在 URL 里传参数时，空格、中文、斜杠、& 这些字符不能直接出现，否则会破坏链接结构或被浏览器误解。编码就是把这些字符换成 % 加两位十六进制的形式；解码则反过来，把 %xx 还原成原来的字符。做接口调试、拼接查询串时几乎天天用到。",
        "这里用的是 encodeURIComponent，它会连斜杠、问号、等号一起编码，适合编码单个参数值。如果你要编码整个 URL 而保留结构符号，需要的是 encodeURI，两者用途不同，别混用。解码时如果字符串里有残缺的 %xx，会提示你这段不是合法编码。",
        "编码结果与浏览器语言环境无关，中文会统一按 UTF-8 逐字节编码。所有处理都在本地完成，不会上传内容，把带 token 的回调链接拿来编解码也不用担心外泄。",
        "如果解码后得到的不是原文而是一串乱码，通常说明两端用的字符集不一致：比如对方按 GBK 编码，你这里却按 UTF-8 解码。遇到这种情况，先确认源头使用的字符集，再决定是否换用别的工具处理，别把乱码当成编码错误。",
    ],
    faq=[
        ("encodeURIComponent 和 encodeURI 有什么区别？", "前者连 / ? = & 都编码，适合单个参数值；后者保留这些结构符号，适合编码整条 URL。传参用前者通常更安全。"),
        ("解码为什么报错？", "字符串里有不完整的 %xx（比如单独的 % 或 %G1），就不是合法编码。检查编码串有没有被截断或多复制了字符。"),
        ("加号 + 会被还原成空格吗？", "decodeURIComponent 不会把 + 当空格（那是表单 application/x-www-form-urlencoded 的规则）。如果你需要处理这种场景，先把 + 替换成空格再解码。"),
        ("内容会上传吗？", "不会，纯本地处理。"),
    ],
    script="""  var src=$('src'), out=$('out');
  $('enc').addEventListener('click', function(){ out.value = encodeURIComponent(src.value); say('已编码'); });
  $('dec').addEventListener('click', function(){ try { out.value = decodeURIComponent(src.value); say('已解码'); } catch (e) { say('这段不是合法的 URL 编码（可能有残缺的 %xx）', true); } });
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
))

# ============ 5. base64 ============
PAGES.append(dict(
    path="tools/base64.html",
    title="Base64 编码解码 · 在线工具 | 苦海工具箱",
    desc="文本与 Base64 互转，中文也能正确往返。纯本地运行，不上传内容，附 Base64 用途与常见问题。",
    tag="编码转换 · 本地运行",
    h1="Base64 编码解码",
    lead="把文本编成 Base64，或把 Base64 还原成文本，中文字符往返不乱码。",
    tool_html="""      <h2>Base64 互转</h2>
      <label class="sp-label" for="src">原文 / Base64 串</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:100px"></textarea>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="enc">文本 → Base64</button>
        <button class="sp-btn ghost" type="button" id="dec">Base64 → 文本</button>
      </div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:100px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "Base64 把任意字节数据用 64 个可打印字符表示，常用于在只支持文本的场合携带二进制内容，比如邮件附件、数据 URL、接口里的图片字段。它只是编码，不是加密，任何人都能一眼解回来，千万别拿它保护密码或令牌。",
        "这个工具先把文本按 UTF-8 编成字节，再做 Base64 转换，所以中文、emoji 都能正确往返，不会出现常见工具里那种解码后乱码的情况。解码时会自动忽略空白和换行，方便你直接粘贴长串。",
        "转换全程在浏览器本地完成，内容不上传。需要注意 Base64 编码后体积会增加约三分之一，不适合处理很大的文件；大文件请用专门的工具或直接用二进制传输。",
        "还有一种常见的变体叫 Base64URL，它把标准写法里的加号和斜杠换成短横线和下划线，并去掉末尾的填充等号，以便直接放进 URL 或文件名。如果你的编码结果要在链接里传，可能需要的是这种变体，本工具输出的是标准 Base64，按需手动替换这几个字符即可。",
    ],
    faq=[
        ("Base64 是加密吗？", "不是。它只是把字节换一种表示方式，没有密钥，任何人都能解码。敏感数据请走加密，不要用 Base64 代替。"),
        ("为什么中文解码不乱码？", "编码时先把文本按 UTF-8 转成字节，解码时再按 UTF-8 转回文本，两端一致就不会乱。早期有些工具直接按单字节处理才导致中文乱码。"),
        ("解码提示不合法是怎么回事？", "Base64 只能包含字母、数字、+ / 和填充符 =，长度也有限制。串里混进了别的字符或被截断，就会报不合法。"),
        ("内容会上传吗？", "不会，纯本地处理。"),
    ],
    script="""  var src=$('src'), out=$('out');
  function toB64(s) { var bytes = new TextEncoder().encode(s), bin=''; bytes.forEach(function(b){ bin += String.fromCharCode(b); }); return btoa(bin); }
  function fromB64(s) { var bin = atob(s.replace(/\\s+/g, '')), bytes = Uint8Array.from(bin, function(c){ return c.charCodeAt(0); }); return new TextDecoder().decode(bytes); }
  $('enc').addEventListener('click', function(){ try { out.value = toB64(src.value); say('已编码（中文也能正确往返）'); } catch (e) { say('编码失败：' + e.message, true); } });
  $('dec').addEventListener('click', function(){ try { out.value = fromB64(src.value); say('已解码'); } catch (e) { say('这段不是合法 Base64', true); } });
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
))

# ============ 6. timestamp 时间戳转换 ============
PAGES.append(dict(
    path="tools/timestamp.html",
    title="Unix 时间戳转换 · 在线工具 | 苦海工具箱",
    desc="Unix 时间戳与日期互转，支持秒/毫秒、本地时间与 UTC，显示星期。纯本地运行，附时间戳常见问题。",
    tag="开发工具 · 本地运行",
    h1="时间戳转换",
    lead="把 10 位或 13 位 Unix 时间戳转成可读日期，或把日期转回时间戳。",
    tool_html="""      <h2>时间戳 → 日期</h2>
      <div class="sp-row">
        <label>时间戳<input class="sp-input" id="ts" placeholder="1750000000 或 1750000000000" spellcheck="false"></label>
        <label>单位<select class="sp-input" id="unit"><option value="s">秒</option><option value="ms">毫秒</option></select></label>
        <button class="sp-btn" type="button" id="toHuman">转换</button>
        <button class="sp-btn ghost" type="button" id="now">现在</button>
      </div>
      <div class="sp-out" id="human">填写时间戳后显示结果</div>
      <h2>日期 → 时间戳</h2>
      <div class="sp-row">
        <label>日期时间<input class="sp-input" id="dt" type="datetime-local"></label>
        <button class="sp-btn" type="button" id="toStamp">转换</button>
      </div>
      <div class="sp-out" id="back">选择日期后显示结果</div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "Unix 时间戳是从 1970 年 1 月 1 日零点到某一时刻经过的秒数或毫秒数，接口和数据库里很常见，但它对人不可读。这个工具做两件相反的事：把时间戳翻译成日期时间，以及把日期时间翻译回时间戳。",
        "10 位一般是秒，13 位一般是毫秒，选错单位会把日期算到 1970 年或遥远的未来。转换结果同时给出本地时间和 UTC 时间，并标出星期几，跨时区排查问题时很有用。反向转换按你设备的本地时区计算，和输出保持一致。",
        "「现在」按钮会填入当前毫秒时间戳。所有计算都在浏览器本地完成，不依赖服务器时间，也不联网，结果只反映你设备的时钟和时区设置。",
        "排查日志时常见的情况是：接口返回的时间戳看着不对，其实是单位理解错了。把 13 位毫秒值当秒处理，会得到一个 1970 年的日期；把 10 位秒值当毫秒，则会算到几万年以后。先用本工具确认单位，再去找其他原因，往往能省下不少时间。",
    ],
    faq=[
        ("10 位和 13 位时间戳怎么区分？", "10 位通常是秒，13 位通常是毫秒。如果不确定，先按秒试，日期明显不对（比如落在 1970 年）再切成毫秒。"),
        ("本地时间和 UTC 为什么不一样？", "UTC 是全球统一时间，本地时间按你设备的时区偏移换算。interface 里两个都显示，便于跨时区对齐。"),
        ("反向转换按哪个时区？", "按你设备当前时区把「日期时间」理解成本地时间，再换算成时间戳。换台不同时区的设备结果会不同。"),
        ("支持负数时间戳吗？", "1970 年以前的时间戳是负数，工具按数字正常处理，只要落在 JavaScript 日期可表示范围内即可。"),
    ],
    script="""  var ts=$('ts'), unit=$('unit'), dt=$('dt');
  var pad=function(n){ return String(n).padStart(2,'0'); };
  function fmt(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); }
  function toHuman() {
    var raw=ts.value.trim(); if(!raw) return;
    var n=Number(raw); if(!Number.isFinite(n)) return say('不是数字', true);
    var ms = (unit.value || 's') === 's' ? n*1000 : n, d = new Date(ms);
    if (isNaN(d.getTime())) return say('超出可表示的日期范围', true);
    $('human').innerHTML = '<div class="sp-hit">本地：'+fmt(d)+'</div><div class="sp-hit">UTC ：'+d.toUTCString()+'</div><div class="sp-hit">星期：'+['周日','周一','周二','周三','周四','周五','周六'][d.getDay()]+'</div>';
    say('已转换');
  }
  function toStamp() {
    if(!dt.value) return;
    var d=new Date(dt.value); if(isNaN(d.getTime())) return say('时间格式不对', true);
    $('back').innerHTML = '<div class="sp-hit">秒  ：'+Math.floor(d.getTime()/1000)+'</div><div class="sp-hit">毫秒：'+d.getTime()+'</div>';
    say('已转换');
  }
  $('toHuman').addEventListener('click', toHuman);
  $('toStamp').addEventListener('click', toStamp);
  $('now').addEventListener('click', function(){ ts.value=String(Date.now()); unit.value='ms'; toHuman(); });""",
))

# 后半部分继续写入（由 gen-tools2.py 追加到 PAGES 后统一输出）
if __name__ == "__main__":
    import sys
    # 允许被 gen-tools2 复用：输出当前 PAGES 数量便于核对
    print("part1 tools:", len(PAGES))
