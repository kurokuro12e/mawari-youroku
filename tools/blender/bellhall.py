"""五彩の島の鐘つき堂: 朱の柱の堂・金の鐘・つき木。world_build.py から読まれる（鐘と つき木は、つり元を原点にして別の部品にし、ゲームで ゆらす）"""
import numpy as np
import bmesh

FIVE = ("e2432f", "f2b81e", "f4f2fa", "6a4cc0", "2f86d8")         # 島の五つの色
TOP = 3.30                                                        # 鐘をつるす高さ


def setup(g):
    C, asset = g["C"], g["asset"]
    STONE, STONE_D, GOLD, WOOD, WOOD_D, CREAM = (g[k] for k in ("STONE", "STONE_D", "GOLD", "WOOD", "WOOD_D", "CREAM"))
    SHU, SHU_D, TILE, TILE_D, RIDGE = C("d9482f"), C("a8321f"), C("3f8f9c"), C("2c6f80"), C("2a5d70")
    KANE, KANE_D, KANE_L = C("e2a93c"), C("b47a22"), C("f8d878")

    def sheet(a, rows, col, close=False, **k):
        """点の行をつないだ面"""
        bm = bmesh.new()
        v = [[bm.verts.new(p) for p in r] for r in rows]
        for p, q in zip(v, v[1:]):
            n = len(p)
            for j in range(n if close else n - 1):
                f = [p[j], p[(j + 1) % n], q[(j + 1) % n], q[j]]
                f = list(dict.fromkeys(f))
                if len(f) > 2:
                    bm.faces.new(f)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
        return a.add(bm, col, **k)

    def pole(a, pts, r, col, m=10, **k):
        """点をむすぶ、丸い棒やひも"""
        P = np.array(pts, float)
        r = np.broadcast_to(np.asarray(r, float), len(P))
        d = np.gradient(P, axis=0)
        d /= np.linalg.norm(d, axis=1)[:, None]
        u = np.cross(d, (0, 0, 1.) if abs(d[:, 2]).max() < .9 else (.31, .95, 0))
        u /= np.linalg.norm(u, axis=1)[:, None]
        w = np.cross(d, u)
        t = np.linspace(0, 2 * np.pi, m, endpoint=False)
        ring = [[p + q * (np.cos(b) * x + np.sin(b) * y) for b in t] for p, q, x, y in zip(P, r, u, w)]
        return sheet(a, [[P[0]] * m, *ring, [P[-1]] * m], col, close=True, angle=60, **k)

    def lathe(a, prof, col, n=40, angle=50, **k):
        t = np.linspace(0, 2 * np.pi, n, endpoint=False)
        return sheet(a, [[(r * np.cos(b), r * np.sin(b), z) for b in t] for r, z in prof], col, close=True, angle=angle, **k)

    @asset
    def bellhall(a):
        # 石の壇。大きな切り石を2段に積み、前に石段
        rng = np.random.default_rng(3)
        a.box((4.3, 4.3, .70), STONE_D, (0, 0, -.12), bevel=.05)
        for z, h, w in ((.02, .24, 2.20), (.26, .18, 2.12)):
            for s in range(4):
                x = -w
                while x < w - .05:
                    L = min(w - x, .62 + rng.random() * .5)
                    if w - x - L < .35:
                        L = w - x
                    c = np.array(STONE) * (.90 + rng.random() * .16)
                    a.box((L - .03, .34, h - .02), tuple(c), (0, 0, 0), bevel=.045)
                    M = a.obs[-1]
                    t = np.pi / 2 * s
                    R = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]])
                    M[:, :3] = (M[:, :3] + (x + L / 2, -w + .15, z + h / 2)) @ R.T
                    M[:, 3:6] = M[:, 3:6] @ R.T
                    x += L
        a.box((3.96, 3.96, .10), C("dcd8e6"), (0, 0, .40), bevel=.03)
        for i, (y, z) in enumerate(((-2.48, .05), (-2.22, .20))):
            a.box((1.5, .42, .22), STONE, (0, y, z), bevel=.05)
        # 朱の柱。少し内へ かたむき、足もとは石と金の輪
        q, t = 1.48, 1.34
        for sx in (1, -1):
            for sy in (1, -1):
                a.cyl(.34, .30, .16, STONE, (sx * q, sy * q, .44), n=20, bevel=.04)
                pole(a, [(sx * (q + (t - q) * u), sy * (q + (t - q) * u), .58 + 2.86 * u) for u in np.linspace(0, 1, 5)], [.185, .182, .178, .174, .170], SHU, m=18)
                a.cyl(.215, .21, .13, GOLD, (sx * q * .996, sy * q * .996, .60), n=20, bevel=.03, line=.7)
                a.cyl(.20, .20, .10, GOLD, (sx * 1.345, sy * 1.345, 3.20), n=20, bevel=.03, line=.7)
        for z, e, h, col in ((1.02, 1.78, .17, SHU_D), (2.86, 1.86, .20, SHU)):          # ぬき。柱をつきぬけ、先は金
            w = q + (t - q) * (z - .58) / 2.86
            for s in (1, -1):
                if z > 2 or s > 0:                                                  # 前は くぐれるよう、下のぬきなし
                    a.box((2 * e, .15, h), col, (0, s * w, z), bevel=.03)
                a.box((.15, 2 * e, h), col, (s * w, 0, z + .001), bevel=.03)
                for k in (1, -1):
                    if z > 2 or s > 0:
                        a.box((.07, .18, h + .03), GOLD, (k * e, s * w, z), bevel=.02, line=.6)
                    a.box((.18, .07, h + .03), GOLD, (s * w, k * e, z), bevel=.02, line=.6)
        # 柱の上の組み物と、けた
        for sx in (1, -1):
            for sy in (1, -1):
                a.box((.46, .46, .13), C("f0c890"), (sx * 1.34, sy * 1.34, 3.42), bevel=.035, taper=1.15)
                for d in ((1, 0), (0, 1)):
                    a.box((.94 if d[0] else .16, .94 if d[1] else .16, .13), SHU, (sx * 1.34, sy * 1.34, 3.54), bevel=.04)
        for s in (1, -1):
            a.box((3.7, .20, .18), SHU, (0, s * 1.34, 3.68), bevel=.035)
            a.box((.20, 3.7, .18), SHU, (s * 1.34, 0, 3.682), bevel=.035)
            for k in np.linspace(-1.02, 1.02, 3):                                    # けたの間の、かえるまた
                a.poly([(-.20, 0), (-.13, .10), (0, .13), (.13, .10), (.20, 0)], .08, CREAM, (k, s * 1.34, 3.47), bevel=.02, line=.6)
        a.box((2.9, .24, .26), WOOD_D, (0, 0, 3.58), bevel=.04)                       # 鐘をつる はり
        a.box((.5, .30, .32), GOLD, (0, 0, 3.58), bevel=.04, line=.7)
        # 屋根。四すみが そりあがる、やわらかな曲面。瓦の うねを面そのものに つける
        E, H0, H1 = 2.62, 3.70, 5.42

        def roof(u, v, side, lift=0.0):
            """u=-1..1 横、v=0 のき 〜 1 てっぺん"""
            w = E * (1 - v) + .14 * v
            x = u * w
            z = H0 + (H1 - H0) * (v ** 1.45 * .74 + v * .26) + .46 * abs(u) ** 3.2 * (1 - v) ** 2.2 + lift
            z += .040 * (abs(np.cos(x * np.pi / .30)) ** .6) * (lift > -.01)
            o = w + .10 * abs(u) ** 3 * (1 - v)
            p = (x * (1 + .04 * abs(u) ** 3 * (1 - v)), -o)
            for _ in range(side):
                p = (-p[1], p[0])
            return (*p, z)
        U, V = np.linspace(-1, 1, 105), np.r_[np.linspace(0, .9, 15), 1.]
        for s in range(4):
            sheet(a, [[roof(u, v, s) for u in U] for v in V], lambda P: np.where((P[:, 2:3] < H0 + .09) | (np.abs(P[:, 2:3] * 3.1 % 1 - .5) < .07), TILE_D, TILE), angle=70, line=.5)
            sheet(a, [[roof(u, v, s, -.15) for u in U[::4]] for v in (0, .25, .5)], C("8a3a26"), line=.5)          # のき裏
            sheet(a, [[roof(u, 0, s, d) for u in U[::4]] for d in (.02, -.15)], SHU, angle=40)
            for k in np.linspace(-.86, .86, 11):                                     # たるきの先
                x, y, z = roof(k, .02, s, -.20)
                a.box((.10, .10, .10), CREAM, (x * .985, y * .985, z), bevel=.02, line=.5)
            hip = [np.array(roof(1, v, s)) + (0, 0, .07) for v in np.linspace(0, .97, 14)]
            pole(a, hip, np.linspace(.115, .085, 14), RIDGE, m=12)
            e = hip[0]
            d = (e - hip[1]) / np.linalg.norm(e - hip[1])
            pole(a, [e - d * .05, e + d * .12 + (0, 0, .06), e + d * .22 + (0, 0, .20), e + d * .20 + (0, 0, .33)], [.13, .12, .08, .025], GOLD, m=12, line=.8)
            # すみに、風鐸と 島の色のふさ
            f = e + (0, 0, -.28)
            a.cyl(.015, .015, .22, WOOD_D, (f[0] * .97, f[1] * .97, f[2] - .08), n=6, line=.4)
            a.cyl(.10, .055, .17, GOLD, (f[0] * .97, f[1] * .97, f[2] - .24), n=14, bevel=.015, line=.7)
            a.cyl(.02, .05, .30, C(FIVE[s if s < 2 else s + 1]), (f[0] * .97, f[1] * .97, f[2] - .54), n=10, line=.6)
        # てっぺんの 露盤と宝珠
        a.box((.52, .52, .20), RIDGE, (0, 0, H1 + .08), bevel=.05)
        lathe(a, [(0, H1 + .16), (.30, H1 + .17), (.33, H1 + .23), (.16, H1 + .30), (.12, H1 + .36), (.20, H1 + .42), (.245, H1 + .52), (.20, H1 + .64), (.09, H1 + .74), (.02, H1 + .86), (0, H1 + .87)], GOLD, n=28)
        # つき木をつる はり。前の のき下まで のびる
        a.box((.17, 2.3, .18), WOOD_D, (0, -1.15, 3.66), bevel=.035)
        a.box((.20, .07, .21), GOLD, (0, -2.31, 3.66), bevel=.02, line=.6)
        # 五色の まく（左右の けたに、ゆるくたらす）
        for s in (1, -1):
            for i, c in enumerate(FIVE):
                x0 = -1.15 + i * .46
                X = np.linspace(x0, x0 + .46, 9)
                for o in (0, .02):
                    sheet(a, [[(s * (1.47 + .03 * np.sin(k * 3) + o), x, 3.30 - k * (.34 + .11 * np.sin((x - x0) / .46 * np.pi))) for x in X] for k in np.linspace(0, 1, 6)], C(c), angle=80, line=.7)
            pole(a, [(s * 1.48, x, 3.31) for x in np.linspace(-1.2, 1.2, 3)], .03, CREAM, m=8, line=.6)

    @asset
    def bell(a):
        """つり元が原点。下のふちは -1.62"""
        pole(a, [(-.17, 0, -.30), (-.16, 0, -.14), (-.09, 0, -.03), (0, 0, .0), (.09, 0, -.03), (.16, 0, -.14), (.17, 0, -.30)], .055, KANE_D, m=12)
        out = [(0, -.25), (.16, -.255), (.31, -.29), (.41, -.37), (.455, -.50), (.475, -.64), (.49, -.80), (.505, -.98), (.525, -1.16), (.555, -1.32), (.60, -1.46), (.625, -1.55), (.62, -1.62)]
        lathe(a, out + [(.53, -1.62), (.50, -1.50), (.44, -1.10), (.40, -.60), (.25, -.36), (0, -.34)], lambda P: np.where((np.hypot(P[:, 0], P[:, 1]) < .30 + .17 * np.clip(-P[:, 2] - .5, 0, 1.1))[:, None] & (P[:, 2:3] < -.36), C("6a4416"), KANE), n=56)
        for z, r, w in ((-.56, .474, .020), (-.60, .480, .014), (-1.02, .516, .020), (-1.20, .540, .020), (-1.45, .603, .026)):
            a.tube(r, w, KANE_D, (0, 0, z), n=56, m=8, line=.5)
        for i in range(4):                                                         # たての帯と、乳（いぼ）
            t = np.pi / 2 * i + np.pi / 4
            pole(a, [((r + .004) * np.cos(t), (r + .004) * np.sin(t), z) for r, z in ((.47, -.58), (.49, -.80), (.515, -1.02), (.538, -1.20))], .018, KANE_D, m=8, line=.5)
            for j in range(3):
                for k in range(3):
                    b = np.pi / 2 * i + (k - 1) * .34
                    r, z = (.479, .487, .497)[j] + .008, -.68 - .115 * j
                    a.blob(.030, KANE_L, (r * np.cos(b), r * np.sin(b), z), sub=2, bump=0, line=.5)
        for s in (1, -1):                                                          # つき座。花のしるし
            for k in range(8):
                b = np.pi / 4 * k
                a.blob(.045, KANE_L, (.075 * np.cos(b), s * .548, -1.11 + .075 * np.sin(b)), sq=(1, .45, 1), sub=2, bump=0, line=.4)
            a.blob(.045, C("e2432f"), (0, s * .560, -1.11), sq=(1, .5, 1), sub=2, bump=0, line=.5)

    @asset
    def striker(a):
        """つき木。つり元が原点で、鐘へ向かって -y から +y へ ゆれる"""
        L = 1.44
        pole(a, [(0, y, -L) for y in (-.74, -.70, 0, .50, .56)], [.115, .125, .125, .125, .112], WOOD, m=20)
        for y in (-.60, .42):
            a.tube(.128, .024, CREAM, (0, y, -L), (90, 0, 0), n=24, m=8, line=.5)
        for y in (-.42, .26):
            for s in (1, -1):
                pole(a, [(0, y * .96, 0), (s * .10, y, -L + .16), (s * .125, y, -L)], .020, C("f4e2b8"), m=8, line=.6)
            a.tube(.13, .028, C("f4e2b8"), (0, y, -L), (90, 0, 0), n=24, m=8, line=.5)
        pole(a, [(0, -.66, -L - .10), (0, -.68, -L - .40), (0, -.70, -L - .62)], [.022, .022, .03], C("e2432f"), m=8, line=.6)                    # 手で引く つな
        a.cyl(.055, .03, .20, GOLD, (0, -.705, -L - .78), n=12, line=.6)
