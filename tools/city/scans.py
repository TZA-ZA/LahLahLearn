"""Packs photographed surfaces (scans, CC0) for the city.
Each surface becomes two pictures: colour, and "shape" (red, green: which way it leans; blue: how high it is).
    python3 -I tools/city/scans.py <folder with the scans>
The folder holds the collections named in src/city/SCANS.md."""
import glob, os, sys
import numpy as np
from PIL import Image

HOME, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/city')
# name in the city, name of the scan, keep of the own colour (0 to 1), target brightness (linear) or None, tint
LIST = [
    ('asphalt', 'concrete_floor_01', .25, .105, None),
    ('paving', 'floor_tiles_08', .45, .30, None),
    ('concrete', 'concrete_wall_008', .5, .34, None),
    ('plaster', 'beige_wall_002', .0, .62, None),
    ('brick', 'brick_floor_003', 1., .17, (1.25, .95, .85)),
    ('lawn', 'concrete_moss', .95, .13, (.92, 1.05, .8)),
    ('sand', 'concrete_floor_03', .5, .46, (1.12, 1., .8)),
    ('cliff', 'cliff_side', .42, .17, None),
    ('jungle', 'aerial_rocks_04', .85, .085, (.85, 1.05, .8)),
    ('clayroof', 'clay_roof_tiles_02', .85, None, None),
    ('slate', 'grey_roof_01', .8, .10, None),
    ('panels', 'concrete_slab_wall', .5, .42, None),
    ('sheet', 'asbestos_sheet_02', .15, .40, None),
    ('cobble', 'cobblestone_pavement', .8, .25, None),
    ('granite', 'granite_tile', .7, .16, None),
    ('bark', 'defense_wall_02', .55, .13, None),
    ('mountain', 'aerial_rocks_02', .7, .13, (.95, 1.02, .9)),
    ('terracotta', 'terracotta_floor_tiles', .9, .13, (1.1, 1.05, 1.)),
]
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)


def find(scan, *kinds):
    for k in kinds:
        f = glob.glob(f'{HOME}/**/{scan}/**/{scan}{k}', recursive=True) + glob.glob(f'{HOME}/**/{scan}/{scan}{k}', recursive=True)
        if f:
            return np.asarray(Image.open(sorted(f)[0]).convert('RGB').resize((1024, 1024), Image.LANCZOS), float) / 255
    return None


for big in (1024, 512):
    d = f'{OUT}/{"scans" if big == 1024 else "scans-small"}'
    os.makedirs(d, exist_ok=True)
    total = 0
    for name, scan, keep, bright, tint in LIST:
        c = find(scan, '_diff_1k.jpg', '_col_1_1k.jpg', '_col_1k.jpg', '_col_01_1k.jpg', '_diffuse_1k.jpg')
        n = find(scan, '_nor_gl_1k.jpg')
        h = find(scan, '_disp_1k.jpg', '_displacement_1k.jpg')
        assert c is not None and n is not None, scan
        c = lin(c)
        g = c @ [.2126, .7152, .0722]
        c = g[..., None] + (c - g[..., None]) * keep
        if tint:
            c = c * np.array(tint)
        if bright:
            m = (c @ [.2126, .7152, .0722]).mean()
            c = c * bright / m
        if name == 'bark':  # rough stone, turned on its side and pulled long, is close to bark
            c, n = (np.rot90(np.repeat(x[:, :512], 2, 1)) for x in (c, n))
            n, h = np.dstack([1 - n[..., 1], n[..., 0], n[..., 2]]), np.rot90(np.repeat(h[:, :512], 2, 1))
        h = h[..., 0] if h is not None else g / g.max()
        if name not in ('cliff', 'jungle', 'mountain', 'clayroof', 'bark'):  # a flat thing is flat: only the small bumps stay
            f = np.fft.rfft2(h)
            k = np.hypot(np.fft.fftfreq(1024)[:, None], np.fft.rfftfreq(1024)[None]) * 1024
            h = np.fft.irfft2(f * (1 - np.exp(-(k / 5) ** 2)), (1024, 1024))
        lo, hi = np.percentile(h, [.5, 99.5])
        h = np.clip((h - lo) / max(1e-3, hi - lo), 0, 1)
        shape = np.dstack([n[..., 0], n[..., 1], h])
        size = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((big, big), Image.LANCZOS)
        a, b = f'{d}/{name}.webp', f'{d}/{name}-shape.jpg'
        size(srgb(np.clip(c, 0, 1))).save(a, quality=78 if big == 1024 else 84, method=6)
        size(shape).save(b, quality=72 if big == 1024 else 82, subsampling=0, optimize=True)
        total += os.path.getsize(a) + os.path.getsize(b)
    print(d, round(total / 1e6, 2), 'MB')
