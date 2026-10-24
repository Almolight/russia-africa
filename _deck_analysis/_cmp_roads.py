# -*- coding: utf-8 -*-
from PIL import Image

shot = Image.open(r"d:\Projects\Россия - Африка\block-library\_shots\roads-egypt.png").convert("RGB")
ref = Image.open(
    r"C:\Users\freed\.cursor\projects\d-Projects\assets\c__Users_freed_AppData_Roaming_Cursor_User_workspaceStorage_f4c12838012db0baab20898db55ef5f3_images_image-cd3c1172-07a0-4474-9fe8-340dd425ff7c.png"
).convert("RGB")


def bands(im, name):
    w, h = im.size
    print(name, w, h)
    rows = []
    for y in range(h):
        ink = 0
        for x in range(0, w, 2):
            r, g, b = im.getpixel((x, y))
            if r < 245 or g < 245 or b < 245:
                ink += 1
        if ink > 4:
            rows.append(y)
    if not rows:
        return
    s = p = rows[0]
    for y in rows[1:] + [9999]:
        if y > p + 2:
            print(f"  {s:3}-{p:<3} h={p-s+1:2}  y%={s/h:.2f}")
            s = y
        p = y


bands(shot, "SHOT")
bands(ref, "REF")

# legend region of shot: is there a line break? print ink height around y 40-90
print("--- shot legend columns ---")
w, h = shot.size
for y in range(40, 100):
    ink = sum(1 for x in range(w) if shot.getpixel((x, y))[0] < 80)
    if ink > 5:
        print(y, ink)
