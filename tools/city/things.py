"""Turns free 3D models of real things (CC0, see src/city/SCANS.md) into one small file for the city: shapes of two
levels in public/city/things/shapes.bin, and their pictures packed into a few large ones beside it.

    pip install numpy pillow meshoptimizer
    MODELS=folder-with-glb-files python3 tools/city/things.py"""
import ctypes as ct, io, json, os, struct
import numpy as np
import meshoptimizer as mo
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../public/city/things')
SRC = os.environ['MODELS']
P_, Z_, F_ = ct.c_void_p, ct.c_size_t, ct.c_float
C_ = mo.simplifier.lib
C_.meshopt_simplifyWithAttributes.argtypes = [P_, P_, Z_, P_, Z_, Z_, P_, Z_, P_, Z_, P_, Z_, F_, ct.c_uint, P_]
C_.meshopt_simplifyWithAttributes.restype = Z_
C_.meshopt_simplifySloppy.argtypes = [P_, P_, Z_, P_, Z_, Z_, Z_, F_, P_]
C_.meshopt_simplifySloppy.restype = Z_

# name in the game: file, size in metres along an axis, faces near and far, dots of its picture, more
# turn: quarter turns around the up axis, so that its front looks to +z; part: only these boxes of the model are kept
T = dict(
    sofa=('Sofa_01', 'x', 1.95, 2600, 520, 256, {}), armchair=('modern_arm_chair_01', 'y', .86, 2400, 420, 256, {}), coffee=('modern_coffee_table_01', 'z', 1.15, 900, 220, 256, dict(turn=1)),
    cabinet=('modern_wooden_cabinet', 'x', 1.8, 2200, 300, 256, {}), shelf=('wooden_display_shelves_01', 'y', 1.75, 1400, 300, 256, dict(turn=1)), plant=('potted_plant_02', 'y', .62, 2600, 500, 256, dict(leaf=1)),
    cactus=('potted_plant_04', 'y', .2, 900, 160, 128, dict(leaf=1)), rug=('persian_rug', 'x', 2.6, 300, 60, 512, {}), lamp=('modern_floor_lamp', 'y', 1.6, 1100, 200, 128, {}), fan=('ceiling_fan', 'x', 1.25, 1300, 260, 128, {}),
    cooler=('wall_air_conditioner', 'x', .85, 900, 160, 256, {}), picture=('fancy_picture_frame_01', 'x', .95, 400, 60, 256, {}), clock=('wall_clock', 'x', .32, 900, 120, 256, dict(turn=0)),
    curtain=('window_curtains', 'y', 1.75, 2400, 500, 256, {}), phone=('smartphone', 'y', .15, 500, 60, 128, dict(turn=2)), aid=('first_aid_kit', 'x', .3, 900, 160, 256, dict(green=1)), fridge=('refrigerator', 'y', 1.72, 1200, 200, 256, {}),
    stove=('electric_stove', 'y', .9, 1900, 300, 512, {}), sink=('kitchen_sink', 'x', .95, 1500, 260, 256, {}), toaster=('electric_toaster', 'z', .3, 900, 140, 256, dict(turn=1)), dining=('WoodenTable_01', 'x', 1.75, 900, 200, 256, {}),
    chair=('dining_chair_02', 'y', 1.0, 1700, 300, 256, {}), board=('wooden_cutting_board', 'x', .38, 400, 60, 256, {}), plate=('carved_wooden_plate', 'x', .24, 500, 80, 128, dict(paint=(.93, .92, .88))), mug=('coffee_mug', 'y', .1, 700, 90, 128, {}),
    milk=('milk_carton', 'y', .24, 500, 60, 256, {}), bread=('bread_loaf', 'x', .24, 700, 100, 256, {}), bananas=('bananas', 'y', .1, 900, 120, 256, dict(part=((.55, 1.01), (0, 1), (0, 1)))), apple=('food_apple_01', 'x', .08, 500, 70, 128, {}),
    egg=('chicken_egg', 'y', .058, 260, 40, 64, {}), pot=('pot_enamel_01', 'x', .3, 1300, 200, 256, {}), bin=('wheeled_trash_bin', 'y', 1.0, 1500, 260, 256, dict(grey=1)), broom=('plastic_broom', 'y', 1.3, 700, 120, 128, {}), dustpan=('dustpan', 'z', .32, 500, 80, 128, {}),
    toilet=('porcelain_toilet', 'y', .76, 1500, 240, 128, {}), basin=('pedestal_sink', 'y', 1.0, 1700, 260, 256, {}), bath=('freestanding_bathtub', 'x', 1.6, 900, 160, 128, {}), washer=('washing_machine', 'y', .85, 1700, 240, 256, {}),
    paper=('toilet_paper_roll', 'y', .1, 400, 60, 64, {}), cleaner=('multi_cleaner_bottle', 'y', .26, 700, 90, 256, {}), wardrobe=('wardrobe', 'y', 1.95, 1200, 180, 256, {}), side=('side_table_01', 'y', .5, 600, 120, 256, {}),
    alarm=('alarm_clock_01', 'y', .13, 1100, 120, 256, {}), desklamp=('desk_lamp_arm_01', 'y', .5, 1400, 220, 128, dict(turn=1)), bag=('school_backpack', 'y', .42, 1600, 260, 256, {}), books=('stack_of_books', 'x', .24, 600, 90, 256, {}),
    teddy=('brown_teddy_bear', 'y', .34, 1300, 200, 256, {}), ball=('football', 'y', .22, 700, 100, 256, dict(part=((.45, 1.01), (0, 1), (0, 1)))), schair=('SchoolChair_01', 'y', .82, 1300, 240, 128, dict(turn=1)), globe=('desk_globe', 'y', .33, 1100, 160, 256, {}),
    bottle=('plastic_bottle_gallon', 'y', .24, 500, 70, 128, dict(paint=(.75, .85, .92))), box=('cardboard_box_01', 'x', .42, 500, 40, 256, {}), can=('russian_food_cans_01', 'y', .11, 400, 60, 128, {}), jar=('glass_mason_jar', 'y', .15, 500, 70, 128, {}),
    extinguisher=('korean_fire_extinguisher_01', 'y', .55, 1500, 220, 256, {}), pendant=('modern_ceiling_lamp_01', 'y', .75, 800, 140, 128, {}), pillows=('throw_pillows_01', 'x', .8, 1100, 200, 256, {}), night=('painted_wooden_nightstand', 'y', .5, 470, 120, 256, {}),
    spoon=('wooden_spoon', 'z', .2, 300, 50, 64, dict(paint=(.75, .76, .78), metal=1)), can2=('watering_can_metal_01', 'z', .42, 1300, 200, 256, dict(turn=1)),
    shoes=('pair_of_shoes', 'z', .22, 700, 110, 128, {}), basket=('wicker_basket_01', 'x', .5, 7000, 2600, 256, {}), bookcase=('wooden_bookshelf_worn', 'y', 1.7, 700, 200, 256, {}), rubbish=('trashbag', 'y', .4, 900, 160, 128, {}),
    kettle=('vintage_electric_kettle', 'y', .27, 900, 160, 128, {}), fork=('stainless_steel_dinner_fork', 'y', .19, 300, 50, 64, {}), orange=('navel_orange', 'x', .08, 400, 60, 64, {}), pan=('brass_pan_01', 'x', .42, 700, 120, 128, {}),
    # out in the streets
    aircon=('exterior_aircon_unit', 'x', .95, 700, 120, 256, {}), hydrant=('fire_hydrant', 'y', .72, 900, 160, 128, {}),
    bollard=('steel_street_bollard', 'y', .9, 300, 80, 64, {}),
    bench=('park_bench', 'x', 1.6, 2000, 648, 256, {}), cone=('traffic_cone', 'y', .72, 500, 144, 256, {}), cafe=('outdoor_table_chair_set_01', 'y', .86, 2800, 864, 256, {}), parasol=('patio_umbrella', 'y', 2.5, 1300, 468, 256, {}),
    planter=('planter_box_02', 'x', 1.5, 700, 288, 256, {}), scooter=('modern_commuter_scooter', 'z', 1.8, 3000, 1008, 256, {}), bike=('roadster_bicycle', 'z', 1.75, 3400, 1080, 256, {}), foodcart=('street_food_cart', 'y', 2.35, 3000, 1008, 512, {}),
    stall=('market_stall', 'y', 2.5, 2400, 828, 256, {}), slide=('playground_slide', 'z', 3.3, 2200, 756, 256, {}), fountain=('stone_garden_fountain', 'y', 2.9, 3000, 1008, 512, {}), dog=('golden_retriever_dog', 'z', .95, 2600, 756, 256, {}),
    pigeon=('city_pigeon', 'z', .3, 700, 110, 128, {}), postclock=('post_street_clock', 'y', 3.6, 1800, 576, 256, {}), croissant=('croissant', 'x', .16, 400, 70, 128, {}), till=('CashRegister_01', 'z', .5, 1700, 260, 256, {}),
    picnic=('wooden_picnic_table', 'z', 1.9, 1700, 576, 256, {}), ring=('lifebuoy', 'y', .72, 700, 130, 256, {}), pumpkin=('orange_pumpkin', 'y', .26, 600, 100, 128, {}),
)
AXIS = dict(x=0, y=1, z=2)
KIND = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
MANY = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def load(path):
    """all triangles of a model: corners, directions, places on the picture, number of the material"""
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    g = json.loads(b[20:20 + n])
    raw = b[20 + n + 8:]

    def view(i):
        v = g['bufferViews'][i]
        return raw[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']], v.get('byteStride')

    def acc(i):
        a = g['accessors'][i]
        d, stride = view(a['bufferView'])
        t, m = np.dtype(KIND[a['componentType']]), MANY[a['type']]
        d = d[a.get('byteOffset', 0):]
        if stride and stride != t.itemsize * m:
            x = np.stack([np.frombuffer(d, t, m, k * stride) for k in range(a['count'])])
        else:
            x = np.frombuffer(d, t, a['count'] * m).reshape(-1, m)
        x = x.astype(np.float64)
        if a.get('normalized'):
            x = np.maximum(x / np.iinfo(t).max, -1)
        return x
    V, N, U, F, M = [], [], [], [], []
    base = 0

    def walk(i, mat):
        nonlocal base
        q = g['nodes'][i]
        L = np.eye(4)
        if 'matrix' in q:
            L = np.array(q['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = q.get('rotation', (0, 0, 0, 1))
            R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            L[:3, :3] = R * np.array(q.get('scale', (1, 1, 1)))
            L[:3, 3] = q.get('translation', (0, 0, 0))
        mat = mat @ L
        if 'mesh' in q:
            for p in g['meshes'][q['mesh']]['primitives']:
                a = p['attributes']
                v = acc(a['POSITION'])
                v = v @ mat[:3, :3].T + mat[:3, 3]
                k = np.linalg.inv(mat[:3, :3])
                f = acc(p['indices']).astype(int).reshape(-1, 3) if 'indices' in p else np.arange(len(v)).reshape(-1, 3)
                if np.linalg.det(mat[:3, :3]) < 0:
                    f = f[:, ::-1]
                m = g['materials'][p['material']] if 'material' in p else {}
                uv = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.full((len(v), 2), .5)
                tr = m.get('pbrMetallicRoughness', {}).get('baseColorTexture', {}).get('extensions', {}).get('KHR_texture_transform')
                if tr:
                    uv = uv * np.array(tr.get('scale', (1, 1))) + np.array(tr.get('offset', (0, 0)))
                V.append(v), U.append(uv), F.append(f + base), M.append(np.full(len(f), p.get('material', 0)))
                N.append(unit(acc(a['NORMAL']) @ k) if 'NORMAL' in a else np.zeros_like(v))
                base += len(v)
        for c in q.get('children', ()):
            walk(c, mat)
    for i in g['scenes'][g.get('scene', 0)]['nodes']:
        walk(i, np.eye(4))

    def image(t):
        t = g['textures'][t['index']]
        s = t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source'))
        return Image.open(io.BytesIO(view(g['images'][s]['bufferView'])[0]))
    return np.concatenate(V), np.concatenate(N), np.concatenate(U), np.concatenate(F), np.concatenate(M), g.get('materials', [{}]), image


def simpler(V, N, U, F, want, rough=False):
    if want >= len(F):
        return F
    ix, v = F.astype(np.uint32).ravel().copy(), V.astype(np.float32).copy()
    att = np.concatenate([N * .35, U * (2. if rough else 6.)], 1).astype(np.float32)
    w, dst = np.ones(5, np.float32), np.zeros_like(ix)
    n = C_.meshopt_simplifyWithAttributes(dst.ctypes.data, ix.ctypes.data, len(ix), v.ctypes.data, len(v), 12, att.ctypes.data, 20, w.ctypes.data, 5, None, want * 3, .6 if rough else .02, 0, None)
    if not rough and n > want * 3 * 3:
        n = C_.meshopt_simplifyWithAttributes(dst.ctypes.data, ix.ctypes.data, len(ix), v.ctypes.data, len(v), 12, att.ctypes.data, 20, w.ctypes.data, 5, None, want * 6, .12, 0, None)
    if rough and n > want * 3 * 2.5:
        dst[:] = 0
        n = C_.meshopt_simplifySloppy(dst.ctypes.data, ix.ctypes.data, len(ix), v.ctypes.data, len(v), 12, want * 3, .6, None)
    return dst[:n].reshape(-1, 3).astype(int)


lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)


def picture(m, image, size, o):
    """colour in rgb, roughness in the fourth part; also says whether it is metal"""
    p = m.get('pbrMetallicRoughness', {})
    c = np.array(p.get('baseColorFactor', (1, 1, 1, 1)), float)[:3]
    col = np.ones((size, size, 3)) * c
    if 'baseColorTexture' in p:
        col = lin(np.asarray(image(p['baseColorTexture']).convert('RGB').resize((size, size), Image.LANCZOS), float) / 255) * c
    r, mt = np.full((size, size), p.get('roughnessFactor', 1.)), np.full((size, size), p.get('metallicFactor', 1.))
    if 'metallicRoughnessTexture' in p:
        q = np.asarray(image(p['metallicRoughnessTexture']).convert('RGB').resize((size, size), Image.LANCZOS), float) / 255
        r, mt = r * q[..., 1], mt * q[..., 2]
    if 'occlusionTexture' in m:
        try:
            ao = np.asarray(image(m['occlusionTexture']).convert('RGB').resize((size, size), Image.LANCZOS), float)[..., 0] / 255
            col = col * (.35 + .65 * ao)[..., None]
        except Exception:
            pass
    if 'paint' in o:
        l = col @ [.2126, .7152, .0722]
        col = np.clip(l / np.median(l), .5, 1.25)[..., None] * np.array(o['paint'])
    if o.get('green'):  # the usual sign for first aid is white on green
        white = np.clip(col.min(-1, keepdims=True) / np.maximum(col.max(-1, keepdims=True), .01) * 1.6 - .4, 0, 1)
        col = col[..., [1, 0, 2]] * [1, .55, 1.6] * (1 - white) + white * .85
    if o.get('grey'):  # gets its colour in the game
        l = col @ [.2126, .7152, .0722]
        col = np.repeat(np.clip(l / np.quantile(l, .8) * .8, 0, 1)[..., None], 3, -1)
    return np.concatenate([srgb(np.clip(col, 0, 1)), np.clip(r, .04, 1)[..., None]], -1), mt


# ---- shapes
FMT = [('p', '<i2', 3), ('is', 'u1'), ('m', 'u1'), ('n', 'i1', 3), ('x', 'u1'), ('uv', '<u2', 2)]
info, blob, tiles, items = {}, b'', [], []
for name, (file, axis, size, near, far, dots, o) in T.items():
    V, N, U, F, M, mats, image = load(f'{SRC}/{file}.glb')
    if 'part' in o:
        lo, hi = V.min(0), V.max(0)
        c = (V[F].mean(1) - lo) / np.maximum(hi - lo, 1e-9)
        keep = np.all([(c[:, i] >= o['part'][i][0]) & (c[:, i] <= o['part'][i][1]) for i in range(3)], 0)
        F, M = F[keep], M[keep]
        used, inv = np.unique(F.ravel(), return_inverse=True)
        V, N, U, F = V[used], N[used], U[used], inv.reshape(-1, 3)
    for _ in range(o.get('turn', 0)):
        V, N = V[:, [2, 1, 0]] * [1, 1, -1], N[:, [2, 1, 0]] * [1, 1, -1]
    lo, hi = V.min(0), V.max(0)
    a = AXIS[axis]
    if o.get('turn', 0) % 2 and axis in 'xz':
        a = 2 - a
    k = size / (hi - lo)[a]
    V = (V - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k
    if (np.abs(N).sum(1) < .1).any():
        n = np.zeros_like(V)
        c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        for i in range(3):
            np.add.at(n, F[:, i], c)
        N = unit(n)
    first = len(tiles)
    metal, base = {}, {}
    for m in np.unique(M):
        img, mt = picture(mats[m] if m < len(mats) else {}, image, dots, o)
        f = np.unique(F[M == m].ravel())
        u = U[f]
        # whole numbers in front of the point only say how often a picture repeats
        U[f] = np.where((u.min(0) < -.01) | (u.max(0) > 1.01), u - np.floor(u), u)
        base[m] = len(tiles)
        tiles.append((dots, img, mt))
    corner_m = np.zeros(len(V), int)
    corner_m[F.ravel()] = np.repeat(M, 3)
    scale = np.abs(V).max() / 32000
    res = []
    parts = []
    # every material keeps its share of the faces
    lists = [[], []]
    for m in np.unique(M):
        fm = F[M == m]
        for i, want in enumerate((near, far)):
            lists[i].append(simpler(V, N, U, fm, max(12, int(want * len(fm) / len(F))), i > 0))
    lists = [np.concatenate(l) for l in lists]
    used, inv = np.unique(np.concatenate([l.ravel() for l in lists]), return_inverse=True)
    items.append(dict(name=name, V=V[used], N=N[used], U=np.clip(U[used], 0, 1), m=corner_m[used], base=base, lists=[inv[:lists[0].size], inv[lists[0].size:]], scale=scale, leaf=o.get('leaf', 0), metal=o.get('metal', 0)))

# ---- pictures: squares of 64 to 512 dots in layers of 1024
order = sorted(range(len(tiles)), key=lambda i: -tiles[i][0])
SIDE, layers, free, where = 1024, [], [], {}
for i in order:
    s = tiles[i][0]
    k = next((q for q, f in enumerate(free) if f[1] == s), None)
    if k is None:
        # cuts a larger free square into four, as often as needed
        big = [q for q, f in enumerate(free) if f[1] > s]
        if not big:
            layers.append((np.zeros((SIDE, SIDE, 4)), np.zeros((SIDE, SIDE))))
            free.append(((len(layers) - 1, 0, 0), SIDE))
            big = [len(free) - 1]
        q = min(big, key=lambda b: free[b][1])
        (l, x, y), size = free.pop(q)
        while size > s:
            size //= 2
            free += [((l, x + size, y), size), ((l, x, y + size), size), ((l, x + size, y + size), size)]
        at = (l, x, y)
    else:
        at = free.pop(k)[0]
    l, x, y = at
    layers[l][0][y:y + s, x:x + s] = tiles[i][1]
    layers[l][1][y:y + s, x:x + s] = tiles[i][2]
    where[i] = at
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    os.remove(f'{OUT}/{f}')
for i, (c, _) in enumerate(layers):
    Image.fromarray(np.round(np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{i}.webp', quality=84, method=6, exact=True, alpha_quality=70)
for q in items:
    n = len(q['V'])
    z = np.zeros(n, FMT)
    z['p'], z['n'] = np.round(q['V'] / q['scale']), np.round(unit(q['N']) * 127)
    for m, t in q['base'].items():
        s, img, mt = tiles[t]
        l, x, y = where[t]
        on = q['m'] == m
        u = q['U'][on]
        # half a dot away from the edge, or the neighbour shines through
        u = np.clip(u, 1.5 / s, 1 - 1.5 / s)
        z['uv'][on] = np.round(np.stack([(x + u[:, 0] * s) / SIDE, 1 - (y + u[:, 1] * s) / SIDE], 1) * 65535)
        z['is'][on] = l
        px = np.clip((u * s).astype(int), 0, s - 1)
        z['m'][on] = np.round(np.clip(mt[px[:, 1], px[:, 0]] if not q['metal'] else .9, 0, 1) * 200) + (0 if not q['leaf'] else 0)
    z['x'] = q['leaf']
    at = len(blob)
    blob += z.tobytes()
    faces = []
    for f in q['lists']:
        faces.append([len(blob), int(f.size)])
        blob += f.astype('<u2').tobytes()
        blob += b'\0' * (-len(blob) % 4)
    lo, hi = q['V'].min(0), q['V'].max(0)
    info[q['name']] = dict(at=at, corners=n, faces=faces, scale=float(f"{q['scale']:.6g}"), lo=[round(float(a), 3) for a in lo], hi=[round(float(a), 3) for a in hi])
top = json.dumps(dict(layers=len(layers), things=info), separators=(',', ':')).encode()
top += b' ' * (-len(top) % 4)
open(f'{OUT}/shapes.bin', 'wb').write(struct.pack('<I', len(top)) + top + blob)
print(len(info), 'things,', len(layers), 'layers,', round(len(blob) / 1e6, 2), 'MB of shapes,', [os.path.getsize(f'{OUT}/{i}.webp') // 1024 for i in range(len(layers))], 'KB of pictures')
print({k: [round(b - a, 2) for a, b in zip(v['lo'], v['hi'])] + [v['faces'][0][1] // 3, v['faces'][1][1] // 3] for k, v in info.items()})
