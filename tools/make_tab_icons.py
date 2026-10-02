# -*- coding: utf-8 -*-
"""生成 tabBar 图标（多巴胺风）：5 个图标 × 选中/未选中 两态 → static/tabbar/
图标语言与设计稿一致：首页=房子、统计=柱状、预算=圆环、账户=钱包、我的=人像
未选中 #B3ABC9 / 选中 #7C5CFC；81×81 PNG（4x 绘制后降采样抗锯齿）"""
from PIL import Image, ImageDraw
import os

OUT = r"D:\IdeaProjects\VB\suishouji-uniapp\static\tabbar"
S = 81
K = 4               # 超采样倍数
W = S * K
UN = (179, 171, 201)   # #B3ABC9
SEL = (124, 92, 252)   # #7C5CFC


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
    os.makedirs(OUT, exist_ok=True)
    for name, fn in DRAWERS.items():
        for state, color in (("", UN), ("-active", SEL)):
            img = new_canvas()
            d = ImageDraw.Draw(img)
            fn(d, color)
            img = img.resize((S, S), Image.LANCZOS)
            path = os.path.join(OUT, f"{name}{state}.png")
            img.save(path)
            print("wrote", path)


if __name__ == "__main__":
    main()
