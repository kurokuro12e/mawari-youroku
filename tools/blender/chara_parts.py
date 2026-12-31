"""髪・服・装備の形と、登場人物の設定。1つの人型の土台に着せる。
前 -Y、上 +Z、本人の左 +X。すべてオリジナルのデザイン。"""
import numpy as np

from geo import A, axis_loft, nrm, path, rings_z, sm, spline, sweep


def hexc(h):
    h = h.lstrip("#")
    return A([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


INK = hexc("2a1626")
GOLD, GOLD_D = hexc("f2b638"), hexc("c97f22")
CREAM, NAVY, RED = hexc("fbeed0"), hexc("34407c"), hexc("e0483a")
BROWN, BROWN_L, TEAL = hexc("8b5433"), hexc("d59a58"), hexc("3fa9a6")

HC = A([0, .006, 1.282])                       # 頭の中心と半径
HR = A([.121, .132, .143])


def tri(grid, closed=True, cap=True):
    """格子 → 頂点と三角形。端は中心で閉じる"""
    g = np.asarray(grid, float)
    n, m = g.shape[:2]
    P = g.reshape(-1, 3)
    T = []
    for i in range(n - 1):
        for j in range(m if closed else m - 1):
            k = (j + 1) % m
            a, b, c, d = i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j
            T += [[a, b, c], [a, c, d]]
    if cap and closed:
        P = np.vstack([P, g[0].mean(0), g[-1].mean(0)])
        e = len(P) - 2
        for j in range(m):
            k = (j + 1) % m
            T += [[k, j, e], [(n - 1) * m + j, (n - 1) * m + k, e + 1]]
    return P, A(T)


def part(grid, tag, col, line=1.0, closed=True, cap=True, sub=0):
    P, T = tri(grid, closed, cap)
    g = np.shape(grid)
    return dict(P=P, T=T, tag=tag, col=col, line=line, sub=sub, quads=(g[0] - 1) * (g[1] if closed else g[1] - 1))


def ball(c, r, tag, col, line=.6, n=6, m=10):
    k = np.linspace(.0, np.pi, n + 1)
    r = np.broadcast_to(np.asarray(r, float), 3)
    g = [[np.asarray(c) + r * [np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for b in np.linspace(0, 2 * np.pi, m, endpoint=False)] for a in np.clip(k, .02, np.pi - .02)]
    return part(g, tag, col, line)


# ---------------------------------------------------------------- 髪: 大きくまとまった房
def sph(az, el, r=1.0):
    """az: 0=正面、90=本人の左。el: 上向きの角度"""
    a, e = np.radians(az), np.radians(el)
    return HC + HR * r * A([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)])


def tuft(root, tip, w, col, bulge=1.17, rr=.93, mid=None, thick=.56, n=10, m=8):
    """房1つ。根元が太く、ふくらんでから先へ細くなる。断面はまるく、先もわずかに丸めて、角ばって見えないようにする"""
    p0 = sph(*root, rr)
    p2 = sph(tip[0], tip[1], tip[2])
    c = mid or ((root[0] * .55 + tip[0] * .45), (root[1] * .55 + tip[1] * .45))
    q = path([p0, sph(*c, bulge), p2], n)
    t = np.linspace(0, 1, n)
    t = np.where(t > .6, .6 + .4 * np.sin(np.clip((t - .6) / .4, 0, 1) * np.pi / 2), t)          # 先のほうを細かく分ける
    q = np.stack([np.interp(t, np.linspace(0, 1, 60), path([p0, sph(*c, bulge), p2], 60)[:, k]) for k in range(3)], 1)
    prof = spline([0, .20, .42, .68, .88, .97, 1], [.72, .98, 1.0, .72, .36, .17, .015], t)
    out = nrm(q - HC)

    def sect(th):
        a, h = np.cos(th), np.sin(th)
        return a, np.where(h > 0, h, h * .55)
    g = sweep(q, out, w * prof, w * thick * prof, m, sect)
    P = part(g, "hair", col, 1.25)
    # 明るい面: 房の片側に、先のとがった木の葉の形で入れる（線で切り分けるので、ふちがなめらか）
    d = np.asarray(g) - q[:, None]
    side = np.cross(np.gradient(q, axis=0), out)
    side = side / np.linalg.norm(side, axis=1, keepdims=True)
    v = np.einsum("ijk,ik->ij", d, side) / (w * np.maximum(prof, .1))[:, None]
    up = np.einsum("ijk,ik->ij", d, out)
    f = np.where(up > -.002, ((t[:, None] - .52) / .27) ** 2 + ((v - .50) / .34) ** 2 - 1, 1.0)
    P["split"] = (np.r_[f.reshape(-1), 1, 1], np.minimum(col * 1.20 + .05, 1))
    P["round"] = (HC, .34)                                   # 陰影は頭全体の丸みに寄せて、房ごとの細かい面割れを消す
    return P


def cap(col, front=52, side=8, back=-34, grow=1.05, m=28, n=8):
    """地肌をおおう髪。正面は生え際の高さで切る"""
    az = np.linspace(0, 360, m, endpoint=False)
    f = np.abs((az + 180) % 360 - 180)
    lo = np.interp(f, [0, 45, 75, 100, 135, 180], [front, front - 6, side + 14, side - 12, back, back])
    g = [[sph(a, l + (89 - l) * t, grow) for a, l in zip(az, lo)] for t in np.linspace(0, 1, n)]
    return part(g, "hair", col, .9, cap=False)


HAIR = {
    # 主人公: 寝ぐせのように元気な髪。額の右で分かれて左へ大きく流れ、後ろは外へはねる
    "hero": dict(front=48, t=[
        ((-26, 66), (-58, 4, 1.26), .056), ((-6, 66), (-24, 6, 1.28), .050), ((14, 66), (22, -2, 1.30), .066), ((36, 62), (54, 2, 1.32), .060), ((56, 56), (74, 2, 1.30), .050),
        ((-70, 46), (-82, -26, 1.20), .048), ((72, 44), (82, -28, 1.20), .048),
        ((-58, 64), (-90, 28, 1.50), .072), ((62, 66), (92, 26, 1.66), .078), ((-40, 78), (-100, 56, 1.50), .072), ((-6, 80), (62, 62, 1.60), .074), ((-30, 84), (-10, 74, 1.52), .034),
        ((-96, 30), (-112, -4, 1.50), .068), ((98, 28), (116, -8, 1.52), .068), ((180, 82), (128, 66, 1.72), .078), ((106, 12), (120, -26, 1.24), .056), ((-106, 12), (-120, -26, 1.24), .056),
        ((-140, 70), (-142, 40, 1.66), .084), ((140, 70), (144, 30, 1.70), .084), ((180, 58), (180, 20, 1.62), .088),
        ((-142, 30), (-142, -4, 1.56), .078), ((142, 28), (144, -10, 1.54), .078), ((180, 14), (176, -30, 1.42), .076), ((-150, 0), (-148, -44, 1.32), .058), ((150, 0), (148, -46, 1.32), .058)]),
    # 店の人: 後ろで結んだ髪
    "inn": dict(front=40, t=[((-16, 60), (-52, 6, 1.12), .050), ((14, 62), (34, 8, 1.13), .058), ((44, 52), (66, -8, 1.13), .046), ((-54, 48), (-78, -30, 1.12), .040), ((76, 38), (82, -34, 1.12), .040),
                              ((180, 74), (180, 60, 1.55), .080), ((180, 50), (165, -4, 1.62), .070), ((180, 50), (195, -8, 1.60), .070), ((180, 48), (180, -26, 1.55), .064)]),
    "merchant": dict(front=60, t=[((-80, 20), (-96, -22, 1.20), .040), ((80, 20), (96, -22, 1.20), .040), ((-125, 10), (-128, -34, 1.24), .048), ((125, 10), (128, -34, 1.24), .048), ((180, 5), (180, -44, 1.24), .054)]),
    "elder": dict(front=66, t=[((-78, 30), (-104, -16, 1.42), .050), ((78, 30), (104, -16, 1.42), .050), ((-105, 16), (-122, -40, 1.40), .052), ((105, 16), (122, -40, 1.40), .052), ((-145, 10), (-148, -50, 1.36), .054), ((145, 10), (148, -50, 1.36), .054), ((180, 10), (180, -56, 1.36), .056)]),
    "child": dict(front=44, t=[((-24, 62), (-44, 4, 1.14), .050), ((0, 64), (-12, -2, 1.15), .050), ((24, 62), (20, 4, 1.15), .050), ((46, 56), (52, 0, 1.13), .044), ((-66, 46), (-78, -20, 1.14), .042), ((70, 46), (78, -20, 1.14), .042),
                                ((-92, 40), (-104, 44, 1.85), .060), ((-92, 36), (-108, 6, 1.80), .058), ((92, 40), (104, 44, 1.85), .060), ((92, 36), (108, 6, 1.80), .058), ((180, 30), (180, -38, 1.20), .070), ((-140, 20), (-142, -34, 1.20), .056), ((140, 20), (142, -34, 1.20), .056)]),
}


def hair(kind, col, fine=False):
    """fine: 主人公など、顔を近くで見る人物は細かく作る"""
    h = HAIR[kind]
    k = dict(n=14, m=12) if fine else {}
    return [cap(col, h["front"], **(dict(m=44, n=12) if fine else {})), *[tuft(r, t, w, col, **k) for r, t, w in h["t"]]]


# ---------------------------------------------------------------- 服
def bands(*b, axis=2):
    """高さで色を分ける。(上限, 色) を下から"""
    def f(P):
        c = np.tile(b[-1][1], (len(P), 1)).astype(float)
        for z, col in reversed(b[:-1]):
            c[P[:, axis] < z] = col
        return c
    return f


def torso(col, hem=.600, w=1.0, flare=1.0, m=24, n=14):
    """体に沿う上着。すその高さとふくらみを変えて使い回す"""
    zs = np.linspace(hem, 1.045, n)
    k = [.35, .55, .69, .775, .86, .945, 1.000, 1.030, 1.045]
    rx = spline(k, A([.150 * flare, .132 * flare, .108, .083, .088, .101, .092, .062, .046]), zs) * w
    ry = spline(k, A([.125 * flare, .108 * flare, .086, .066, .068, .074, .068, .052, .043]), zs) * w
    return part(rings_z(zs, rx, ry, ry * .98, m, cy=.006, p=2.25), "body" if hem > .5 else "skirt", col, sub=0)


def sleeve(s, col, x1=.215, r0=.052, r1=.050, cuff=None):
    x = np.linspace(.070, x1, 6)
    r = np.linspace(r0, r1, 6) * A([.72, 1, 1.06, 1.04, 1.02, 1.0])
    P = [part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, r, r * 1.02, 14), f"arm{s}", col)]
    if cuff is not None:
        P.append(part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], [x1 - .012, x1 - .010, x1 + .010, x1 + .012], A([.9, 1.13, 1.13, .9]) * r1, A([.9, 1.13, 1.13, .9]) * r1, 14), f"arm{s}", cuff, .8))
    return P


def arm(s, col, x0=.19, x1=.425, r=(.036, .031, .028)):
    x = np.linspace(x0, x1, 7)
    rr = np.interp(x, [.19, .30, .43], r)
    return part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, rr, rr, 10), f"arm{s}", col, .8)


def bracer(s, col, rim, x0=.310, x1=.425):
    o = lambda x, r, c, l=.9: part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, r, r, 12), f"arm{s}", c, l)
    return [o([x0, x0 + .003, x1 - .003, x1], A([.034, .043, .036, .030]), col),
            o([x0 - .008, x0 - .006, x0 + .012, x0 + .014], A([.038, .048, .048, .038]), rim, .7), o([x1 - .012, x1 - .010, x1 + .004, x1 + .006], A([.030, .041, .041, .030]), rim, .7)]


def leg(s, col, top=.735, bot=.20, r=(.060, .047, .036)):
    z = np.linspace(bot, top, 10)
    rr = np.interp(z, [.18, .40, .70], r[::-1])
    y = np.interp(z, [.1, .4, .7], [.012, .002, .002])
    return part(axis_loft([.060 * s, 0, 0], [0, 0, 1], [1, 0, 0], z, rr, rr * 1.06, 12, off=np.c_[0 * z, y, 0 * z]), f"leg{s}", col)


def boot(s, col, fold, sole, high=.300):
    """すねまでの長靴。つま先を大きく丸くする"""
    x = .063 * s
    z = np.linspace(.055, high, 6)
    r = np.interp(z, [.055, .14, .30], [.040, .038, .049])
    P = [part(axis_loft([x, .012, 0], [0, 0, 1], [1, 0, 0], z, r, r * 1.05, 14), f"leg{s}", col),
         part(axis_loft([x, .012, 0], [0, 0, 1], [1, 0, 0], [high - .058, high - .052, high - .015, high + .012, high + .006], A([.047, .058, .062, .061, .044]), A([.049, .061, .065, .064, .046]), 14), f"leg{s}", fold)]
    y = np.linspace(.062, -.150, 9)
    w = np.interp(y[::-1], [-.150, -.142, -.115, -.070, -.01, .045, .062], [.010, .034, .054, .056, .044, .040, .014])[::-1]
    h = np.interp(y[::-1], [-.150, -.142, -.115, -.070, -.01, .045, .062], [.012, .034, .052, .062, .078, .074, .030])[::-1]
    th = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    cx = x + s * .010 * sm(0, -.12, y)
    g = np.stack([np.c_[cx[i] + w[i] * np.cos(th), np.full(14, y[i]), np.maximum(.034 + np.where(np.sin(th) > 0, h[i] - .020, .030) * np.sin(th), .012)] for i in range(9)])
    P.append(part(g, f"foot{s}", col))
    g2 = np.stack([np.c_[cx[i] + (w[i] + .005) * np.cos(th), np.full(14, y[i] * 1.03), .012 + .012 * np.sin(th)] for i in range(9)])
    P.append(part(g2, f"foot{s}", sole, .7))
    return P


def ring(z, rx, ry, h, t, tag, col, m=24, cy=.006, line=.9, tilt=0):
    """体に巻く帯・えり"""
    k = np.linspace(0, 2 * np.pi, 9)
    e = lambda v: np.sign(v) * np.abs(v) ** .6
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = np.stack([np.c_[(rx + t * e(np.cos(a))) * np.sin(th), cy + (ry + t * e(np.cos(a))) * np.cos(th), z + h * e(np.sin(a)) + tilt * np.cos(th)] for a in k])
    return part(g, tag, col, line, cap=False)


def lappet(p0, p1, out, w, col, tip, tag, thick=.010, line=.9):
    """鎧の下がり（フリンジ）1枚。先が三角で、先だけ色を変える"""
    p0, p1, out = A(p0), A(p1), A(out)
    q = path([p0, (p0 + p1) / 2 + out * .012, p1], 7)
    t = np.linspace(0, 1, 7)
    g = sweep(q, out, w * np.interp(t, [0, .1, .72, 1], [.8, .94, 1, .05]), thick * np.interp(t, [0, .8, 1], [1, 1, .4]), 6)
    L = np.linalg.norm(p1 - p0)
    return part(g, tag, lambda P: np.where((np.linalg.norm(P - p1, axis=1) < L * .42)[:, None], tip, col), line)


# ---------------------------------------------------------------- 主人公: 普段着の少年。戦わず、鍵の輪で仲間を呼ぶ
HOOD, HOOD_D, TEE, PANTS, SHOE = hexc("2f9a90"), hexc("23756f"), hexc("fff3da"), hexc("4b4a6b"), hexc("f07a3c")
KEYS = [hexc(k) for k in ("e8552f", "6cc24f", "4cc4dc", "8a6fd6", "f2b638", "c3cdf4")]      # 仲間6体の鍵の色


def key_ring(c=(.086, -.108, .690), R=.064):
    """腰にさげた大きな輪と、色も形も違う6本の鍵"""
    c, u, v = A(c), nrm(A([1, .42, 0])), A([0, 0, 1])      # u: 輪の面の横方向。少し前へ開いて見せる
    out = nrm(np.cross(u, v)) * -1
    out = out if out[1] < 0 else -out
    a = np.linspace(0, 2 * np.pi, 25)
    P = [part(sweep(c + R * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v), out, .0075, .0075, 6), "keys", GOLD, .8, cap=False)]
    for i, col in enumerate(KEYS):
        t = np.radians(-90 + (i - 2.5) * 27)
        d = np.cos(t) * u + np.sin(t) * v
        d = nrm(d + A([0, 0, -.9]))
        o = c + R * (np.cos(t) * u + np.sin(t) * v) + out * (.007 + .006 * (i % 2))
        side = np.cross(out, d)
        k = np.linspace(0, 2 * np.pi, 13)
        r = .0205 * (1 + (.16 * np.cos((i % 3 + 3) * k) if i else 0 * k))                   # 頭の形は鍵ごとに変える
        P.append(part(sweep(o + d * .010 + r[:, None] * (np.cos(k)[:, None] * side + np.sin(k)[:, None] * d), out, .0078, .0078, 6), "keys", col, .7, cap=False))
        L = .086 + .012 * (i % 3)
        P.append(part(sweep(path([o + d * .024, o + d * (.024 + L * .5), o + d * (.024 + L)], 4), out, .0076, .0076, 6), "keys", col, .6))
        for q in (.70, .92)[: 1 + i % 2 + (i == 2)]:
            e = o + d * (.024 + L * q)
            P.append(part(sweep(path([e, e + side * .013, e + side * .025], 3), out, .0076, .006, 6), "keys", col, .6))
    return P


def hero_wear(c):
    P = []
    # 生成りのTシャツ。すそを出し、胸に太い横線
    P.append(torso(bands((.905, TEE), (.948, SHOE), (2, TEE)), .640, 1.0, 1.10))
    # 前を開けた半そでのパーカー
    z = A([.690, .695, .735, .738, .82, .92, 1.000, 1.030, 1.036])
    vx, vy = A([.108, .120, .117, .116, .101, .111, .104, .080, .066]), A([.086, .098, .095, .094, .083, .087, .080, .066, .054])
    g = rings_z(z, vx, vy, vy, 28, cy=.008, p=2.25)
    f = np.argsort([np.arctan2(q[1] - .008, q[0]) for q in g[4]])                          # 前（-Y）を開けて、背中側をぐるりと残す
    g = g[:, f]
    ang = np.degrees(np.arctan2(g[4][:, 1] - .008, g[4][:, 0]))
    k0 = int(np.argmin(np.abs(ang + 90)))
    g = np.roll(g, -k0, 1)[:, 3:26]
    g2 = np.concatenate([g, (g[:, ::-1] - [0, .008, 0]) * [.93, .90, 1] + [0, .008, 0]], 1)
    P.append(part(g2, "body", bands((.737, HOOD_D), (2, HOOD)), cap=False))
    for j in (0, -1):                                          # 前の合わせ目のふち取り。布と布の境目をまっすぐ見せる
        e = path(g[1:-3, j], 16)
        P.append(part(sweep(e, [0, -1, 0], .0085, .0075, 8), "body", HOOD_D, .8))
    # 首の後ろにたまるフード
    q = path([(.057, -.082, .975), (.080, -.034, 1.027), (.080, .046, 1.052), (0, .090, 1.050), (-.080, .046, 1.052), (-.080, -.034, 1.027), (-.057, -.082, .975)], 33)
    t = np.linspace(-1, 1, 33)
    w = (.019 + .015 * np.cos(t * np.pi / 2)) * np.sqrt(np.clip((1.03 - np.abs(t)) / .16, .06, 1))          # はしは丸く閉じる
    P.append(part(sweep(q, nrm(q - A([0, .01, .96])), w, w * 1.0, 16), "chest", HOOD, 1))
    hz = np.linspace(0, 1, 8)
    P.append(part(axis_loft([0, .098, .915], [0, -.10, 1], [1, 0, 0], hz * .135, .080 * spline([0, .35, .75, 1], [.10, .78, 1.02, .86], hz), .040 * spline([0, .35, .75, 1], [.12, .82, 1.0, .70], hz), 16), "chest", HOOD, 1))
    for s in (1, -1):                                          # フードのひも
        P.append(part(sweep(path([(.056 * s, -.092, .985), (.060 * s, -.112, .940), (.057 * s, -.112, .890)], 6), [0, -1, 0], .0055, .0055, 6), "chest", TEE, .5))
        P.append(ball((.057 * s, -.112, .884), .0095, "chest", SHOE, .5, 4, 8))
    # Tシャツの肩から首まわり。肌との境目をおおう
    P.append(part(axis_loft([0, .004, 0], [0, 0, 1], [1, 0, 0], [.930, .985, 1.010, 1.030, 1.044, 1.052], A([.050, .078, .073, .064, .056, .051]), A([.045, .072, .067, .059, .052, .047]), 28), "chest", TEE, .7))
    P.append(ring(1.051, .050, .046, .010, .010, "chest", TEE, 28, line=.8))
    for s in (1, -1):
        P += [*sleeve(s, HOOD, .250, .051, .052, HOOD_D), arm(s, c["skin"])]
        # ひざ下までのゆったりしたズボンと、脇のポケット
        P.append(leg(s, PANTS, .735, .335, (.057, .058, .056)))
        P.append(part(axis_loft([.060 * s, 0, 0], [0, 0, 1], [1, 0, 0], [.322, .326, .356, .360], A([.050, .061, .061, .052]), A([.052, .064, .064, .054]), 14), f"leg{s}", hexc("6a688f"), .9))
        P.append(leg(s, c["skin"], .36, .19, (.046, .044, .036)))
        P.append(part(axis_loft([.063 * s, .012, 0], [0, 0, 1], [1, 0, 0], [.110, .165, .200, .206], A([.037, .038, .041, .032]), A([.039, .040, .043, .034]), 14), f"leg{s}", TEE, .8))
        P += boot(s, SHOE, SHOE, TEE, .112)
        x = .063 * s                                            # 靴ひも
        for y, zz in ((-.052, .101), (-.078, .089)):
            P.append(part(sweep(path([(x - .026, y + .004, zz - .010), (x + s * .004, y, zz + .002), (x + .030, y + .004, zz - .010)], 6), [0, -.4, 1], .0055, .005, 6), f"foot{s}", TEE, .4))
    # 手首のひも: 左だけ
    P.append(part(axis_loft([0, .010, 1.000], [1, 0, 0], [0, 1, 0], [.386, .388, .402, .404], A([.030, .038, .038, .030]), A([.030, .038, .038, .030]), 12), "arm1", GOLD, .7))
    return P + ([] if c.get("plain") else key_ring())


def make_parts(c):
    kind = c["outfit"]
    P = hair(c["hair"], c["hair_col"], c.get("fine", False))
    m1, m2, m3 = c["cols"]                              # 主な布・差し色・ズボン
    if callable(kind):                                   # 女の子（chara_girl.py）
        P += kind(c)
    elif kind == "hero":
        P += hero_wear(c)
    elif kind == "apron":                                # 宿の女将: 長い服と前掛け
        P += [torso(bands((.215, m2), (2, m1)), .175, .97, 1.12, n=18), ring(.775, .085, .068, .018, .012, "belt", m2)]
        q = path([(0, -.084, .770), (0, -.120, .60), (0, -.146, .280)], 9)
        P.append(part(sweep(q, [0, -1, .1], A([.060, .070, .078, .084, .090, .094, .096, .092, .060]), .008, 10), "skirt", CREAM))
        q = path([(0, -.084, .775), (0, -.088, .88), (0, -.078, .960)], 5)
        P.append(part(sweep(q, [0, -1, 0], A([.055, .056, .052, .050, .044]), .008, 8), "chest", CREAM))
        P.append(ring(1.046, .050, .046, .018, .013, "chest", m2, 18))
        for s in (1, -1):
            P += [*sleeve(s, m1, .300, .054, .046, m2), arm(s, c["skin"], .28), *boot(s, BROWN, BROWN, hexc("4a2c22"), .20)]
    elif kind == "merchant":                             # 店主: 胴着・腰巻き・つばのない高い帽子
        P += [torso(bands((.655, m2), (2, m1)), .625, 1.24, 1.05), ring(.785, .134, .108, .024, .014, "belt", BROWN)]
        z = A([.655, .660, .80, .92, 1.000, 1.012])
        vx, vy = A([.128, .146, .124, .134, .118, .10]), A([.10, .118, .100, .104, .090, .074])
        g = rings_z(z, vx, vy, vy, 24, cy=.006, p=2.25)[:, 3:22]
        g2 = np.concatenate([g, (g[:, ::-1] - [0, .006, 0]) * [.95, .92, 1] + [0, .0, 0]], 1)
        P.append(part(g2, "body", c["vest"], cap=False))
        for s in (1, -1):
            P += [*sleeve(s, m1, .330, .058, .050, m2), arm(s, c["skin"], .30), leg(s, m3, r=(.070, .056, .042)), *boot(s, BROWN, BROWN, hexc("4a2c22"), .22)]
        if c.get("hat", True):
            k = A([.0, .012, .05, .10, .14, .158])
            P.append(part(axis_loft([0, .0, 1.372], [.10, .10, 1], [1, 0, 0], k, A([.122, .134, .128, .122, .104, .040]), A([.120, .130, .124, .118, .100, .040]), 20), "head", m2))
            P.append(part(axis_loft([0, .0, 1.362], [.10, .10, 1], [1, 0, 0], [0, .006, .034, .040], A([.128, .142, .142, .130]), A([.124, .138, .138, .126]), 22), "head", c["vest"], .9))
        if c.get("mustache"):
            for s in (1, -1):                                # 口ひげ
                q = path([(.004 * s, -.134, 1.160), (.034 * s, -.140, 1.156), (.066 * s, -.118, 1.172)], 6)
                P.append(part(sweep(q, [0, -1, .2], A([.008, .015, .016, .014, .009, .001]), A([.008, .012, .012, .010, .007, .001]), 8), "head", c["hair_col"], .8))
    elif kind == "elder":                                # 長老: 引きずる長衣と長いひげ、肩の布
        P += [torso(bands((.120, m2), (2, m1)), .070, 1.0, 1.16, n=18), ring(.790, .086, .069, .014, .011, "belt", m2)]
        z = A([.900, .906, .96, 1.010, 1.050, 1.056])
        P.append(part(rings_z(z, A([.128, .142, .134, .108, .062, .05]), A([.092, .106, .100, .082, .056, .045]), A([.092, .106, .100, .082, .056, .045]), 24, cy=.006), "chest", m2))
        q = path([(0, -.095, 1.128), (0, -.138, 1.04), (0, -.118, .900)], 9)
        P.append(part(sweep(q, [0, -1, .1], A([.052, .066, .066, .060, .052, .042, .030, .017, .002]), A([.02, .03, .032, .03, .026, .022, .016, .010, .002]), 10), "head", c["hair_col"]))
        for s in (1, -1):
            P += [*sleeve(s, m1, .380, .054, .066, m2), arm(s, c["skin"], .35), *boot(s, BROWN, BROWN, hexc("4a2c22"), .18)]
            q = path([(.002 * s, -.134, 1.158), (.036 * s, -.146, 1.140), (.060 * s, -.128, 1.080)], 6)
            P.append(part(sweep(q, [0, -1, .1], A([.010, .017, .017, .014, .009, .001]), A([.010, .013, .013, .011, .008, .001]), 8), "head", c["hair_col"], .8))
            q = path([(.024 * s, -.140, 1.262), (.060 * s, -.142, 1.268), (.098 * s, -.112, 1.236)], 6)
            P.append(part(sweep(q, [0, -1, .1], A([.008, .013, .014, .012, .008, .001]), A([.008, .010, .010, .010, .007, .001]), 8), "head", c["hair_col"], .8))
    elif kind == "child":
        P += [torso(bands((.640, m2), (2, m1)), .610, .98, 1.12), ring(.770, .088, .070, .014, .010, "belt", m2), ring(1.046, .054, .050, .022, .016, "chest", m2, 18)]
        for s in (1, -1):
            P += [*sleeve(s, m1, .200, .054, .054, m2), arm(s, c["skin"]), leg(s, c["skin"], .56, .18, (.050, .043, .034)), leg(s, m3, .700, .440, (.052, .060, .058)), *boot(s, BROWN, m2, hexc("4a2c22"), .19)]
            P.append(ball(sph(94 * s, 40, 1.17), .026, "head", c["vest"], .8))
    return P


SKIN, SKIN_L = hexc("ffd2ab"), hexc("ffdcbb")
_f = dict(iris=(122, 70, 34), brow=(74, 42, 30), skin_line=(196, 104, 78), skin_edge=(150, 80, 64))
_h = dict(_f, iris=(150, 86, 40), brow=(58, 52, 88), brow_w=.080, tilt=.045, brow_z=.415, eye_h=.330, eye_w=1.12, eye_y=-.02)      # 大きな目の、のびのびした少年
_star = dict(_f, art="boy", iris=(196, 112, 28), iris_deep=(84, 38, 20), iris_glow=(255, 206, 92), brow=(46, 42, 78))
CAST = {
    "hero": dict(outfit="hero", hair="hero", hair_col=hexc("4d4a6e"), skin=SKIN, cols=(HOOD, TEE, PANTS), face=dict(_star), head="boy", anim=True, fine=True, scale=.95),
    "hero_tpose": dict(outfit="hero", hair="hero", hair_col=hexc("4d4a6e"), skin=SKIN, cols=(HOOD, TEE, PANTS), face=dict(_h), plain=True, scale=.95),
    "inn": dict(outfit="apron", hair="inn", hair_col=hexc("d9803a"), skin=SKIN_L, cols=(hexc("3f9a8c"), CREAM, NAVY), scale=.99,
                face=dict(_f, iris=(52, 128, 104), brow=(150, 78, 34), brow_w=.050, tilt=.02, brow_z=.37, soft=1, lash=True, blush=True)),
    "merchant": dict(outfit="merchant", hair="merchant", hair_col=hexc("4d4152"), skin=hexc("eeb387"), cols=(hexc("f1dcae"), hexc("c8493f"), hexc("5d5a7e")), vest=hexc("5b9a4a"), scale=.98, mustache=True,
                     face=dict(_f, iris=(70, 84, 120), brow=(58, 46, 62), brow_w=.090, tilt=.04, eye_h=.215)),
    "elder": dict(outfit="elder", hair="elder", hair_col=hexc("e9e6ee"), skin=hexc("f3c39a"), cols=(hexc("6c5aa8"), hexc("f0c65a"), NAVY), scale=.92,
                  face=dict(_f, iris=(92, 92, 130), brow=(214, 210, 222), brow_w=.02, tilt=0, eye_h=.190, soft=1, wrinkle=True)),
    "child": dict(outfit="child", hair="child", hair_col=hexc("3f4a78"), skin=SKIN_L, cols=(hexc("f3c23c"), hexc("e4675a"), hexc("4d86c4")), vest=hexc("e4675a"), scale=.74,
                  face=dict(_f, iris=(60, 104, 170), brow=(48, 54, 92), brow_w=.055, tilt=.03, brow_z=.38, soft=1, lash=True, blush=True)),
    # 町の人: 同じ土台の色ちがい・髪ちがい
    "guard": dict(outfit="merchant", hair="merchant", hair_col=hexc("6b4a34"), skin=SKIN, cols=(hexc("d8dcea"), hexc("e2a63a"), NAVY), vest=hexc("3f6fb0"), scale=1.0,
                  face=dict(_f, iris=(80, 110, 70), brow=(82, 54, 36), brow_w=.085)),
    "farmer": dict(outfit="apron", hair="inn", hair_col=hexc("7a4a3c"), skin=hexc("f3bf92"), cols=(hexc("c9574c"), hexc("ffe3a0"), NAVY), scale=.97,
                   face=dict(_f, iris=(110, 70, 50), brow=(96, 56, 44), brow_w=.055, tilt=0, brow_z=.39, soft=1, blush=True)),
    # 里をにぎやかにする人たち
    "granny": dict(outfit="apron", hair="inn", hair_col=hexc("d9d4e2"), skin=hexc("f3c39a"), cols=(hexc("8a6cb8"), hexc("f3d9ec"), NAVY), scale=.86,
                   face=dict(_f, iris=(104, 84, 128), brow=(196, 188, 206), brow_w=.03, tilt=0, eye_h=.190, soft=1, wrinkle=True, blush=True)),
    "yuzu": dict(outfit="child", hair="inn", hair_col=hexc("f0a63c"), skin=SKIN_L, cols=(hexc("7fd0c4"), hexc("fff3d8"), hexc("e4675a")), vest=hexc("e4675a"), scale=.70,
                 face=dict(_f, iris=(64, 146, 96), brow=(176, 104, 36), brow_w=.050, tilt=.02, brow_z=.38, soft=1, lash=True, blush=True)),
    "florist": dict(outfit="merchant", hair="hero", hair_col=hexc("a5673f"), skin=SKIN, cols=(hexc("fff3d8"), hexc("f39ab4"), hexc("6a8f5a")), vest=hexc("5fae6a"), scale=.98, hat=False,
                    face=dict(_f, iris=(96, 140, 72), brow=(120, 72, 42), brow_w=.055, tilt=.01, soft=1, blush=True)),
    "cook": dict(outfit="merchant", hair="merchant", hair_col=hexc("3f3a52"), skin=hexc("e8a878"), cols=(hexc("fbeed0"), hexc("fbeed0"), hexc("4d6fa8")), vest=hexc("d8483c"), scale=1.02,
                 face=dict(_f, iris=(110, 70, 44), brow=(56, 46, 60), brow_w=.100, tilt=.03, eye_h=.235)),
}
