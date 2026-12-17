#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_pwa_icons.py — 生成 PWA 图标 frontend/icons/icon-192.png 与 icon-512.png
纯 Python 标准库（zlib + struct）手写 PNG，不依赖 PIL / ImageMagick / 网络。
图形：音乐页同款深蓝对角渐变底 + 白色圆盘 + 深蓝八分音符。
可重复运行，产物一致。
"""
import struct
import zlib
from pathlib import Path

DEST = Path(__file__).resolve().parent.parent / "frontend" / "icons"
SIZE_LIST = (192, 512)
BG_A = (15, 23, 42)     # #0f172a
BG_B = (30, 58, 138)    # #1e3a8a
WHITE = (248, 251, 255)
INK = (15, 23, 42)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def pixel_color(x, y, size):
    # 归一化到 0..1
    u = (x + 0.5) / size
    v = (y + 0.5) / size
    c = lerp(BG_A, BG_B, min(1.0, max(0.0, (u * 0.55 + v * 0.45))))

    # 白色圆盘
    dx, dy = u - 0.5, v - 0.5
    r2 = dx * dx + dy * dy
    if r2 > 0.36 ** 2:
        return c
    c = WHITE

    # 音符符头（椭圆）
    hx, hy = (u - 0.405) / 0.115, (v - 0.615) / 0.088
    if hx * hx + hy * hy <= 1.0:
        return INK

    # 竖杆
    if 0.475 <= u <= 0.525 and 0.265 <= v <= 0.625:
        return INK

    # 旗：从符杆顶端向右下的斜带
    if 0.515 <= u <= 0.70:
        t = (u - 0.515) / 0.185
        top = 0.265 + 0.055 * t
        if top <= v <= top + 0.085:
            return INK
    return c


def write_png(path, size):
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            row.extend(pixel_color(x, y, size))
        rows.append(b"\x00" + bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(data)
    print(f"  {path.relative_to(DEST.parent.parent)}  {size}x{size}  {len(data)} bytes")


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    for s in SIZE_LIST:
        write_png(DEST / f"icon-{s}.png", s)


if __name__ == "__main__":
    main()
