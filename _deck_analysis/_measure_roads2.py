# -*- coding: utf-8 -*-
from PIL import Image

im = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-cd3c1172-07a0-4474-9fe8-340dd425ff7c.png"
).convert("RGB")
w, h = im.size
xs, ys = [], []
for y in range(h):
    for x in range(w):
        r, g, b = im.getpixel((x, y))
        if r < 248 or g < 248 or b < 248:
            xs.append(x)
            ys.append(y)
print("ink", min(xs), min(ys), max(xs), max(ys), "img", w, h)

# horizontal ink bands
rows = []
for y in range(h):
    ink = 0
    for x in range(w):
        r, g, b = im.getpixel((x, y))
        if r < 240 or g < 240 or b < 240:
            ink += 1
    if ink > 8:
        rows.append(y)
s = p = rows[0]
for y in rows[1:] + [9999]:
    if y > p + 2:
        print(f"band {s}-{p} h={p-s+1}")
        s = y
    p = y
