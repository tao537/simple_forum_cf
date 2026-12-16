#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gen-tools2.py — 工具页第 7-18 个，追加到 gen-tools.PAGES 后统一渲染。"""
import gen_tools as T
import pagegen as G

add = T.add

# ============ 7. hash 文本哈希 ============
add(
    path="tools/hash.html",
    title="文本哈希计算（SHA-256 / SHA-1）· 在线工具 | 苦海工具箱",
    desc="在浏览器里用 Web Crypto 计算文本的 SHA-256 或 SHA-1 摘要，输出十六进制。内容不上传，附哈希用途与常见问题。",
    tag="开发工具 · 本地运行",
    h1="文本哈希计算",
    lead="计算一段文本的 SHA-256 或 SHA-1 摘要，用来核对文件、生成简短指纹。",
    tool_html="""      <h2>哈希计算</h2>
      <label class="sp-label" for="src">原文</label>
      <textarea class="sp-area" id="src" spellcheck="false" style="min-height:100px"></textarea>
      <div class="sp-row">
        <label>算法<select class="sp-input" id="alg"><option value="SHA-256">SHA-256</option><option value="SHA-1">SHA-1</option></select></label>
        <button class="sp-btn" type="button" id="calc">计算</button>
      </div>
      <label class="sp-label" for="out">结果（十六进制）</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:70px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制结果</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "哈希是把任意长度的内容压缩成固定长度摘要的函数，同样的输入永远得到同样的输出，输入哪怕只改一个字，输出也完全不同。SHA-256 是目前最常用的一种，输出 64 位十六进制字符，常用来核对两份内容是否一致、给资源生成指纹或做内容去重。",
        "这个工具用浏览器内置的 Web Crypto 接口计算，不依赖任何第三方库。输入文本后选算法点计算，就能看到十六进制摘要。它适合核对短文本或小段内容；大文件请用系统自带的校验工具，例如 Linux 上的 sha256sum。",
        "要特别说明：哈希是单向的，不能从摘要反推出原文，它不是加密也不是签名。校验下载内容时，务必从可信来源获取官方摘要再对比，别只比对别人给你的摘要和文件，那样自证不了真伪。所有计算在本地完成，内容不上传。",
    ],
    faq=[
        ("SHA-256 和 SHA-1 选哪个？", "日常校验优先 SHA-256。SHA-1 已不再被认为抗碰撞安全，只适合兼容旧系统或校验非安全场景的完整性。"),
        ("哈希能反推出原文吗？", "不能。哈希是单向函数，设计中就不可逆。你只能拿一段文本算出摘要去比对，无法从摘要还原内容。"),
        ("为什么要在 https 下用？", "Web Crypto 的 crypto.subtle 只在安全上下文（https 或 localhost）提供。本站是 https，可正常使用；本地直接开 file:// 可能不可用。"),
        ("同样的文字每次结果一样吗？", "一样。哈希是确定性的，同样的输入和算法永远得到同样的输出，这正是它能用于校验的原因。"),
    ],
    script="""  var src=$('src'), out=$('out'), alg=$('alg');
  $('calc').addEventListener('click', function(){
    var a = alg.value || 'SHA-256';
    if (!window.crypto || !crypto.subtle) return say('当前环境不支持加密接口，请在 https 或 localhost 下打开', true);
    crypto.subtle.digest(a, new TextEncoder().encode(src.value)).then(function(buf){
      out.value = Array.from(new Uint8Array(buf)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
      say(a + ' 计算完成（长度 ' + out.value.length + '）');
    }).catch(function(e){ say('计算失败：' + e.message, true); });
  });
  $('copy').addEventListener('click', function(){ cp(out.value); });""",
)

# ============ 8. password 密码生成器 ============
add(
    path="tools/password.html",
    title="随机密码生成器 · 在线工具 | 苦海工具箱",
    desc="用浏览器加密随机数生成随机密码，可选长度与字符类型，并显示强度估算。纯本地生成，不上传不保存。",
    tag="安全工具 · 本地运行",
    h1="随机密码生成器",
    lead="生成随机且高强度的密码，字符来自浏览器加密随机数，不是 Math.random。",
    tool_html="""      <h2>密码生成</h2>
      <div class="sp-row">
        <label>长度（6-64）<input class="sp-input" id="len" type="number" value="16" min="6" max="64"></label>
      </div>
      <div style="margin:12px 0">
        <label class="sp-check"><input type="checkbox" id="up" checked> 大写 A-Z</label>
        <label class="sp-check"><input type="checkbox" id="lo" checked> 小写 a-z</label>
        <label class="sp-check"><input type="checkbox" id="di" checked> 数字 0-9</label>
        <label class="sp-check"><input type="checkbox" id="sy"> 符号 !@#$</label>
      </div>
      <div class="sp-btns">
        <button class="sp-btn" type="button" id="gen">生成</button>
        <button class="sp-btn ghost" type="button" id="preset">24 位·四类全选</button>
      </div>
      <label class="sp-label" for="out">结果</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:60px"></textarea>
      <div class="sp-stat" id="stat"></div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制密码</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "好密码的第一要求是随机，第二是够长。人脑想出来的「生日加名字」很容易被字典猜中，而真正随机的长密码即使不知道你的任何信息也只能靠穷举。这个工具用浏览器的加密随机数接口生成密码，每一位都从选定字符集里均匀抽取。",
        "你可以选长度和要包含哪些字符类型。只勾大小写和数字时密码读起来稍顺，加上符号强度更高但可能在某些老系统里输不进去，按需选择即可。工具还会按字符集大小和长度估算熵值，给你一个强度参考：位数越多，穷举所需时间越长。",
        "生成的密码只在你的浏览器里出现，不上传也不保存。强烈建议配合密码管理器使用：每个网站生成不同的密码，交给管理器记住，你只需要记一个主密码。切勿把生成的密码长期放在明文笔记或聊天记录里。",
    ],
    faq=[
        ("随机数靠谱吗？", "用的是 crypto.getRandomValues，浏览器提供的加密级随机数，比 Math.random 不可预测得多，适合生成密码和令牌。"),
        ("长度选多少合适？", "一般网站 16 位足够，重要账户建议 20-24 位并加符号。位数每增加一位，穷举难度呈指数上升。"),
        ("强度估算准吗？", "它按字符集合大小乘以长度算理论熵，只作参考。真实安全还取决于网站是否泄露、你有没有重复使用密码等。"),
        ("生成后会被保存吗？", "不会。页面是纯静态的，生成和复制都在本地，刷新即消失。请用密码管理器妥善保存。"),
    ],
    script="""  function gen() {
    var pool = '';
    if ($('up').checked) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if ($('lo').checked) pool += 'abcdefghijklmnopqrstuvwxyz';
    if ($('di').checked) pool += '0123456789';
    if ($('sy').checked) pool += '!@#$%^&*()-_=+[]{};:,.?';
    if (!pool) return say('至少选一类字符', true);
    var n = Math.max(6, Math.min(64, Number($('len').value) || 16));
    if (!window.crypto || !crypto.getRandomValues) return say('当前环境不支持加密随机数', true);
    var buf = new Uint32Array(n); crypto.getRandomValues(buf);
    $('out').value = Array.from(buf).map(function(x){ return pool[x % pool.length]; }).join('');
    var bits = n * Math.log2(pool.length);
    var label = bits >= 128 ? '很强' : bits >= 90 ? '强' : bits >= 60 ? '够用' : '偏弱';
    $('stat').textContent = '长度 ' + n + ' · 字符集 ' + pool.length + ' 种 · 约 ' + Math.round(bits) + ' 位熵 · ' + label;
    say('已生成（用浏览器加密随机数）');
  }
  $('gen').addEventListener('click', gen);
  $('preset').addEventListener('click', function(){ $('len').value='24'; $('up').checked=$('lo').checked=$('di').checked=$('sy').checked=true; gen(); });
  $('copy').addEventListener('click', function(){ cp($('out').value); });
  gen();""",
)

# ============ 9. uuid 生成器 ============
add(
    path="tools/uuid.html",
    title="UUID 生成器 · 在线工具 | 苦海工具箱",
    desc="批量生成 UUID v4，每行一条，可指定条数。使用浏览器加密随机数，纯本地生成，不上传。",
    tag="开发工具 · 本地运行",
    h1="UUID 生成器",
    lead="一次生成多条 UUID（通用唯一标识符），适合造测试数据、生成临时 ID。",
    tool_html="""      <h2>UUID 生成</h2>
      <div class="sp-row">
        <label>生成条数（1-100）<input class="sp-input" id="num" type="number" value="5" min="1" max="100"></label>
        <button class="sp-btn" type="button" id="gen">生成</button>
      </div>
      <label class="sp-label" for="out">结果（每行一条）</label>
      <textarea class="sp-area" id="out" spellcheck="false" readonly style="min-height:150px"></textarea>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制全部</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "UUID 是 128 位的通用唯一标识符，通常显示成 8-4-4-4-12 的十六进制分段形式。它的目的是在没有中心分配器的情况下，让不同系统各自生成的 ID 也几乎不会撞车，所以常用于数据库主键、请求追踪号、临时文件名和测试用例。",
        "这里生成的是 v4 版本，也就是基于随机数的 UUID，其中版本号和变体位按规范固定。浏览器支持 crypto.randomUUID 时直接调用它，否则退回到用加密随机数自己拼装，两种方式都符合 v4 格式。一次可生成最多一百条，每行一条，方便复制到表格或脚本里。",
        "生成过程完全在本地完成，不联网、不记录。UUID 的唯一性建立在随机数足够好的前提上，本工具使用浏览器加密随机数，满足日常开发和测试需求；如果你要对安全性要求极高的场景，请评估是否需要在服务端按你的规范生成。",
    ],
    faq=[
        ("UUID 会重复吗？", "v4 基于 122 位随机数，碰撞概率极低，实际使用中可以认为不会重复。但没有绝对的保证，关键系统仍应做唯一性约束。"),
        ("v4 是什么版本？", "UUID 有多个版本，v4 表示用随机数生成。本工具产生的就是 v4，第 13 位固定为 4，符合规范。"),
        ("能生成指定数量的列表吗？", "可以，输入 1-100 之间的条数，点生成即可，结果每行一条，方便复制到表格或代码。"),
        ("内容会上传吗？", "不会，纯本地生成。"),
    ],
    script="""  function gen() {
    var n = Math.max(1, Math.min(100, Number($('num').value) || 1)), list = [];
    for (var i = 0; i < n; i++) {
      if (window.crypto && crypto.randomUUID) list.push(crypto.randomUUID());
      else {
        var b = crypto.getRandomValues(new Uint8Array(16));
        b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
        var h = Array.from(b).map(function(x){ return x.toString(16).padStart(2,'0'); }).join('');
        list.push(h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20));
      }
    }
    $('out').value = list.join('\\n'); say('已生成 ' + n + ' 条');
  }
  $('gen').addEventListener('click', gen);
  $('copy').addEventListener('click', function(){ cp($('out').value); });
  gen();""",
)

# ============ 10. color 颜色转换 ============
add(
    path="tools/color.html",
    title="颜色格式转换 · 在线工具 | 苦海工具箱",
    desc="HEX 与 RGB、RGBa、HSL 互转，显示色块与相对亮度。纯本地运行，附颜色格式说明与常见问题。",
    tag="设计辅助 · 本地运行",
    h1="颜色转换",
    lead="输入一个 HEX 颜色，立即看到 RGB、RGBa、HSL 写法和色块预览。",
    tool_html="""      <h2>颜色转换</h2>
      <div class="sp-row">
        <label>HEX<input class="sp-input" id="hex" value="#26456e" spellcheck="false" placeholder="#rgb 或 #rrggbb"></label>
        <label>取色<input class="sp-input" id="picker" type="color" value="#26456e"></label>
      </div>
      <div class="sp-swatch" id="sw"></div>
      <div class="sp-out" id="out">输入颜色后显示结果</div>
      <div class="sp-btns"><button class="sp-btn ghost" type="button" id="copy">复制 HEX</button></div>
      <div class="sp-msg" id="msg" aria-live="polite"></div>""",
    intro=[
        "同一个颜色在不同场合有不同的写法：设计稿里常用 HEX，程序里常用 RGB，调色和写样式时 HSL 更直观。这个工具输入一个 HEX 值，就把它换算成 RGB、带透明度的 RGBa、HSL，并算出相对亮度，同时用色块显示实际颜色。",
        "HEX 支持三位和六位写法，三位是六位的缩写（如 #abc 等于 #aabbcc）。右侧的取色器可以直接点选颜色，选中后其他数值会同步更新。相对亮度是一个 0 到 1 的数值，用于判断在这个颜色上放深色还是浅色文字更易读。",
        "所有换算都在浏览器本地完成，不上传颜色值。转换结果为标准写法，可直接复制进 CSS 或设计工具。需要注意的是不同显示器色彩有差异，屏幕预览和实际印刷未必完全一致，正式印刷请以专业校色流程为准。",
    ],
    faq=[
        ("三位 HEX 和六位有什么区别？", "三位是六位的缩写，每位重复一次：#abc 等于 #aabbcc。颜色本身没有区别，只是写法长短。"),
        ("HSL 里的 H、S、L 是什么意思？", "分别是色相（0-360 度）、饱和度（百分比）和亮度（百分比）。相比 RGB，HSL 更贴近人对颜色的描述，调深浅和鲜艳度更直观。"),
        ("相对亮度有什么用？", "它按人眼对不同颜色的敏感度加权计算，常用来决定背景上该用黑字还是白字，是对比度和可访问性计算的基础。"),
        ("颜色值会被上传吗？", "不会，纯本地换算。"),
    ],
    script="""  var hex=$('hex'), picker=$('picker'), sw=$('sw'), out=$('out');
  function sync(value) {
    var rgb = hexToRgb(value);
    if (!rgb) { out.textContent=''; sw.style.background='transparent'; return say('HEX 写错了，要 #rgb 或 #rrggbb', true); }
    var h = rgbToHsl(rgb);
    sw.style.background = rgbToHex(rgb);
    out.innerHTML = '<div class="sp-hit">HEX  ' + rgbToHex(rgb).toUpperCase() + '</div>'
      + '<div class="sp-hit">RGB  ' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + '</div>'
      + '<div class="sp-hit">RGBa rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', 1)</div>'
      + '<div class="sp-hit">HSL  hsl(' + h.h + ', ' + h.s + '%, ' + h.l + '%)</div>'
      + '<div class="sp-hit">相对亮度 ' + relLum(rgb).toFixed(3) + '</div>';
    say('已转换');
  }
  hex.addEventListener('input', function(){ if (/^#[0-9a-f]{6}$/i.test(hex.value)) picker.value = hex.value; sync(hex.value); });
  picker.addEventListener('input', function(){ hex.value = picker.value; sync(picker.value); });
  $('copy').addEventListener('click', function(){ cp(rgbToHex(hexToRgb(hex.value) || {r:0,g:0,b:0})); });
  sync(hex.value);""",
)

if __name__ == "__main__":
    print("part2 added, total:", len(T.PAGES))
