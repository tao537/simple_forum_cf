#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen-sitemap.py — 生成 frontend/sitemap.xml
扫描现有公开页 + 新静态页；排除管理/登录/用户/敏感页。
路径即 URL：frontend/tools/json.html -> https://kuhai.de5.net/tools/json
"""
from pathlib import Path

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
SITE = "https://kuhai.de5.net"

# 现有公开页（保留原优先级/频率）
EXISTING = [
    ("/", "daily", "1.0"),
    ("/forum", "daily", "0.9"),
    ("/nav", "weekly", "0.8"),
    ("/ai-nav", "weekly", "0.7"),
    ("/blog", "weekly", "0.7"),
    ("/game", "weekly", "0.7"),
    ("/music", "weekly", "0.7"),
    ("/novel", "weekly", "0.6"),
    ("/video", "weekly", "0.6"),
    ("/tools", "weekly", "0.8"),
    ("/templates", "weekly", "0.8"),
]

# 新静态页目录：扫描这些目录下的 html
SCAN_DIRS = ["tools", "games", "cheatsheets", "templates", "articles"]

# 排除（即便被扫描到也不进 sitemap）
EXCLUDE = {
    "/games/index",         # 列表页用 /games 而非 /games/index
    "/templates/submit",    # 登录页不进 sitemap
    "/templates/my",        # 个人页不进 sitemap
    "/templates/item",      # 动态详情用 ?id= 承载，不批量进 sitemap
}


def url_path(rel):
    p = str(rel).replace("\\", "/")
    if p.endswith("/index.html"):
        p = p[:-11]  # 去掉 index.html
    elif p.endswith(".html"):
        p = p[:-5]
    return "/" + p.strip("/")


def main():
    urls = list(EXISTING)
    seen = {u for u, _, _ in urls}

    for d in SCAN_DIRS:
        base = FRONTEND / d
        if not base.exists():
            continue
        for f in sorted(base.rglob("*.html")):
            rel = f.relative_to(FRONTEND)
            up = url_path(rel)
            if up in EXCLUDE or up in seen:
                continue
            # 频率：daily 游戏/每日一题，其余 monthly
            freq = "daily" if "/games/" in up else "monthly"
            urls.append((up, freq, "0.7"))
            seen.add(up)

    # 列表页 /games（若有 games.html 或 games/index.html）
    if (FRONTEND / "games.html").exists() and "/games" not in seen:
        urls.append(("/games", "weekly", "0.8"))
        seen.add("/games")

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for up, freq, pri in urls:
        lines.append(f'  <url><loc>{SITE}{up}</loc><changefreq>{freq}</changefreq><priority>{pri}</priority></url>')
    lines.append('</urlset>')
    lines.append('')

    dest = FRONTEND / "sitemap.xml"
    dest.write_text("\n".join(lines), encoding="utf-8")
    print(f"已生成 {dest.name}：{len(urls)} 个 URL")
    for up, _, _ in urls:
        print("  " + up)


if __name__ == "__main__":
    main()
