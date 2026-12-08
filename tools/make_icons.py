#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""앱 아이콘(icon.svg, icon-192.png, icon-512.png) 생성."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"
GREEN = (31, 107, 87, 255)
CREAM = (251, 247, 236, 255)
LINE = (233, 223, 199, 150)

svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="8급 한자">
  <rect width="512" height="512" rx="112" fill="#1f6b57"/>
  <rect x="30" y="30" width="452" height="452" rx="90" fill="none" stroke="#e9dfc7" stroke-width="10" opacity=".5"/>
  <text x="256" y="350" font-family="'Noto Serif KR', 'Noto Serif CJK KR', serif" font-size="296"
        text-anchor="middle" fill="#fbf7ec">八</text>
</svg>
"""
(ROOT / "icon.svg").write_text(svg, encoding="utf-8")


def make(size: int, path: Path) -> None:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(size * 0.22)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=GREEN)
    inset = int(size * 0.062)
    d.rounded_rectangle(
        [inset, inset, size - 1 - inset, size - 1 - inset],
        radius=int(r * 0.8), outline=LINE, width=max(2, size // 52)
    )
    font = ImageFont.truetype(FONT, int(size * 0.58))
    d.text((size / 2, size * 0.505), "八", font=font, fill=CREAM, anchor="mm")
    img.save(path, "PNG")


make(192, ROOT / "icon-192.png")
make(512, ROOT / "icon-512.png")
print("아이콘 생성 완료: icon.svg, icon-192.png, icon-512.png")
