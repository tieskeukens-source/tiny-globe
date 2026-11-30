# Put back drawn parts that sit IN FRONT of the mouth (a finger, a hand) after rig.py pasted the mouth shapes.
# usage: python3 tools/ai/keep_front.py <pose> x0 y0 x1 y1   (box in pose pixels taken from the original drawing)
import sys, glob
from PIL import Image
pose, box = sys.argv[1], tuple(int(v) for v in sys.argv[2:6])
src = Image.open(f'assets/ai/{pose}.png').convert('RGBA').crop(box)
for f in glob.glob(f'public/ai/{pose}_[A-HX].png'):
    im = Image.open(f).convert('RGBA'); im.paste(src, box[:2], src); im.save(f, optimize=True)
print('ok', pose)
