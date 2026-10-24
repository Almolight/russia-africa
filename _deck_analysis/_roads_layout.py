# -*- coding: utf-8 -*-
from PIL import Image

im = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-e5f67bfa-c8a6-43f1-8736-bcd8eafd0944.png"
).convert("RGB")
w, h = im.size

def bands():
    rows = []
    for y in range(h):
        ink = sum(1 for x in range(0, w, 2) if im.getpixel((x, y))[0] < 245 or im.getpixel((x, y))[2] < 245)
        if ink > 3:
            rows.append(y)
    s = p = rows[0]
    for y in rows[1:] + [9999]:
        if y > p + 2:
            # leftmost / rightmost ink
            xs = [x for x in range(w) if im.getpixel((x, (s+p)//2))[0] < 240 or im.getpixel((x, (s+p)//2))[2] < 230]
            span = f"{min(xs)}-{max(xs)}" if xs else "-"
            print(f"y {s:3}-{p:<3} h={p-s+1:2} midspan {span}")
            s = y
        p = y

bands()

# legend text clusters y 60-110, exclude the axis line x=264
print("--- legend ink clusters y=70-105 ---")
cols = []
for y in range(70, 106):
    for x in range(w):
        if x in (263, 264, 265):
            continue
        r, g, b = im.getpixel((x, y))
        if r < 80 and g < 80:
            cols.append(x)
cols = sorted(set(cols))
if cols:
    s = p = cols[0]
    for x in cols[1:] + [9999]:
        if x > p + 6:
            print(f"  x {s}-{p}")
            s = x
        p = x

# axis labels around y 330-360
print("--- axis label ink ---")
for y in range(320, 370):
    xs = [x for x in range(w) if im.getpixel((x, y))[0] < 40]
    if len(xs) > 4:
        print(y, min(xs), max(xs))
