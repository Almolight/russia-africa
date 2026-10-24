# -*- coding: utf-8 -*-
from PIL import Image

im = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-e5f67bfa-c8a6-43f1-8736-bcd8eafd0944.png"
).convert("RGB")
w, h = im.size
print("size", w, h)

# vertical dark line: columns with a long run of near-black
print("--- vertical lines ---")
for x in range(w):
    run = 0
    best = 0
    y0 = 0
    start = None
    for y in range(h):
        r, g, b = im.getpixel((x, y))
        if r < 40 and g < 40 and b < 40:
            if start is None:
                start = y
            run += 1
            if run > best:
                best = run
                y0 = start
        else:
            start = None
            run = 0
    if best > 40:
        print(f"x={x} run={best} from y={y0}")

def is_navy(p):
    r, g, b = p
    return abs(r - 17) < 18 and abs(g - 44) < 18 and abs(b - 63) < 18

print("--- first navy x per bar band ---")
prev = False
for y in range(h):
    xs = [x for x in range(w) if is_navy(im.getpixel((x, y)))]
    hit = len(xs) > 20
    if hit and not prev:
        print(f"bar y={y} x={min(xs)}..{max(xs)}")
    prev = hit
