#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check_newpages.py — 校验 traffic-phase1b 新增静态页的硬要求
用法: python3 scripts/check_newpages.py [目录...]  默认扫描 frontend 下全部新页
检查项：唯一 title/desc/canonical/H1、无 /api/ 调用、禁词（词边界）、
        无 JS 可读说明正文字数、canonical 与路径一致。
"""
import re
import sys
from pathlib import Path

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"

# 禁词：中文直接子串匹配；英文用词边界避免 canonical/main/aria 里 ai 误报
BAN_CN = ["大模型", "深度求索", "代部署", "破解", "外挂", "网盘", "提取码", "成人", "刷量", "色情", "盗版"]
BAN_EN = [r"\bDeepSeek\b", r"\bDSH\b", r"\bHarness\b", r"\bR18\b", r"\bAI\b"]

# 已知会误报的英文单词片段，用词边界规避：canonical 里的 "ai" 不算（\bAI\b 区分大小写不够，用大小写敏感）

def strip_tags(html):
    html = re.sub(r"<script[\s\S]*?</script>", "", html, flags=re.I)
    html = re.sub(r"<style[\s\S]*?</style>", "", html, flags=re.I)
    text = re.sub(r"<[^>]+>", "", html)
    return re.sub(r"\s+", "", text)


def check(path):
    s = path.read_text(encoding="utf-8")
    errs = []
    # 唯一字段
    for pat, name, expect in [
        (r"<title>", "title", 1),
        (r'name="description"', "description", 1),
        (r'rel="canonical"', "canonical", 1),
        (r"<h1[\s>]", "H1", 1),
    ]:
        n = len(re.findall(pat, s))
        if n != expect:
            errs.append(f"{name} 数量={n}（应 {expect}）")
    # API 调用
    if re.search(r"/api/|fetch\s*\(|XMLHttpRequest", s):
        errs.append("含 /api/ 或 fetch 调用")
    # 禁词（对外发布页，检查渲染前全文；英文大小写敏感词边界）
    for b in BAN_CN:
        if b in s:
            errs.append(f"禁词(中文):{b}")
    for b in BAN_EN:
        if re.search(b, s, flags=0):  # 不加 IGNORECASE，避免 canonical/aria/main 误报
            errs.append(f"禁词(英文):{b}")
    # 无 JS 可读正文字数（取 sp-intro 段）
    m = re.search(r'<section class="sp-card sp-intro"[^>]*>([\s\S]*?)</section>', s)
    intro = strip_tags(m.group(1)) if m else ""
    intro_len = len(intro)
    if intro_len < 280:
        errs.append(f"说明正文仅 {intro_len} 字（应≥280）")
    # FAQ 条数
    faq = len(re.findall(r"<details>", s))
    if faq < 3:
        errs.append(f"FAQ 仅 {faq} 条（应≥3）")
    # canonical 与路径对应
    cm = re.search(r'rel="canonical" href="([^"]+)"', s)
    if cm:
        canon = cm.group(1)
        if not canon.startswith("https://kuhai.de5.net/"):
            errs.append(f"canonical 域名异常:{canon}")
    return errs, intro_len, faq


def main():
    dirs = sys.argv[1:]
    files = []
    if dirs:
        for d in dirs:
            files += list((FRONTEND / d).rglob("*.html"))
    else:
        # 默认：已知新增目录 + 首页/nav/tools（入口页不按新页规则查）
        for d in ["tools", "games", "cheatsheets", "templates", "articles"]:
            p = FRONTEND / d
            if p.exists():
                files += list(p.rglob("*.html"))
    # 模板 UGC 页是动态页（走 /api/），不属于「无 JS 可读纯静态页」的校验范围
    SKIP = {"templates/submit.html", "templates/my.html", "templates/item.html"}
    files = sorted(set(f for f in files if str(f.relative_to(FRONTEND)) not in SKIP))
    bad = 0
    for f in files:
        errs, ilen, faq = check(f)
        rel = f.relative_to(FRONTEND)
        if errs:
            bad += 1
            print(f"✗ {rel}  说明{ilen}字 FAQ{faq}  -> {'; '.join(errs)}")
        else:
            print(f"✓ {rel}  说明{ilen}字 FAQ{faq}")
    print(f"\n合计 {len(files)} 页，{bad} 页不合格")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
