# -*- coding: utf-8 -*-
"""生成 tabBar 图标（多皮肤）：5 个图标 × 选中/未选中 两态 × 4 套皮肤 → static/tabbar/<skin>/
图标语言与设计稿一致：首页=房子、统计=柱状、预算=圆环、账户=钱包、我的=人像
皮肤配色与 common/theme.js 的 SKINS[].tabbar 同步；81×81 PNG（4x 绘制后降采样抗锯齿）"""
from PIL import Image, ImageDraw
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "static", "tabbar"))
S = 81
K = 4               # 超采样倍数
W = S * K

# 皮肤 -> (未选中 RGB, 选中 RGB)
SKINS = {
    "dopamine": ((179, 171, 201), (124, 92, 252)),   # #B3ABC9 / #7C5CFC
    "dark": ((110, 102, 139), (155, 123, 255)),      # #6E668B / #9B7BFF
    "fresh": ((166, 186, 177), (18, 185, 129)),      # #A6BAB1 / #12B981
    "sakura": ((201, 174, 190), (255, 111, 181)),    # #C9AEBE / #FF6FB5
}


def safe_path(*parts):
    """限定输出只能落在 static/tabbar 之内"""
    p = os.path.abspath(os.path.join(BASE, *parts))
    if p != BASE and not p.startswith(BASE + os.sep):
        raise ValueError("path escapes base: " + str(parts))
    return p


def new_canvas():
    return Image.new("RGBA", (W, W), (0, 0, 0, 0))


def draw_home(d, c):
    # 屋顶：三角 + 圆角化（用多边形近似）
    d.polygon([(W * 0.5, W * 0.14), (W * 0.90, W * 0.46), (W * 0.10, W * 0.46)], fill=c)
    # 屋身：圆角矩形
    d.rounded_rectangle([W * 0.22, W * 0.42, W * 0.78, W * 0.86], radius=W * 0.08, fill=c)
    # 门（镂空）
    d.rounded_rectangle([W * 0.42, W * 0.60, W * 0.58, W * 0.86], radius=W * 0.05, fill=(0, 0, 0, 0))


def draw_stats(d, c):
    d.rounded_rectangle([W * 0.14, W * 0.50, W * 0.34, W * 0.86], radius=W * 0.07, fill=c)
    d.rounded_rectangle([W * 0.40, W * 0.14, W * 0.60, W * 0.86], radius=W * 0.07, fill=c)
    d.rounded_rectangle([W * 0.66, W * 0.64, W * 0.86, W * 0.86], radius=W * 0.07, fill=c)


def draw_budget(d, c):
    lw = int(W * 0.13)
    d.ellipse([W * 0.14 + lw / 2, W * 0.14 + lw / 2, W * 0.86 - lw / 2, W * 0.86 - lw / 2], outline=c, width=lw)


def draw_account(d, c):
    # 钱包主体
    d.rounded_rectangle([W * 0.10, W * 0.26, W * 0.90, W * 0.78], radius=W * 0.14, fill=c)
    # 卡扣（镂空圆）
    d.ellipse([W * 0.60, W * 0.42, W * 0.84, W * 0.62], fill=(0, 0, 0, 0))
    d.ellipse([W * 0.66, W * 0.47, W * 0.78, W * 0.57], fill=c)


def draw_mine(d, c):
    # 头
    d.ellipse([W * 0.30, W * 0.12, W * 0.70, W * 0.52], fill=c)
    # 肩（圆角矩形做躯干）
    d.rounded_rectangle([W * 0.16, W * 0.56, W * 0.84, W * 0.92], radius=W * 0.18, fill=c)


DRAWERS = {
    "home": draw_home,
    "stats": draw_stats,
    "budget": draw_budget,
    "account": draw_account,
    "mine": draw_mine,
}


def main():
    for skin, (un, sel) in SKINS.items():
        out_dir = safe_path(skin)
        os.makedirs(out_dir, exist_ok=True)
        for name, fn in DRAWERS.items():
            for state, color in (("", un), ("-active", sel)):
                img = new_canvas()
                d = ImageDraw.Draw(img)
                fn(d, color)
                img = img.resize((S, S), Image.LANCZOS)
                path = os.path.join(out_dir, f"{name}{state}.png")
                if not path.startswith(out_dir + os.sep):
                    raise ValueError("path escapes dir: " + path)
                img.save(path)
                print("wrote", os.path.relpath(path, BASE))


if __name__ == "__main__":
    main()
