#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check_games_aggregate.py — 游戏区「合规聚合」本地静态校验（只读、不联网）
运行：python3 scripts/check_games_aggregate.py
口径说明：canonical 与站内绝对链接不算外链；本地相对 @import 不算外部请求；
禁词英文用词边界且不加 IGNORECASE，避免 canonical/main/aria 里的 "ai" 误报。
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FE = ROOT / "frontend"
SLUGS = ["2048", "snake", "breakout", "minesweeper"]
BAN_CN = ["大模型", "DeepSeek", "Harness", "代部署", "破解", "外挂", "网盘", "提取码", "成人", "刷量", "R18"]
BAN_EN = [r"\bAI\b", r"\bDSH\b"]
SITE = "https://kuhai.de5.net"
errs = []


def no_ws(s):
    return re.sub(r"\s", "", re.sub(r"<[^>]+>", "", s))


def check_page(p, portal=False):
    s = p.read_text(encoding="utf-8")
    seo = (len(re.findall(r"<title>", s)), len(re.findall(r'name="description"', s)),
           len(re.findall(r'rel="canonical"', s)), len(re.findall(r"<h1", s)))
    if seo != (1, 1, 1, 1):
        errs.append(f"{p.name}: SEO 字段不唯一 {seo}")
    cm = re.search(r'rel="canonical" href="([^"]+)"', s)
    if cm and not cm.group(1).startswith(SITE):
        errs.append(f"{p.name}: canonical 非本站 {cm.group(1)}")
    hits = [b for b in BAN_CN if b in s] + [b for b in BAN_EN if re.search(b, s)]
    if hits:
        errs.append(f"{p.name}: 禁词 {hits}")
    if re.search(r"/api/|fetch\(|XMLHttpRequest", s):
        errs.append(f"{p.name}: 出现接口调用")
    # 外部资源/跳转（排除 canonical 与本站自身绝对链接）
    for m in re.finditer(r'(?:src|href)=["\'](https?://[^"\']+)', s):
        u = m.group(1)
        if not u.startswith(SITE) and "canonical" not in s[max(0, m.start() - 40):m.start()]:
            errs.append(f"{p.name}: 外部引用 {u}")
    if portal:
        if len(re.findall(r'class="gp-card"', s)) < 8:
            errs.append("门户: 卡片不足")
        if len(re.findall(r'class="gp-chip', s)) < 3:
            errs.append("门户: 分类筛选不足")
        if len(re.findall(r'class="gp-start', s)) < 8:
            errs.append("门户: 开始按钮不足")
        return
    # 游戏独立页
    m = re.search(r'<section class="sp-card sp-intro"[^>]*>(.*?)</section>', s, re.S)
    if not m:
        errs.append(f"{p.name}: 无介绍段")
    else:
        paras = re.findall(r"<p>(.*?)</p>", m.group(1), re.S)
        n = len(no_ws("".join(paras)))
        if not (300 <= n <= 600):
            errs.append(f"{p.name}: 介绍 {n} 字（应 300-600）")
    faq = len(re.findall(r"<details>", s))
    if not (3 <= faq <= 5):
        errs.append(f"{p.name}: FAQ {faq} 条（应 3-5）")
    slug = p.stem
    if f'src="/vendor/games/{slug}/index.html"' not in s:
        errs.append(f"{p.name}: iframe 非同源 vendor 路径")
    for need in ['id="gpFull"', 'class="gp-controls"', 'ATTRIBUTION.md']:
        if need not in s:
            errs.append(f"{p.name}: 缺少 {need}")


def check_vendor():
    for slug in SLUGS:
        d = FE / "vendor" / "games" / slug
        if not d.exists():
            errs.append(f"vendor/{slug}: 目录缺失")
            continue
        names = {x.name for x in d.iterdir()}
        for need in ["index.html", "ATTRIBUTION.md", "README.md", "local-fix.css"]:
            if need not in names:
                errs.append(f"vendor/{slug}: 缺 {need}")
        if not any("LICENSE" in n.upper() for n in names):
            errs.append(f"vendor/{slug}: 缺 LICENSE")
        for f in d.rglob("*"):
            if not f.is_file() or f.suffix.lower() not in (".html", ".css", ".js"):
                continue
            t = f.read_text(encoding="utf-8", errors="ignore")
            for m in re.finditer(r'(?:src|href)=["\'](https?://[^"\']+)', t):
                errs.append(f"vendor/{slug}/{f.name}: 外部引用 {m.group(1)}")
            for m in re.finditer(r'@import\s+url\(["\']?(https?://[^)"\']+)', t):
                errs.append(f"vendor/{slug}/{f.name}: 外部 @import {m.group(1)}")
            if re.search(r"fonts\.googleapis|cdn\.", t):
                errs.append(f"vendor/{slug}/{f.name}: 外部字体/CDN 关键字")
            if re.search(r'<a\b[^>]*\bhref=["\']https?://', t, re.I):
                errs.append(f"vendor/{slug}/{f.name}: 站外跳转链接")
            if re.search(r'target=["\']_blank', t, re.I):
                errs.append(f"vendor/{slug}/{f.name}: 弹窗 target")


def main():
    check_page(FE / "games.html", portal=True)
    for slug in SLUGS:
        check_page(FE / "games" / f"{slug}.html")
    check_vendor()
    css = (FE / "games-portal.css").read_text(encoding="utf-8")
    if "min-height: 44px" not in css or "overflow-x: hidden" not in css:
        errs.append("games-portal.css: 缺 44px 按钮或禁横向滚动规则")
    if "SAMEORIGIN" not in (FE / "_headers").read_text(encoding="utf-8"):
        errs.append("_headers: 缺 SAMEORIGIN 例外规则")
    sm = (FE / "sitemap.xml").read_text(encoding="utf-8")
    ET.fromstring(sm)
    for slug in SLUGS:
        if f"/games/{slug}" not in sm:
            errs.append(f"sitemap: 缺 /games/{slug}")
    if re.search(r"/admin|/login|/user", sm):
        errs.append("sitemap: 含敏感页")
    print("校验对象：门户页 1 + 游戏独立页 4 + vendor 目录 4 + CSS/_headers/sitemap")
    if errs:
        for e in errs:
            print("  ✗", e)
        print(f"结论：{len(errs)} 项不合格")
        sys.exit(1)
    print("结论：全部通过 ✓")


if __name__ == "__main__":
    main()
