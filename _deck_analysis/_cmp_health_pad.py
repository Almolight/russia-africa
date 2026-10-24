# -*- coding: utf-8 -*-
from PIL import Image

ref = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-dab47302-2f85-4505-b166-caf4ee0431fc.png"
).convert("RGB")
shot = Image.open(r"d:\Projects\Россия - Африка\block-library\_shots\health-burundi.png").convert("RGB")


def is_ink(p):
    r, g, b = p
    if r < 80 and g < 80 and b < 80:
        return "k"
    if r > 140 and g < 115 and b < 100 and r > g + 35:
        return "r"
    return ""


def bbox(im, y0, y1, x0, x1, color=None):
    xs, ys = [], []
    h, w = im.size[1], im.size[0]
    y1, x1 = min(y1, h), min(x1, w)
    for y in range(y0, y1):
        for x in range(x0, x1):
            k = is_ink(im.getpixel((x, y)))
            if k and (color is None or k == color):
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    return min(xs), min(ys), max(xs), max(ys)


def mapb(b):
    x0, y0, x1, y1 = b
    return (
        12 + (x0 - 17) * (593 / 556),
        41 + (y0 - 38) * (309 / 289),
        12 + (x1 - 17) * (593 / 556),
        41 + (y1 - 38) * (309 / 289),
    )


regions = [
    ("title", 0, 36, 0, 280, "k", 0, 42, 0, 300),
    ("Llab", 48, 78, 0, 280, "k", 45, 85, 0, 290),
    ("Lnum", 85, 115, 15, 90, "k", 85, 120, 0, 90),
    ("Lyear", 85, 115, 70, 150, "k", 85, 120, 70, 160),
    ("Lrank", 85, 115, 110, 250, "r", 85, 120, 110, 280),
    ("Rlab", 48, 78, 300, 560, "k", 45, 85, 300, 590),
    ("Rnum", 85, 115, 310, 390, "k", 85, 120, 310, 420),
    ("Ryear", 85, 115, 370, 450, "k", 85, 120, 370, 470),
    ("Rrank", 85, 115, 410, 560, "r", 85, 120, 420, 580),
    ("Llab2", 125, 165, 0, 280, "k", 125, 170, 0, 290),
    ("Lnum2", 165, 200, 15, 80, "k", 165, 210, 0, 80),
    ("Lyear2", 165, 200, 55, 130, "k", 165, 210, 50, 140),
    ("Lbench", 165, 210, 110, 190, "r", 165, 215, 110, 200),
    ("Lcap", 165, 210, 175, 300, "r", 165, 215, 170, 320),
    ("Rlab2", 125, 165, 300, 560, "k", 125, 170, 300, 590),
    ("Rnum2", 165, 200, 310, 390, "k", 165, 210, 310, 420),
    ("Rrank2", 165, 200, 410, 560, "r", 165, 215, 420, 590),
    ("src", 290, 325, 0, 520, "k", 300, 350, 0, 560),
]

print(f"{'name':8} {'refL':>6} {'mapL':>7} {'shotL':>6} {'dL':>6}   {'refT':>6} {'mapT':>7} {'shotT':>6} {'dT':>6}")
for name, y0, y1, x0, x1, c, sy0, sy1, sx0, sx1 in regions:
    rb = bbox(ref, y0, y1, x0, x1, c)
    sb = bbox(shot, sy0, sy1, sx0, sx1, c)
    if not rb or not sb:
        print(name, "MISS", rb, sb)
        continue
    rm = mapb(rb)
    print(
        f"{name:8} {rb[0]:6} {rm[0]:7.1f} {sb[0]:6} {sb[0]-rm[0]:+6.1f}   {rb[1]:6} {rm[1]:7.1f} {sb[1]:6} {sb[1]-rm[1]:+6.1f}"
    )
