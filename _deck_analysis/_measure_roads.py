# -*- coding: utf-8 -*-
from PIL import Image

im = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-cd3c1172-07a0-4474-9fe8-340dd425ff7c.png"
).convert("RGB")
w, h = im.size
print("size", w, h)


def is_navy(p):
    r, g, b = p
    return abs(r - 17) < 18 and abs(g - 44) < 18 and abs(b - 63) < 18


def is_blue(p):
    r, g, b = p
    return abs(r - 65) < 22 and abs(g - 144) < 28 and abs(b - 203) < 28


prev = False
for y in range(h):
    nx = [x for x in range(w) if is_navy(im.getpixel((x, y)))]
    bx = [x for x in range(w) if is_blue(im.getpixel((x, y)))]
    hit = len(nx) + len(bx) > 40
    if hit and not prev:
        print(
            f"y={y} navy {min(nx) if nx else '-'}..{max(nx) if nx else '-'} ({len(nx)}) "
            f"blue {min(bx) if bx else '-'}..{max(bx) if bx else '-'} ({len(bx)})"
        )
    if hit and y % 8 == 0:
        print(
            f"  mid y={y} navy {min(nx) if nx else '-'}..{max(nx) if nx else '-'} "
            f"blue {min(bx) if bx else '-'}..{max(bx) if bx else '-'}"
        )
    if prev and not hit:
        print(f"end y={y}")
    prev = hit
