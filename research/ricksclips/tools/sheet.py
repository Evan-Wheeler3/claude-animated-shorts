# usage: sheet.py out.jpg cols width img...
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
ims = [Image.open(f) for f in fs]; h = int(ims[0].height * w / ims[0].width)
rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (cols * w, rows * h), 'white'); d = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w, (i // cols) * h; S.paste(im.resize((w, h)), (x, y))
    lab = f.rsplit('/', 1)[1].split('.')[0]; d.rectangle([x, y, x + 46, y + 14], fill='black'); d.text((x + 2, y + 1), lab, fill='yellow')
S.save(out, quality=85)
