# Thumbnail for THE BLOCK #2 "It's On Me": Lou sweating over the declined card, Boss Man unimpressed behind him.
# usage: python3 tools/ai/thumb2.py out/block/the_block_2_thumbnail.jpg
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 1920
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out/block/the_block_2_thumbnail.jpg'
BANG = 'public/fonts/Bangers-Regular.ttf'


def place(canvas, path, cx, bottom, scale, flip=False):
    im = Image.open(path).convert('RGBA')
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    w, h = int(im.width * scale), int(im.height * scale)
    im = im.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(im, (int(cx - w / 2), int(bottom - h)))


def stroked(d, xy, text, font, fill, stroke=(20, 18, 16), sw=16, anchor='mm'):
    d.text(xy, text, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


# ---- background: the counter, pushed back and darkened a little ----
bg = Image.open('public/ai/bg_shop2x.png').convert('RGBA')
crop = bg.crop((300, 700, 1750, 3072)).resize((W + 160, int((W + 160) * 2372 / 1450)), Image.LANCZOS)
c = Image.new('RGBA', (W, H), (18, 14, 26, 255))
c.alpha_composite(crop, (-80, H - crop.height + 120))
dark = Image.new('RGBA', (W, H), (25, 10, 20, 90))
c.alpha_composite(dark)

# the counter, then Boss Man leaning over it, unimpressed
fgc = Image.open('public/ai/shop_counter2x.png').convert('RGBA').crop((300, 700, 1750, 3072)).resize(crop.size, Image.LANCZOS)
c.alpha_composite(fgc, (-80, H - crop.height + 120))
place(c, 'public/ai/boss_cross_X.png', 872, 1180, 0.50)
# the red front of the counter once more, over Boss, so his cut-off waist disappears behind it
front = Image.open('public/ai/bg_shop2x.png').convert('RGBA').crop((300, 1566, 1750, 2270))
front = front.resize((crop.width, int(front.height * crop.width / front.width)), Image.LANCZOS)
c.alpha_composite(front, (-80, H - crop.height + 120 + int(866 * crop.width / 1450)))
# a pool of warm light so Lou pops off the background
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([60, 620, 900, 1700], fill=(255, 170, 60, 70))
c.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
# Lou, sweating, card in hand
place(c, 'public/ai/lou_sweat_X.png', 470, 1900, 1.06)

# ---- vignette ----
vg = Image.new('L', (W, H), 0)
ImageDraw.Draw(vg).ellipse([-260, -340, W + 260, H + 340], fill=255)
vg = vg.filter(ImageFilter.GaussianBlur(190))
c = Image.alpha_composite(c, Image.merge('RGBA', (*[Image.new('L', (W, H), 0)] * 3, Image.eval(vg, lambda v: 150 - int(v * 0.58)))))

d = ImageDraw.Draw(c)
big = ImageFont.truetype(BANG, 190)
mid = ImageFont.truetype(BANG, 118)
ban = ImageFont.truetype(BANG, 112)

# ---- top line ----
stroked(d, (W // 2, 215), 'CARD', big, (255, 214, 74), sw=20)
stroked(d, (W // 2, 390), 'DECLINED', big, (255, 92, 70), sw=20)
stroked(d, (W // 2, 520), 'TWICE.', mid, (253, 251, 245), sw=15)

# ---- bottom banner ----
txt = "WHO'S PAYING?"
tw = d.textlength(txt, font=ban)
x0, x1 = W / 2 - tw / 2 - 48, W / 2 + tw / 2 + 48
d.rounded_rectangle([x0, 1618, x1, 1790], 22, fill=(214, 38, 32), outline=(20, 18, 16), width=11)
stroked(d, (W // 2, 1706), txt, ban, (253, 251, 245), sw=0)

c.convert('RGB').save(OUT, quality=92, optimize=True)
print('wrote', OUT)
