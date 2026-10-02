# -*- coding: utf-8 -*-
"""生成随手记应用图标：绿色渐变圆角方块 + 白色“记”字。
Android/根 icon.png 用圆角透明底；iOS 用无 alpha 全出血方块（App Store 要求）。"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

ROOT = r"D:\IdeaProjects\VB\suishouji-uniapp"
S = 1024  # 母版尺寸

C_TOP = (61, 214, 157)     # #3DD69D
C_MID = (18, 185, 129)     # #12B981
C_BOT = (10, 132, 95)      # #0A845F

FONT_PATH = r"C:\Windows\Fonts\msyhbd.ttc"


def diagonal_gradient(size, stops):
    """135° 对角渐变（左上→右下），stops: [(pos0..1, rgb), ...]"""
    w, h = size
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x + y) / (w + h - 2)
            for i in range(len(stops) - 1):
                p0, c0 = stops[i]
                p1, c1 = stops[i + 1]
                if t <= p1 or i == len(stops) - 2:
                    f = 0 if p1 == p0 else min(max((t - p0) / (p1 - p0), 0), 1)
                    r = round(c0[0] + (c1[0] - c0[0]) * f)
                    g = round(c0[1] + (c1[1] - c0[1]) * f)
                    b = round(c0[2] + (c1[2] - c0[2]) * f)
                    px[x, y] = (r, g, b)
                    break
    return img


def rounded_mask(size, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=255)
    return m


def master(rounded=True):
    """绘制 1024 母版。rounded=True 圆角透明底；False 全出血方块。"""
    img = diagonal_gradient((S, S), [(0.0, C_TOP), (0.5, C_MID), (1.0, C_BOT)]).convert("RGBA")

    # 左上/右下柔和光斑（延续旧图标的层次感），必须用 alpha_composite 而非直写像素
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-S * 0.28, -S * 0.34, S * 0.42, S * 0.20], fill=(255, 255, 255, 36))
    gd.ellipse([S * 0.55, S * 0.68, S * 1.35, S * 1.48], fill=(0, 40, 28, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    img = Image.alpha_composite(img, glow)

    # 主字“记”
    font = ImageFont.truetype(FONT_PATH, 600)
    text = "记"
    bbox = ImageDraw.Draw(img).textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (S - tw) / 2 - bbox[0]
    ty = (S - th) / 2 - bbox[1] - S * 0.02

    # 文字投影
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).text((tx, ty + 16), text, font=font, fill=(5, 66, 47, 120))
    shadow = shadow.filter(ImageFilter.GaussianBlur(20))
    img = Image.alpha_composite(img, shadow)

    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((tx, ty), text, font=font, fill=(255, 255, 255, 255))
    img = Image.alpha_composite(img, layer)

    # 右下角白色对勾徽章（记账完成的意象）
    badge_r = 122
    cx, cy = int(S * 0.735), int(S * 0.735)
    badge_shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(badge_shadow).ellipse([cx - badge_r + 10, cy - badge_r + 22,
                                          cx + badge_r + 10, cy + badge_r + 22],
                                         fill=(5, 66, 47, 110))
    badge_shadow = badge_shadow.filter(ImageFilter.GaussianBlur(16))
    img = Image.alpha_composite(img, badge_shadow)

    badge = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(badge)
    bd.ellipse([cx - badge_r, cy - badge_r, cx + badge_r, cy + badge_r], fill=(255, 255, 255, 255))
    # 对勾（圆头粗线）
    check = [(-46, 6), (-10, 46), (54, -38)]
    pts = [(cx + dx, cy + dy) for dx, dy in check]
    bd.line(pts, fill=(13, 158, 109, 255), width=30, joint="curve")
    for p in (pts[0], pts[2]):
        bd.ellipse([p[0] - 15, p[1] - 15, p[0] + 15, p[1] + 15], fill=(13, 158, 109, 255))
    img = Image.alpha_composite(img, badge)

    if rounded:
        radius = int(S * 0.215)  # 接近 iOS 圆角观感
        mask = rounded_mask((S, S), radius)
        out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        out.paste(img, (0, 0), mask)
        return out
    return img


def save(img, path, size=None, flatten=False):
    if size and size != img.size[0]:
        img = img.resize((size, size), Image.LANCZOS)
    if flatten:
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, (0, 0) if img.mode != "RGBA" else (0, 0), img if img.mode == "RGBA" else None)
        bg.save(path)
    else:
        img.save(path)
    print("wrote", path)


def main():
    rounded_master = master(rounded=True)
    square_master = master(rounded=False)

    # 根目录 icon.png / icon-white.png
    save(rounded_master, os.path.join(ROOT, "icon.png"), 1024)
    # icon-white：白色“记”字透明底（可用于启动页/深色场景叠加）
    white = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    wd = ImageDraw.Draw(white)
    font = ImageFont.truetype(FONT_PATH, 620)
    bbox = wd.textbbox((0, 0), "记", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    wd.text(((S - tw) / 2 - bbox[0], (S - th) / 2 - bbox[1]), "记", font=font, fill=(255, 255, 255, 255))
    save(white, os.path.join(ROOT, "icon-white.png"), 1024)

    # Android（圆角透明底）
    for size in (72, 96, 144, 192):
        save(rounded_master, os.path.join(ROOT, f"unpackage/res/icons/android/{size}x{size}.png"), size)

    # iOS（无 alpha 全出血方块）
    ios_sizes = {
        1024: "appstore", 180: "180x180", 120: "120x120", 80: "80x80",
        87: "87x87", 58: "58x58", 60: "60x60", 40: "40x40",
        76: "76x76", 152: "152x152", 29: "29x29", 20: "20x20",
    }
    for size, name in ios_sizes.items():
        save(square_master, os.path.join(ROOT, f"unpackage/res/icons/ios/{name}.png"), size, flatten=True)


if __name__ == "__main__":
    main()
