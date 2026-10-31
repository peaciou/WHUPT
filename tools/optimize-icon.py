#!/usr/bin/env python3
"""把一张图标（ico/png/jpg/webp）缩放为适合网页的方形图标。

用法:
    python tools/optimize-icon.py <输入> <输出> [--size 48] [--padding 2]

输出 .webp 时自动带透明通道；用于把厂商 favicon 压到 1–3 KB。
"""
import argparse
import os
import sys

from PIL import Image


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("src")
    parser.add_argument("dest")
    parser.add_argument("--size", type=int, default=48)
    parser.add_argument("--padding", type=int, default=2)
    args = parser.parse_args()

    if not os.path.isfile(args.src):
        print(f"找不到输入文件: {args.src}", file=sys.stderr)
        return 1

    im = Image.open(args.src)
    # ICO 内含多张尺寸时，Pillow 默认取最大的一张；显式处理更稳妥。
    if im.format == "ICO":
        sizes = im.info.get("sizes") or [im.size]
        biggest = max(sizes, key=lambda s: s[0] * s[1])
        if biggest != im.size:
            im.size = biggest
    im = im.convert("RGBA")

    inner = max(1, args.size - args.padding * 2)
    im.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new("RGBA", (args.size, args.size), (0, 0, 0, 0))
    canvas.paste(im, ((args.size - im.width) // 2, (args.size - im.height) // 2), im)

    os.makedirs(os.path.dirname(os.path.abspath(args.dest)), exist_ok=True)
    if args.dest.lower().endswith(".webp"):
        canvas.save(args.dest, "WEBP", quality=90, method=6)
    else:
        canvas.save(args.dest, optimize=True)
    print(f"{args.src} -> {args.dest} ({os.path.getsize(args.dest)} bytes, {args.size}x{args.size})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
