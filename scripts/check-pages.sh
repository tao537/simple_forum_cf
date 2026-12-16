#!/usr/bin/env bash
# ============================================================
# check-pages.sh — 只读巡检模板（不启用、不定时、不自动运行）
# 用途：人工执行时检查新静态页与旧页是否可访问。
# 约束：只读，不修改任何文件、不调用 /api/*、不碰密钥。
# 新增：2026-12-16 traffic-phase1
# ============================================================
set -u

BASE="${BASE:-https://kuhai.de5.net}"
NEW_PATHS=(
  "/games/daily"
  "/tools/json"
  "/cheatsheets/linux"
  "/robots.txt"
  "/sitemap.xml"
)
OLD_PATHS=(
  "/" "/forum" "/tools" "/novel" "/game" "/music" "/admin" "/login"
)

echo "=== 新页 / SEO 文件 ==="
for p in "${NEW_PATHS[@]}"; do
  code=$(curl -sS -L -o /dev/null -w '%{http_code}' --max-time 15 "$BASE$p" 2>/dev/null || echo ERR)
  printf "%-24s %s\n" "$p" "$code"
done

echo "=== 旧页回归 ==="
for p in "${OLD_PATHS[@]}"; do
  code=$(curl -sS -L -o /dev/null -w '%{http_code}' --max-time 15 "$BASE$p" 2>/dev/null || echo ERR)
  printf "%-24s %s\n" "$p" "$code"
done

echo "=== 完成（只读，未修改任何文件）==="
