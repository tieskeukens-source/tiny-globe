# Build lip-sync frames from ChatGPT art: for each pose, paste each mouth from the 3x3 head sheet onto the pose's face
# (scaled, rotated, mirrored if needed, colour-matched and clipped to the face), plus a blink overlay per pose.
# usage: python3 tools/ai/rig.py   (reads assets/ai, writes public/ai)
import json, sys, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage
A = 'assets/ai'; O = 'public/ai'
VIS = {'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4, 'F': 5, 'G': 6, 'H': 7}
ORDER = {'mum': [1, 5, 2, 8, 3, 4, 6, 7], 'kane': [8, 6, 2, 3, 4, 7, 1, 1]}   # rhubarb shape -> sheet cell, for sheets not drawn in A..H order
# mouth sheets: column starts, row starts, cell size, closed-mouth centre/width/angle inside a cell,
# and (optional) the patch window around that centre: up, down, left, right, ellipse rx, ry, dy
SHEETS = {
  'fast': ([85, 477, 868], [21, 439, 858], (296, 382), (126, 258), 187.0, 0.0, (56, 84, 104, 108, 98, 66, 18)),
  'dre': ([117, 491, 870], [13, 426, 842], (292, 392), (173, 253), 154.0, -7.0),
  'lou': ([67, 452, 838], [4, 425, 843], (356, 406), (161, 283), 134.0, -2.6, (48, 84, 80, 80, 76, 66, 20)),
  # Mum's sheet was drawn in a different order (closed, pressed, ah, oh, oo, teeth, f/v, l, wide): see ORDER
  'mum': ([71, 460, 849], [7, 424, 842], (330, 400), (194, 270), 83.0, 0.0, (40, 92, 78, 78, 74, 70, 22)),
  # Boss Man has a moustache right on top of the mouth: the patch carries it, and the scale
  # reference (SRC_W) is the moustache width, not the small closed mouth.
  'kane': ([78, 470, 862], [17, 435, 853], (314, 380), (155, 281), 124.0, 0.0, (34, 84, 96, 96, 90, 66, 20)),
  'boss': ([51, 443, 861], [6, 424, 842], (346, 405), (178, 266), 135.0, 0.0, (84, 104, 118, 118, 112, 104, 18)),
}
PATCH = (62, 94, 122, 126, 120, 74, 22)   # default window: up, down, left, right, ellipse rx, ry, dy
# poses: character, mouth centre, mouth width, angle (deg), mirror the mouths
POSES = {
  'fast_hype': ('fast', (487, 338), 240, -11.8, True), 'fast_talk': ('fast', (517, 309), 200, 8.6, False), 'fast_point': ('fast', (461, 370), 225, -8.5, False),
  'dre_sit': ('dre', (544, 377), 211, -9.8, False), 'dre_cross': ('dre', (544, 294), 175, -11.8, False), 'dre_ask': ('dre', (524, 312), 212, -3.0, False),
  'lou_lean': ('lou', (426, 397), 161, -7.8, False), 'lou_phone': ('lou', (458, 450), 202, -4.8, False), 'lou_smell': ('lou', (510, 458), 151, 7.5, False),
  # episode 2
  'lou_wide': ('lou', (517, 368), 150, -8.8, False), 'lou_sweat': ('lou', (528, 399), 146, -4.6, False),
  'fast_menu': ('fast', (567, 348), 209, 6.9, False),
  'boss_talk': ('boss', (518, 590), 248, 0.0, False), 'boss_cross': ('boss', (517, 518), 238, 0.0, False),
  # episode 3
  'lou_chips': ('lou', (505, 415), 150, -3.0, False), 'fast_chips': ('fast', (517, 352), 135, 4.0, False),
  'boss_door': ('boss', (460, 366), 190, -8.0, False),
  # episode 4
  # episode 4 v2
  'mum_letter': ('mum', (411, 361), 76, 4.0, False), 'mum_stand': ('mum', (600, 313), 100, 0.0, False), 'mum_env': ('mum', (495, 296), 90, 0.0, False),
  'dre_caught': ('dre', (556, 507), 128, 0.0, False), 'dre_give': ('dre', (591, 330), 128, -6.0, False),
  'lou_sneak': ('lou', (431, 484), 118, -3.0, False), 'fast_sneak': ('fast', (381, 374), 128, -6.0, False),
  'fast_kneel': ('fast', (568, 439), 135, 0.0, False), 'lou_wave': ('lou', (476, 378), 122, -4.0, False),
  'lou_crouch': ('lou', (510, 650), 98, -9.0, False), 'fast_crouch': ('fast', (787, 487), 128, -14.0, False),
  'dre_scrub': ('dre', (618, 604), 120, 4.0, False), 'dre_tired': ('dre', (544, 294), 175, -11.8, False), 'lou_mop': ('lou', (474, 467), 112, -6.0, False),
}
POSES.update({  # episode 5
  'kane_rip': ('kane', (540, 306), 112, -16.0, False), 'kane_bead': ('kane', (467, 270), 100, -12.0, False),
  'kane_film': ('kane', (532, 254), 95, -8.0, False), 'kane_shock': ('kane', (505, 400), 58, 0.0, False),
  'kane_back': ('kane', (367, 326), 64, 0.0, False), 'lou_shock': ('lou', (442, 404), 80, -7.0, False),
  'dre_step': ('dre', (517, 354), 105, -12.0, False), 'fast_film': ('fast', (446, 288), 128, -8.0, False),
})
FEATHER = {'kane': 0.55}
# poses whose drawn closed mouth is wider than the pasted mouths: paint it out (ellipse cx, cy, rx, ry, deg) on the talking frames
CLEAN = {'fast_film': (452, 285, 104, 26, -9.0)}
SKIN_ABOVE = {'kane_shock', 'kane_back', 'lou_shock'}   # collar/hand right under the mouth: sample cheek skin above it
CELLS = {}
for who, (cs, rs, (cw, ch), *_r) in SHEETS.items():
    sh = Image.open(f'{A}/{who}_mouths.png').convert('RGBA')
    CELLS[who] = [sh.crop((c, r, c + cw, r + ch)) for r in rs for c in cs]

def skin_median(img, box):
    a = np.array(img.crop(box).convert('RGBA')).reshape(-1, 4).astype(float)
    a = a[(a[:, 3] > 200) & (a[:, :3].sum(1) > 120) & (a[:, :3].sum(1) < 420) & (a[:, 0] > a[:, 2] + 20)]
    return np.median(a[:, :3], 0)

def patch(who, k):
    c = np.array(CELLS[who][k]).astype(float)
    (cx0, cy0), H, W = SHEETS[who][3], c.shape[0], c.shape[1]
    up, dn, lf, rt, erx, ery, edy = SHEETS[who][6] if len(SHEETS[who]) > 6 else PATCH
    y0, y1, x0, x1 = max(0, cy0 - up), min(H, cy0 + dn), max(0, cx0 - lf), min(W, cx0 + rt)
    p = c[y0:y1, x0:x1].copy()
    yy, xx = np.mgrid[y0:y1, x0:x1]
    e = ((xx - cx0) / erx) ** 2 + ((yy - (cy0 + edy)) / ery) ** 2
    p[:, :, 3] = p[:, :, 3] * np.clip((1.0 - e) / FEATHER.get(who, 0.18), 0, 1)
    return p, (cx0 - x0, cy0 - y0)

meta = {}
ONLY = sys.argv[1:]
for name, (who, mc, mw, ang, mirror) in POSES.items():
    if ONLY and name not in ONLY: continue
    pose = Image.open(f'{A}/{name}.png').convert('RGBA')
    SRC_W, src_ang = SHEETS[who][4], SHEETS[who][5]
    sheet_skin = skin_median(CELLS[who][0], (SHEETS[who][3][0] - 70, SHEETS[who][3][1] + 15, SHEETS[who][3][0] + 70, SHEETS[who][3][1] + 60))
    P = np.array(pose).astype(float)
    pskin = skin_median(pose, (mc[0] - 80, mc[1] - 70, mc[0] + 80, mc[1] - 20) if name in SKIN_ABOVE else (mc[0] - 80, mc[1] + 15, mc[0] + 80, mc[1] + 60))
    # face mask: flood fill of non-outline pixels from above and below the mouth line, inside the head
    lum = P[:, :, :3].mean(2)
    free = (lum > 45) & (P[:, :, 3] > 200)
    lab, _ = ndimage.label(free)
    seeds = [(mc[1] - 25, mc[0]), (mc[1] + 30, mc[0]), (mc[1] - 25, mc[0] - 50), (mc[1] + 30, mc[0] + 50)]
    face = np.zeros_like(free)
    for sy, sx in seeds:
        if lab[sy, sx]: face |= lab == lab[sy, sx]
    face = ndimage.binary_dilation(face, iterations=6) & (P[:, :, 3] > 200)
    face = ndimage.binary_erosion(face, iterations=2)
    fmask = Image.fromarray((face * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    talkbase = pose
    if name in CLEAN:
        cx_, cy_, rx_, ry_, dg = CLEAN[name]; yy_, xx_ = np.mgrid[0:P.shape[0], 0:P.shape[1]]; r_ = np.radians(dg)
        u_ = ((xx_ - cx_) * np.cos(r_) + (yy_ - cy_) * np.sin(r_)) / rx_; w_ = (-(xx_ - cx_) * np.sin(r_) + (yy_ - cy_) * np.cos(r_)) / ry_
        Q = P.copy(); m_ = (u_ ** 2 + w_ ** 2 < 1) & (P[:, :, :3].mean(2) < 110)
        m_ = ndimage.binary_dilation(m_, iterations=3) & (u_ ** 2 + w_ ** 2 < 1.4); Q[m_, :3] = pskin
        talkbase = Image.fromarray(Q.astype(np.uint8), 'RGBA')
    s = mw / SRC_W
    for v, k in VIS.items():
        p, (cx, cy) = patch(who, ORDER[who][k] if who in ORDER else k)
        p[:, :, :3] = np.clip(p[:, :, :3] + (pskin - sheet_skin) * (p[:, :, :3].mean(2, keepdims=True) > 60), 0, 255)
        if name in CLEAN:   # flat skin round the pasted mouth (no stubble halo) and nothing from above the lip
            lu = p[:, :, :3].mean(2); sk = (p[:, :, 0] > p[:, :, 1] + 25) & (lu > 45) & (p[:, :, 0] < 215) & (p[:, :, 1] > 25)
            p[sk, :3] = pskin; p[:max(0, int(cy) - 30), :, 3] = 0
        im = Image.fromarray(p.astype(np.uint8), 'RGBA')
        if mirror: im = im.transpose(Image.FLIP_LEFT_RIGHT); cx = im.width - cx
        im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS); cx *= s; cy *= s
        big = Image.new('RGBA', (im.width * 3, im.height * 3), (0, 0, 0, 0)); big.paste(im, (im.width, im.height))
        big = big.rotate(-(ang - (-src_ang if mirror else src_ang)), resample=Image.BICUBIC, center=(im.width + cx, im.height + cy))
        layer = Image.new('RGBA', pose.size, (0, 0, 0, 0))
        layer.paste(big, (int(mc[0] - (im.width + cx)), int(mc[1] - (im.height + cy))), big)
        la = np.array(layer).astype(float); la[:, :, 3] *= np.array(fmask).astype(float) / 255
        out = talkbase.copy(); out.alpha_composite(Image.fromarray(la.astype(np.uint8)))
        out.save(f'{O}/{name}_{v}.png', optimize=True)
    # blink: fill the eye whites above the mouth with skin and draw a closed-lid line
    white = (P[:, :, :3].min(2) > 205) & (P[:, :, 3] > 200)
    white[mc[1] - 40:, :] = False; white[:max(0, mc[1] - 260), :] = False
    lab, n = ndimage.label(white)
    sizes = ndimage.sum(white, lab, range(1, n + 1))
    keep = [i + 1 for i in np.argsort(sizes)[::-1][:2] if sizes[i] > 400]
    bl = Image.new('RGBA', pose.size, (0, 0, 0, 0)); d = ImageDraw.Draw(bl)
    m = np.isin(lab, keep); m = ndimage.binary_dilation(m, iterations=3)
    arr = np.array(bl); arr[m] = list(pskin.astype(int)) + [255]; bl = Image.fromarray(arr); d = ImageDraw.Draw(bl)
    for i in keep:
        ys, xs = np.where(lab == i)
        y = int(np.median(ys)) + 6
        d.line([(xs.min() + 4, y - 4), ((xs.min() + xs.max()) // 2, y + 6), (xs.max() - 4, y - 4)], fill=(20, 18, 16, 255), width=9, joint='curve')
    bl.save(f'{O}/{name}_blink.png', optimize=True)
    pose.save(f'{O}/{name}_X.png', optimize=True)
    meta[name] = {'mouth': mc, 'eyes': len(keep)}
    print(name, 'skin', pskin.round(), 'eyes', len(keep), flush=True)
old = json.load(open(f'{O}/meta.json')) if os.path.exists(f'{O}/meta.json') else {}
old.update(meta); json.dump(old, open(f'{O}/meta.json', 'w'))
