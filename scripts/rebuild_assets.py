from PIL import Image, ImageDraw, ImageFilter
import json
import os

ASSETS = os.path.join(os.path.dirname(__file__), '..', 'assets')
src = Image.open(os.path.join(ASSETS, 'stadium-bg-original.png')).convert('RGBA')
w, h = src.size

# Calibrated regions on 576×1024 creative
REGIONS = {
    'goal': (158, 368, 418, 500),
    'product': (210, 418, 366, 524),
    'ball': (228, 792, 348, 912),
}

# Export sprites
src.crop(REGIONS['product']).save(os.path.join(ASSETS, 'product-keeper.png'))

ball_crop = src.crop(REGIONS['ball'])
bw, bh = ball_crop.size
size = max(bw, bh)
sq = Image.new('RGBA', (size, size), (0, 0, 0, 0))
sq.paste(ball_crop, ((size - bw) // 2, (size - bh) // 2))
mask = Image.new('L', (size, size), 0)
draw = ImageDraw.Draw(mask)
r = int(min(bw, bh) * 0.46)
draw.ellipse((size // 2 - r, size // 2 - r, size // 2 + r, size // 2 + r), fill=255)
sq.putalpha(mask)
sq.save(os.path.join(ASSETS, 'ball-sprite.png'))

# Clean background — remove baked-in product and ball
bg = src.copy()
for name, box in [('product', REGIONS['product']), ('ball', REGIONS['ball'])]:
    x1, y1, x2, y2 = box
    pw, ph = x2 - x1, y2 - y1

    if name == 'product':
        sample = src.crop((x1 - int(pw * 0.1), y1 - int(ph * 0.85), x2 + int(pw * 0.1), y1))
    else:
        sample = src.crop((x1 - int(pw * 0.2), y2, x2 + int(pw * 0.2), min(h, y2 + int(ph * 1.1))))

    patch = sample.resize((pw, ph), Image.Resampling.LANCZOS)
    m = Image.new('L', (pw, ph), 0)
    md = ImageDraw.Draw(m)
    if name == 'ball':
        md.ellipse((pw * 0.05, ph * 0.05, pw * 0.95, ph * 0.95), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(3))
    else:
        md.rectangle((0, 0, pw, ph), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(1))

    region = bg.crop(box)
    comp = Image.composite(patch, region, m)
    bg.paste(comp, box)

bg.convert('RGB').save(os.path.join(ASSETS, 'stadium-bg.png'), quality=96)

norm = {}
for k, v in REGIONS.items():
    norm[k] = {
        'x': v[0] / w, 'y': v[1] / h,
        'w': (v[2] - v[0]) / w, 'h': (v[3] - v[1]) / h,
        'cx': (v[0] + v[2]) / 2 / w, 'cy': (v[1] + v[3]) / 2 / h
    }

print(json.dumps(norm, indent=2))
