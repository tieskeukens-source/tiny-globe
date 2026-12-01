# Lip-sync frames for a pose drawn with a wide-open laughing mouth (no paste-over possible):
# open shapes = the drawing, B = the mouth squashed up toward the lip, A/G/X-in-speech = mouth painted out with a grin line.
# usage: python3 tools/ai/open_mouth.py <pose> x0 y0 x1 y1 "x,y x,y ..." (bbox of the mouth, grin polyline)
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
name, x0, y0, x1, y1 = sys.argv[1], *map(int, sys.argv[2:6]); g = [tuple(map(int, p.split(','))) for p in sys.argv[6].split()]
(ax, ay), (bx, by), (cx, cy) = g[0], g[1], g[2]
grin = [((1-u)**2*ax + 2*(1-u)*u*bx + u*u*cx, (1-u)**2*ay + 2*(1-u)*u*by + u*u*cy) for u in np.linspace(0, 1, 30)]
im = Image.open(f'assets/ai/{name}.png').convert('RGBA'); P = np.array(im).astype(float)
box = P[y0:y1, x0:x1]
sk = box[(box[:, :, 0] > box[:, :, 2] + 60) & (box[:, :, 0] > 150) & (box[:, :, 1] > 80) & (box[:, :, 1] < 170)][:, :3]
skin = np.median(sk, 0)
d = np.abs(box[:, :, :3] - skin).sum(2)
m = ndimage.binary_fill_holes(d > 90); lab, n = ndimage.label(m)
m = lab == (np.argmax(ndimage.sum(m, lab, range(1, n + 1))) + 1)
m = ndimage.binary_dilation(m, iterations=2)
M = np.zeros(P.shape[:2], bool); M[y0:y1, x0:x1] = m
KEEP = int(sys.argv[7]) if len(sys.argv) > 7 else x0   # keep the dark face outline left of this x
M[:, :KEEP] &= ~(P[:, :KEEP, :3].mean(2) < 70)
closed = P.copy(); closed[M, :3] = skin; closed[M, 3] = 255
cl = Image.fromarray(closed.astype(np.uint8), 'RGBA'); ImageDraw.Draw(cl).line(grin, fill=(20, 16, 14, 255), width=8, joint='curve')
ys = np.where(M.any(1))[0]; top = ys.min()
half = closed.copy(); mm = Image.fromarray((M * 255).astype(np.uint8))
src = im.crop((x0, top, x1, y1)); msk = mm.crop((x0, top, x1, y1)); h = int((y1 - top) * 0.55)
half_im = Image.fromarray(half.astype(np.uint8), 'RGBA'); half_im.paste(src.resize((x1 - x0, h)), (x0, top), msk.resize((x1 - x0, h)))
for v in 'CDEFHX': im.save(f'public/ai/{name}_{v}.png')
for v in 'AG': cl.save(f'public/ai/{name}_{v}.png')
half_im.save(f'public/ai/{name}_B.png')
Image.new('RGBA', im.size).save(f'public/ai/{name}_blink.png')
print(name, 'skin', skin.round())
