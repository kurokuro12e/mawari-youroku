"""サビ団の首領トザシ。ほかの人物とちがい、骨組みから専用に作る大人の体（約5.3頭身・広い肩・厚い胸・太い腕）。形はすべてオリジナル
FRAME … 骨の位置。足と腰の高さは みんなと同じにして、歩く・話すなどの動きを そのまま使えるようにする
体は 筋肉のかたまりを重ねて 1つのなめらかな面にまとめ（bulk）、服の線は 面を切り分けて描く
片目を とじた傷は、サビ団のマーク「とじ目の鍵穴」の もと"""
import numpy as np

import chara_parts as cp
import chara_sabi as cs
from chara_body import HEADS, grid_mesh, head, join, tube
from chara_master import face
from chara_parts import *  # noqa: F401,F403

SH, NK = 1.072, 1.128                                          # 肩と首の高さ
FRAME = {"Spine": (0, 0, .785), "Spine1": (0, 0, .875), "Spine2": (0, 0, .965), "Neck": (0, .014, NK), "Head": (0, .010, 1.214), "Keys": (.128, -.128, .750)}
for s_, n_ in ((1, "Left"), (-1, "Right")):
    FRAME.update({f"{n_}Shoulder": (.050 * s_, .012, SH + .004), f"{n_}Arm": (.182 * s_, .012, SH), f"{n_}ForeArm": (.362 * s_, .012, SH), f"{n_}Hand": (.540 * s_, .012, SH),
                  f"{n_}UpLeg": (.076 * s_, 0, .690), f"{n_}Leg": (.080 * s_, .004, .395), f"{n_}Foot": (.084 * s_, .014, .085), f"{n_}ToeBase": (.088 * s_, -.082, .028)})
HEAD_K, HAND_K = .87, 1.42                                     # 頭と手の大きさ（みんなの形に対して）

HEADS["boss"] = dict(Z=[1.082, 1.089, 1.102, 1.122, 1.148, 1.178, 1.210, 1.250, 1.295, 1.335, 1.368, 1.388, 1.396], HW=[.026, .047, .066, .083, .095, .102, .106, .110, .111, .101, .076, .042, .010], nose=(1.166, 1.45))

SKIN = hexc("e3ab7e")
TANK, TANK_D, COAT, COAT_D, FUR, PANTS, BOOT = (hexc(q) for q in ("35384f", "24263a", "a23f2a", "6b2622", "efe4d2", "33324a", "2c2838"))
RUST, PATINA, IRON, IRON_L, BRASS, DARK = cs.RUST, cs.PATINA, cs.IRON, cs.IRON_L, cs.BRASS, cs.DARK


def egg(c, r, rot=0, n=16, m=22):
    """かたむけられる だ円の かたまり。rot: 正面から見た かたむき"""
    a = np.linspace(.04, np.pi - .04, n)
    b = np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = np.stack([np.outer(np.sin(a), np.cos(b)) * r[0], np.outer(np.sin(a), np.sin(b)) * r[1], np.outer(np.cos(a), np.ones(m)) * r[2]], -1)
    t = np.radians(rot)
    x, z = g[..., 0] * np.cos(t) - g[..., 2] * np.sin(t), g[..., 0] * np.sin(t) + g[..., 2] * np.cos(t)
    return grid_mesh(np.stack([x + c[0], g[..., 1] + c[1], z + c[2]], -1))


def bulk(apply, mesh):
    """胴と両うで。筋肉を重ねて、1つの面に"""
    z = np.linspace(.700, 1.105, 22)
    k = [.70, .76, .84, .90, .97, 1.04, 1.085, 1.105]
    rx = spline(k, A([.122, .121, .112, .116, .140, .158, .138, .090]), z)
    ry = spline(k, A([.100, .096, .086, .088, .100, .104, .088, .062]), z)
    ms = [grid_mesh(rings_z(z, rx, ry, ry, 40, cy=.010, p=2.3)), tube([(0, .014, 1.06), (0, .014, 1.13), (0, .010, 1.185)], [.070, .060, .054], 24)]
    for s in (1, -1):
        e = lambda x, y, zz, r, t=0: ms.append(egg((x * s, y, zz), r, t * s))
        e(.070, -.078, 1.030, (.082, .050, .056), 12)                                            # 胸
        e(.108, -.066, 1.058, (.060, .044, .044), 24)
        e(.128, .030, .985, (.046, .070, .098), -16)                                             # 背中の広がり
        e(.064, .086, 1.040, (.064, .036, .074), 10)                                             # 肩甲骨
        e(.030, .086, .880, (.026, .022, .100))                                                  # 背すじ
        e(.094, -.030, .868, (.028, .058, .066), 8)                                              # わき腹
        for zz, w in ((.958, .031), (.906, .030), (.852, .029)):                                 # 腹
            e(.0315, -.081 if zz > .93 else -.077, zz, (w, .021, .0255))
        ms.append(tube([(.030 * s, .026, 1.160), (.090 * s, .024, 1.126), (.160 * s, .016, 1.096)], [.040, .044, .040], 18))     # 首から肩
        e(.202, .012, 1.080, (.074, .080, .074))                                                 # 肩
        e(.214, -.030, 1.074, (.058, .050, .060))
        ms.append(tube([(.190 * s, .012, SH), (.280 * s, .012, SH), (.362 * s, .012, SH)], [.060, .056, .045], 18))
        e(.286, -.020, SH + .006, (.068, .046, .050))                                            # 力こぶ（手のひらが下のTの姿勢で、前）
        e(.282, .042, SH - .004, (.076, .042, .052))
        ms.append(tube([(.350 * s, .012, SH), (.400 * s, .010, SH), (.470 * s, .012, SH), (.545 * s, .012, SH)], [.046, .057, .045, .031], 18))
        e(.408, -.014, SH + .010, (.056, .040, .044))
    P, T = join(*ms)
    P, T = apply(mesh(P, T), ("REMESH", {"mode": "VOXEL", "voxel_size": .0052}), ("SMOOTH", {"factor": .5, "iterations": 5}))
    return apply(mesh(P, T), ("DECIMATE", {"ratio": min(1, 16000 / len(T))}))


def cavity(P, N, T, it=3):
    """くぼみ 0〜1。筋肉のさかい目に うすく影を入れる"""
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    E = np.vstack([E, E[:, ::-1]])
    n = np.bincount(E[:, 0], minlength=len(P)).clip(1)
    av = lambda v: np.stack([np.bincount(E[:, 0], v[E[:, 1], i], len(P)) for i in range(v.shape[1])], 1) / n[:, None]
    Q = P
    for _ in range(6):
        Q = av(Q)
    d = np.einsum("ij,ij->i", Q - P, N)[:, None]
    for _ in range(it):
        d = av(d)
    return np.clip(d[:, 0] / .0042, 0, 1)


def body(apply, mesh, normals, cut):
    """肌と、体にはりつく袖なしの服。[(P, N, T, 色と線, tag)]"""
    P, T = bulk(apply, mesh)
    N = normals(P, T)
    dark = cavity(P, N, T)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    # えりぐりは深い丸、そでぐりは肩の内がわ
    neck = np.where(y < .01, 1.072 + .9 * (x - .0) ** 2 / .06, 1.118)
    f = np.maximum(z - neck, x - np.interp(z, [.90, .97, 1.03, 1.10], [.190, .158, .140, .112]))
    K = np.c_[P, dark]
    out = []
    a, na, i1, o1 = cut(K, N, T, f + .012)                                                      # 服
    xa, ya, za = np.abs(a[:, 0]), a[:, 1], a[:, 2]
    neck = np.where(ya < .01, 1.072 + .9 * xa ** 2 / .06, 1.118)
    fa = np.maximum(za - neck, xa - np.interp(za, [.90, .97, 1.03, 1.10], [.190, .158, .140, .112]))
    b, nb, i2, o2 = cut(a, na, o1, fa)                                                          # ふち と 肌
    for Q, M, F, col, push, k in ((a, na, i1, TANK, .0035, .52), (b, nb, i2, RUST, .0060, .2), (b, nb, o2, SKIN, 0, .36)):
        u, inv = np.unique(F, return_inverse=True)
        q, m = Q[u], M[u]
        c = np.asarray(col) * (1 - k * q[:, 3:4]) + (A([.10, .0, .0]) * q[:, 3:4] if col is SKIN else 0)
        out.append((q[:, :3] + m * push, m, inv.reshape(-1, 3), np.c_[np.clip(c, 0, 1), np.full(len(q), .95)], "bulk"))
    return out


def beard(cut, normals):
    """ととのえた ひげ。あごの線にそって、口のまわりを あける"""
    P, T = head(70, 90, "boss")
    N = normals(P, T)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    top = np.asarray(spline([0, .008, .022, .042, .054, .070, .088, .099, .106, .120], [1.1580, 1.1615, 1.1610, 1.1530, 1.1420, 1.1360, 1.1480, 1.1800, 1.2180, 1.2220], x))      # 口ひげの上から、ほお、もみあげへ
    hole = (1 - np.hypot(x / .038, (z - 1.1405) / .0125)) * .0125                               # 口のまわり
    f = np.maximum(np.maximum(z - top, hole), np.maximum((y - np.interp(z, [1.09, 1.14, 1.19, 1.22], [-.010, .004, .006, .004])) * .6, 1.086 - z))
    a, na, i, _ = cut(np.c_[P, f], N, T, f)
    u, inv = np.unique(i, return_inverse=True)
    q, m = a[u], na[u]
    d = np.clip(-q[:, 3] / .010, 0, 1) ** .6
    return dict(P=q[:, :3] + m * (.0012 + .0085 * d[:, None]), T=inv.reshape(-1, 3), N=m, tag="head", col=hexc("6c7390"), line=.8)


def xf(ps, f):
    for p in ps:
        p["P"] = f(p["P"])
    return ps


def wear(c):
    P = []
    # こし: ベルトと、マークの大きな留め金
    P += [ring(.776, .122, .100, .030, .018, "belt", COAT_D, 36, cy=.010), ring(.776, .127, .105, .007, .018, "belt", BRASS, 36, cy=.010, line=.6)]
    P += cs.emblem((0, -.122, .778), .066, "belt", (0, -1, .04), .014)
    for s in (1, -1):
        z = A([.235, .240, .30, .38, .44, .54, .64, .700, .735])
        r = A([.052, .060, .072, .066, .073, .092, .095, .083, .070])
        P.append(part(axis_loft([.080 * s, .004, 0], [0, 0, 1], [1, 0, 0], z, r, r * 1.10, 26, off=np.c_[-.004 * s * (z > .6), np.interp(z, [.24, .32, .44, .56, .73], [.010, .016, .0, -.006, .004]), 0 * z]), f"leg{s}", PANTS, 1.05))
        P += xf(boot(s, BOOT, COAT_D, hexc("17151f"), .255), lambda p: p * [1.20, 1.14, 1.0] + [.008 * s, 0, 0])
        for h, w in ((.158, .046),):                                                # すねの鉄板
            P.append(ball((.084 * s, -.040, h), (w, .024, .062), f"leg{s}", IRON, .7, 10, 16))
        # うで: 鉄のこて と 革ひも
        o = lambda x, r, col, l=.9: part(axis_loft([0, .012, SH], [s, 0, 0], [0, 1, 0], x, A(r), A(r), 22), f"arm{s}", col, l)
        P += [o([.418, .422, .470, .530, .534], [.050, .058, .054, .045, .038], IRON), o([.410, .413, .428, .431], [.050, .063, .063, .050], PATINA, .7), o([.520, .523, .538, .541], [.038, .049, .049, .038], PATINA, .7)]
        for i in range(3):
            P.append(ball((( .448 + .026 * i) * s, .012, SH + .054 - .003 * i), .0095, f"arm{s}", BRASS, .4, 7, 10))
    # 肩に かけた 長い外とう。そでは通さず、前を大きくあける
    zs = A([.300, .306, .42, .56, .70, .84, .96, 1.050, 1.105, 1.135, 1.150])
    rx = A([.268, .276, .268, .258, .250, .252, .262, .262, .228, .160, .110])
    ry = A([.236, .244, .228, .208, .188, .176, .168, .150, .128, .104, .084])
    op = A([66, 66, 67, 69, 72, 78, 90, 112, 124, 130, 132])                                     # 背中のまん中から左右へ 何度まで
    u = np.linspace(-1, 1, 49)
    G = []
    for k in range(len(zs)):
        t = np.radians(op[k]) * u
        w = .012 * np.cos(t * 7) * np.clip((.95 - zs[k]) / .5, 0, 1)                            # 布のひだ
        G.append(np.stack([(rx[k] + w) * np.sin(t), .020 + (ry[k] + w) * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .62, zs[k] + .010 * np.cos(9 * t) * (k < 2)], 1))
    G = A(G)
    inn = G * [.955, .94, 1] + [0, -.010, .004]
    P.append(part(np.concatenate([G, inn[:, ::-1]], 1), "cloak", bands((.335, PATINA), (.350, cs.BRASS), (2, COAT)), 1.1, cap=False))
    for j in (0, -1):                                                                            # 前のふち
        P.append(part(sweep(path(G[:, j], 40), [0, -1, .1], .011, .011, 10), "cloak", PATINA, .8))
    # 左の肩当て。さびた鉄に、マークを大きく
    g = egg((.212, .010, 1.094), (.094, .102, .082), 20, 18, 30)
    P += [dict(P=g[0], T=g[1], tag="pad1", col=COAT_D, line=1.)]
    P += cs.emblem((.260, -.088, 1.106), .074, "pad1", (.52, -.84, .12), .020)
    # えりの毛皮: 先の細い毛のたばを、二重に
    for lay, (n, R0, out, dz) in enumerate(((19, .104, .088, -.052), (16, .092, .070, -.020))):
        for i, q in enumerate(np.linspace(-146, 146, n)):
            a = np.radians(q + 4 * lay)
            h = .5 + .5 * np.cos(a)
            d = A([np.sin(a), np.cos(a), 0])
            b = A([R0 * d[0] * 1.12, .022 + R0 * .86 * d[1], 1.118 + .040 * h + .010 * lay])
            side = A([d[1], -d[0], 0]) * (.016 if i % 2 else -.010)
            k = np.linspace(0, 1, 11)
            w = .029 * spline([0, .25, .6, .88, 1], [.62, 1, .78, .30, .02], k)
            l = out * (1 + .16 * (i % 3 - 1))
            P.append(part(sweep(path([b - d * .016, b + d * l * .48 + A([0, 0, .014]), b + d * l + side + A([0, 0, dz])], 11), d * .4 + A([0, 0, 1]), w, w * .72, 12), "chest", FUR * (.93 + .07 * lay), .7))
    # 胸の前の鎖
    P += cs.chain([(.100, -.110, 1.096), (.052, -.140, 1.052), (0, -.148, 1.036), (-.052, -.140, 1.052), (-.100, -.110, 1.096)], "chest", .015, BRASS, .0050)
    # 背中のマーク（いちばん大きく）
    P += cs.emblem((.040, .205, .760), .158, "cloak", (.03, 1, .10), .022)
    # 杖: 扉の番人に つたわる、歯のかけた古い鍵。背に負う
    a, b = A([-.212, .190, 1.400]), A([-.178, .262, .470])
    d = nrm(b - a)
    L = np.linalg.norm(b - a)
    v = nrm(np.cross(d, [0, 1, 0]))
    k = np.linspace(0, 2 * np.pi, 41)
    P.append(part(axis_loft(a, d, [0, 1, 0], [.06, .066, L - .01, L], A([.020, .024, .024, .014]), A([.020, .024, .024, .014]), 16), "cloak", BRASS, 1.))
    P.append(part(sweep(a + .076 * np.cos(k)[:, None] * v + .076 * np.sin(k)[:, None] * d, [0, 1, 0], .021, .021, 12), "cloak", BRASS, 1., cap=False))
    P.append(ball(a, .030, "cloak", hexc("7fa8ff"), .7, 12, 16))
    for h in (.110, .150):
        P.append(part(axis_loft(a + d * h, d, [0, 1, 0], [0, .003, .018, .021], A([.026, .036, .036, .026]), A([.026, .036, .036, .026]), 16), "cloak", RUST, .7))
    P.append(part([[a + d * (L - .16 + h) - v * (.018 + w) + A([0, y, 0]) for h, w in ((0, 0), (0, .070), (.034, .082), (.056, .046), (.052, 0))] for y in (-.016, -.013, .013, .016)], "cloak", RUST, .9))
    K = key_ring((.140, -.132, .686), .062)
    for p in K:
        p["col"] = A(p["col"], float) * .38 + RUST * .50
    return P + K


# うしろへ なでつけた髪。ひとすじだけ 額に落ちる
cp.HAIR["m_slick"] = dict(front=42, t=[
    ((-30, 40), (-128, 58, 1.30), .060), ((-10, 43), (-164, 74, 1.42), .066), ((12, 43), (164, 72, 1.44), .066), ((32, 40), (128, 56, 1.34), .060),
    ((-50, 35), (-122, 32, 1.24), .054), ((52, 35), (122, 32, 1.24), .054), ((-66, 25), (-124, 8, 1.17), .046), ((66, 25), (124, 8, 1.17), .046), ((-77, 12), (-120, -12, 1.11), .036), ((77, 12), (120, -12, 1.11), .036),
    ((-62, 20), (-82, -14, 1.08), .036), ((62, 20), (82, -14, 1.08), .036), ((-74, 24), (-98, 0, 1.13), .046), ((74, 24), (98, 0, 1.13), .046), ((-3, 42), (-176, 80, 1.50), .074), ((5, 44), (176, 62, 1.53), .066),
    ((-120, 62), (-162, 16, 1.36), .078), ((120, 62), (160, 16, 1.36), .078), ((180, 78), (180, 20, 1.44), .084), ((-130, 30), (-160, -24, 1.26), .064), ((130, 30), (160, -24, 1.26), .064), ((180, 36), (180, -36, 1.30), .072),
    ((2, 44), (20, 10, 1.20), .019), ((-4, 44), (4, 20, 1.20), .015)])
cp.CAST["tozashi"] = dict(outfit=wear, hair="m_slick", hair_col=hexc("8f98b4"), skin=SKIN, cols=(None, None, None), fine=True, head="boss", scale=1.27, frame=FRAME, body=body, beard=beard, head_k=HEAD_K, hand_k=HAND_K,
                          face=face("uncle", (84, 140, 204), (26, 44, 84), (200, 234, 255), (62, 66, 90), skin_line=(166, 92, 62), skin_edge=(140, 76, 54)))
