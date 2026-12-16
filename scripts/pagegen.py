#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
pagegen.py — traffic-phase1b 静态页通用渲染库
------------------------------------------------
只负责把「页面数据」渲染成统一结构的 HTML，供 gen-*.py 调用。
渲染出的页面：唯一 title/description/canonical/H1、无 JS 可读说明 + FAQ、
底部内链、引用独立 static-pages.css（不污染旧 CSS）。
"""
from pathlib import Path

SITE = "https://kuhai.de5.net"
FRONTEND = Path(__file__).resolve().parent.parent / "frontend"

FOOTER_LINKS = [
    ("/tools", "工具箱"),
    ("/games", "小游戏"),
    ("/cheatsheets/linux", "速查表"),
    ("/forum", "论坛"),
    ("/", "首页"),
]

DEFAULT_RELATED = [
    ("/tools", "工具箱", "19 个本地小工具"),
    ("/games", "小游戏", "随时玩一局"),
    ("/forum", "苦海论坛", "交流与使用反馈"),
]

# 注入每个页面的公共助手（在 IIFE 作用域内，$ / say / cp / 颜色函数）
COMMON_JS = r"""
  var $ = function (id) { return document.getElementById(id); };
  function say(t, err) { var m = $('msg'); if (!m) return; m.textContent = t || ''; m.className = 'sp-msg' + (err ? ' err' : ''); }
  function cp(text) {
    var done = function () { say('已复制到剪贴板'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb);
    else fb();
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.style.position='fixed'; t.style.opacity='0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); done(); } catch (e) { say('复制失败，请手动选中', true); } }
  }
  function hexToRgb(hex) { var h = String(hex).trim().replace(/^#/, ''); if (h.length === 3) h = h.split('').map(function(c){return c+c;}).join(''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) }; }
  function rgbToHex(c) { var f = function(v){ return Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0'); }; return '#'+f(c.r)+f(c.g)+f(c.b); }
  function rgbToHsl(c) { var R=c.r/255,Gg=c.g/255,B=c.b/255,mx=Math.max(R,Gg,B),mn=Math.min(R,Gg,B),l=(mx+mn)/2,h=0,s=0; if(mx!==mn){var d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);if(mx===R)h=((Gg-B)/d+(Gg<B?6:0))/6;else if(mx===Gg)h=((B-R)/d+2)/6;else h=((R-Gg)/d+4)/6;}return{h:Math.round(h*360),s:Math.round(s*100),l:Math.round(l*100)}; }
  function relLum(c) { var f=function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
"""


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def render(page):
    """把页面数据 dict 渲染为完整 HTML 字符串。"""
    title = page["title"]
    desc = page["desc"]
    canonical = page.get("canonical", SITE + "/" + page["path"].replace(".html", ""))
    tag = page.get("tag", "静态工具 · 本地运行")
    h1 = page["h1"]
    lead = page["lead"]
    crumb = page.get("crumb", [("首页", "/"), ("工具箱", "/tools"), (h1, None)])
    css = page.get("css", "/static-pages.css")
    extra_css = page.get("extra_css", [])
    extra_css_html = "\n".join(f'<link rel="stylesheet" href="{c}">' for c in extra_css)
    extra_head_html = "\n".join(page.get("extra_head", []))

    # 面包屑
    crumb_html = " › ".join(
        (f'<a href="{u}">{n}</a>' if u else n) for n, u in crumb
    )

    # 工具/内容区（默认已在 tool_html 内）
    tool_html = page.get("tool_html", "")
    tool_section = ""
    if tool_html.strip():
        tool_section = '    <section class="sp-card">\n' + tool_html + '\n    </section>\n\n'

    # 说明段
    intro_html = "\n".join(f"      <p>{p}</p>" for p in page["intro"])

    # FAQ
    faq_html = "\n".join(
        f"      <details><summary>{q}</summary><p>{a}</p></details>"
        for q, a in page["faq"]
    )

    # 相关链接
    related = page.get("related", DEFAULT_RELATED)
    related_html = "\n".join(
        f'        <a class="sp-link" href="{h}"><b>{b}</b><span>{s}</span></a>'
        for h, b, s in related
    )

    # footer
    foot_html = "\n".join(
        f'    <a href="{u}">{n}</a>' for u, n in FOOTER_LINKS
    )

    script = COMMON_JS + "\n" + page.get("script", "")

    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" href="data:,">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">
{extra_head_html}
<link rel="stylesheet" href="{css}">
{extra_css_html}
</head>
<body>
<div class="sp-wrap">
  <nav class="sp-crumb">{crumb_html}</nav>
  <header class="sp-head">
    <span class="sp-tag">{tag}</span>
    <h1>{h1}</h1>
    <p>{lead}</p>
  </header>

  <main>
{tool_section}    <section class="sp-card sp-intro">
      <h2>{page.get('intro_title','这个工具能做什么')}</h2>
{intro_html}
    </section>

    <section class="sp-card sp-faq">
      <h2>常见问题</h2>
{faq_html}
    </section>

    <section class="sp-card">
      <h2>相关页面</h2>
      <div class="sp-grid">
{related_html}
      </div>
    </section>
  </main>

  <footer class="sp-foot">
{foot_html}
  </footer>
</div>
<script>
(function () {{
  'use strict';
{script}
}})();
</script>
<script type="module" src="/static-pages.js"></script>
</body>
</html>
"""
    return html


def write(page):
    """渲染并写入 frontend/ 下对应路径，自动建目录。返回绝对路径。"""
    dest = FRONTEND / page["path"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(render(page), encoding="utf-8")
    return dest
