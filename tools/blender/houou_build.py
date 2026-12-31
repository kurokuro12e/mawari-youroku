"""鳥の妖を作る道具と、レジェンドの大将カグラホウオウ（SS）
羽は1枚ずつ、なめらかな葉の形で作り、腕にそって重ねる。五色の鳥（赤・青・黄・白・黒）が集まると現れるので、翼・冠・尾に五つの色を入れる。前 -Y、上 +Z"""
import numpy as np

from chara_parts import INK, hexc
from chochi_build import brush, fire, grade, limb
from geo import A, nrm, path, sm
from legend_build import ringof
from starters_build import bv
from tensei_build import frame, keen, turn
from wild_build import lathe
from yo_parts import WHITE
from youkai_kit import FINER, decal, gem, melt, orb, oval, out, paint, tube

GOLD, FLAME, CRIM, WINE, HONEY = hexc("f7ad14"), hexc("f0561a"), hexc("cf1f2c"), hexc("76102a"), hexc("ffd75a")
FIVE = [hexc("1488e0"), hexc("e52a30"), hexc("ffb81a"), hexc("fbf6ff"), hexc("4a2a92")]                                # 青・赤・黄・白・黒（紫がかった黒）


def quill(q, w, cols, face=(0, -1, 0), n=15, m=8, flat=.16, line=.85, tone=.14, shape=(.42, .86, 1., .80, .02), at=(.28, .92)):
    """羽1枚。q=通る点、w=いちばん広い所の半分の幅、cols=(根元, 中, 先)"""
    q = [A(p, float) for p in q]
    g = gem(tube(q, [w * k for k in shape], n=n, m=m, flat=flat, out=face, exact=True), cols[0], line * .62, tone)      # 羽は数が多いので、線は細め
    L = np.r_[0, np.cumsum([np.linalg.norm(b - a) for a, b in zip(q, q[1:])])]
    o, L = q[0], L[-1]
    t = lambda p: np.linalg.norm(p - o, axis=1) / L
    a, b = at
    g = grade(g, lambda p: (cols[1], sm(a - .22, a + .26, t(p))))
    return grade(g, lambda p: (cols[2], sm(b - .34, b, t(p))))


def fan(arm, on, ang, L, W, cols, y=0., bend=.10, cup=0., s=1, **k):
    """腕 arm にそって並ぶ羽の列。on=腕の上の位置(0〜1)、ang=向き（0=外、+=上）、L=長さ、W=幅。y は前後のずれ"""
    P = path(arm, 200)
    R = []
    for i, (u, a, l, w) in enumerate(zip(on, ang, L, W)):
        o = P[int(round(u * 199))] + [0, y + .0022 * i, 0]
        d = A([np.cos(a) * s, 0, np.sin(a)])
        e = A([-np.sin(a) * s, 0, np.cos(a)])                               # 羽先は上へそる
        c = cols(i, len(on)) if callable(cols) else cols
        R.append(quill([o, o + d * l * .36 - e * bend * l * .45 + [0, cup * l * .10, 0], o + d * l * .72 - e * bend * l * .30 + [0, cup * l * .02, 0], o + d * l + e * bend * l * .75 - [0, cup * l * .22, 0]], w, c, **k))
    return R


def ruff(c, ax, r, n, l, w, cols, out_=.45, ph=0., skip=None, sq=(1, 1), **k):
    """首や胸をとりまく、下向きの短い羽の輪。ax=体の軸（下向き）"""
    ax = nrm(A(ax, float)); u = nrm(np.cross(ax, [0, 1., .001])); v = np.cross(ax, u)
    R = []
    for i in range(n):
        a = 2 * np.pi * (i + ph) / n
        e = u * np.cos(a) * sq[0] + v * np.sin(a) * sq[1]
        if skip and skip(e):
            continue
        o = A(c) + e * r
        R.append(quill([o - ax * l * .12, o + ax * l * .36 + e * l * out_ * .34, o + ax * l * .72 + e * l * out_ * .52, o + ax * l + e * l * out_ * .48], w, cols, face=tuple(e), n=8, m=6, flat=.26, **k))
    return R


def eyespot(c, r, col, n=(0, -1, 0), k=1.25):
    """尾羽の先の目玉もよう。前後どちらからも見える"""
    c, n = A(c, float), nrm(A(n, float))
    R = []
    for i, (q, cc) in enumerate(((1., hexc("ffd23c")), (.80, col), (.52, hexc("241a4a")), (.30, hexc("fff6c8")))):
        P, T = orb((0, 0, 0), (r * q, r * (.16 + .055 * i), r * q * k), 8, 22)
        R.append(gem((P + c - [0, 0, r * .16 * i], T), cc, .8 if i == 0 else 0, .10))
    return R


def plume(q, w, col, eye=.062, n=17, barb=.115, tipc=None):
    """尾のかざり羽: しなやかな軸、両がわの細い羽、先の目玉"""
    P = path(q, 160)
    D = nrm(np.gradient(P, axis=0))
    R = [gem(tube(q, [w, w * .9, w * .8, w * .6], n=36, m=7, exact=True), GOLD, .7, .3)]
    dark, lite = col * .62, np.clip(col * .55 + A([1, .93, .72]) * .45, 0, 1)
    tipc = lite if tipc is None else tipc
    for i in range(n):
        u = .14 + .80 * i / (n - 1)
        o, d = P[int(u * 159)], D[int(u * 159)]
        e = nrm(np.cross(d, [0, 1., 0]))
        l = barb * (.55 + .75 * np.sin(np.pi * min(1, u * .95)) ** .8)
        for s in (1, -1):
            R.append(quill([o, o + d * l * .42 + e * s * l * .34, o + d * l * .92 + e * s * l * .50, o + d * l * 1.42 + e * s * l * .46], l * .17, (dark, col, tipc), n=8, m=6, flat=.24, line=.7))
    c, d = P[-1], D[-1]
    e = nrm(np.cross(d, [0, 1., 0]))
    for a in (-1.15, -.6, 0, .6, 1.15):                                        # 目玉をつつむ、先の羽
        v = d * np.cos(a) + e * np.sin(a)
        R.append(quill([c - d * eye * .3, c + v * eye * 1.1, c + v * eye * 1.8, c + v * eye * (2.7 - .5 * abs(a))], eye * .46, (dark, col, tipc), n=11, m=8, flat=.20, line=.8))
    return R + eyespot(c, eye, col)


def claw(o, d, up, r, cols, spread=.62, open_=.0, hind=True, k=1., nail=(1., 1.), edge=None):
    """つかむ足: 前3本、後ろ1本。d=前、up=上。r=指の太さ、k=指の長さ、nail=爪の(長さ, 太さ)、edge=爪の先の色"""
    o, d, up = A(o, float), nrm(A(d, float)), nrm(A(up, float))
    e = np.cross(up, d)
    R = [gem(orb(o, (r * 1.25, r * 1.25, r * 1.1), 14, 20), cols[0], .9, .26)]
    for a in ((-spread, 0, spread) + ((np.pi,) if hind else ())):
        v = d * np.cos(a) + e * np.sin(a)
        l = r * (4.6 if a == 0 else 3.9 if abs(a) < 2 else 3.0) * k
        q = [o, o + v * l * .42 + up * r * (.75 + open_), o + v * l * .80 + up * r * (.05 + open_ * 1.2), o + v * l + up * r * (-.35 + open_ * .6)]
        R.append(gem(tube(q, [r * .95, r * .82, r * .66, r * .60], n=16, m=12, exact=True), cols[0], .9, .26))
        t = q[-1]
        nl, nw = nail
        g = gem(tube([t - v * r * .5, t + v * r * .7 * nl + up * r * .34 * nl, t + v * r * 1.6 * nl - up * r * .10 * nl, t + v * r * 2.05 * nl - up * r * 1.05 * nl], [r * .62 * nw, r * .56 * nw, r * .34 * nw, .001], n=16, m=10, exact=True), cols[1], .8, .34)
        R.append(g if edge is None else grade(g, lambda p, t=t: (edge, sm(r * .6 * nl, r * 2.2 * nl, np.linalg.norm(p - t, axis=1)))))
        if nw > 1.05:                                                            # 太い爪の付け根の、ふくらみ
            R.append(gem(orb(t, (r * .66 * nw,) * 3, 10, 14), cols[0], .8, .26))
    return R


def coat(b, rows, axis, cols, l=.080, w=.030, off=.010, skip=None, **k):
    """体をおおう短い羽。rows=[(高さ, 枚数, ずらし)]、axis(z)=体の中心、cols(角度)=色。角度は 0 が正面"""
    R = []
    for z, n, ph in rows:
        for i in range(n):
            a = 2 * np.pi * (i + ph) / n
            d = A([np.sin(a), -np.cos(a), 0.])
            if skip and skip(np.arctan2(d[0], -d[1]), z):
                continue
            h = b.ray_cast(tuple(A([*axis(z), z]) + d), tuple(-d))
            if h[0] is None:
                continue
            o, m = A(h[0]), A(h[1])
            m = m if m @ d > 0 else -m
            t = nrm(A([0, 0, -1.]) + m * m[2])
            R.append(quill([o - m * .006, o + t * l * .38 + m * off, o + t * l * .74 + m * off, o + t * l + m * off * .4], w, cols(np.arctan2(d[0], -d[1])), face=tuple(m), n=7, m=6, flat=.22, line=.62, **k))
    return R


def sleeve(arm, r, rows, n, l, w, cols, s, line=.65):
    """翼の腕をおおう短い羽。表と裏の両方。rows=腕の幅の中の位置（1=前のふち、-1=うしろのふち）"""
    P = path(arm, 120)
    D = nrm(np.gradient(P, axis=0))
    R = []
    for f in (-1, 1):
        for j, v in enumerate(rows):
            for i in range(n):
                u = (i + .5 * (j % 2) + .3) / n
                k = min(119, int(u * 119))
                q = np.interp(u, np.linspace(0, 1, len(r)), r)
                t = nrm(A([D[k][2] * s, 0, -D[k][0] * s]))
                g = nrm(t + D[k] * .75)
                o = P[k] - t * q * v + A([0, f * q * np.sqrt(max(.05, 1 - v * v)) * .96, 0])
                m = nrm(A([0, f * np.sqrt(max(.1, 1 - v * v)), 0]) - t * v * .8)
                R.append(quill([o - g * l * .15, o + g * l * .35 + m * .010, o + g * l * .72 + m * .006, o + g * l + [0, -f * .004, 0]], w, cols(j), face=tuple(m), n=7, m=6, flat=.22, line=line))
    return R


def swing(G, o, a):
    """o を通るたて軸で a だけ回す"""
    f, _ = frame(turn(a), o, o)
    return f(G)


def crest(o, rows, short, w=.034, back=.80, sway=.10):
    """冠の羽。rows=[(左右の向き, 長さ, 五色の番号)]。根元は細く、先へ向かって広がり、風になびく"""
    R = []
    for i, (a, l, k) in enumerate(rows):
        d, e = A([np.sin(a) * .80, back * .45, np.cos(a)]), A([np.sin(a) * .55 + sway, back, .30])
        q = [A(o) + [.020 * np.sin(a), .010 * i, 0], A(o) + d * l * .34, A(o) + d * l * .55 + e * l * .24, A(o) + d * l * .62 + e * l * .62, A(o) + d * l * .80 + e * l * .95]
        R.append(quill(q, w, (short[0], FIVE[k], np.clip(FIVE[k] * .45 + .55, 0, 1)), face=(0, -1, .5), n=22, m=9, flat=.24, shape=(.22, .52, .95, .92, .02), at=(.30, 1.05)))
        R.append(quill([A(o) + [.028 * np.sin(a), -.030, -.004], A(o) + d * l * .20 + [0, -.036, 0], A(o) + d * l * .36 + [0, -.030, 0], A(o) + d * l * .52 + [0, -.006, 0]], w * .50, (short[0], short[1], HONEY), face=(0, -1, .5), n=12, m=7, flat=.26, line=.75))
    return R


def raptor(h, c, th, off, z, k, iris, glow, brow):
    """たかの目: 顔の斜め前（正面から th）を向く、するどい目。正面からも横からも見える"""
    E = [[], []]
    for i, s in enumerate((1, -1)):
        f, _ = frame(turn(-th * s), c, c); g, _ = frame(turn(th * s), c, c)
        P, T = f([(h[0], h[1], 0, 0)])[0][:2]
        for j, G in enumerate(keen(bv(P, T), off, z, k, iris, glow, brow)):
            n = len(G) // 2
            E[j] += g(G[i * n:(i + 1) * n])
    return E


def houou():
    FINER[0] = True
    main, fl, wings = [], [], []
    # ---- 胴: 胸を張り、足をひいて舞いあがる
    S = [orb((0, -.025, .880), (.160, .172, .190), 24, 36), orb((0, .060, .730), (.138, .155, .165), 22, 32), tube([(0, .02, .74), (0, .13, .640), (0, .21, .565)], [.120, .085, .040], n=20, m=24),
         tube([(0, -.010, .960), (0, -.060, 1.100), (0, -.030, 1.240), (0, .020, 1.350), (0, -.015, 1.455), (0, -.070, 1.500)], [.124, .092, .068, .058, .056, .056], n=40, m=28)]
    for s in (1, -1):
        S += [orb((.072 * s, -.105, .900), (.090, .075, .110), 16, 24), orb((.140 * s, .030, .985), (.085, .080, .080), 16, 24)]
    P, T = melt(S, .0072, 6, 4600, 14)
    b = bv(P, T)
    main += paint(P, T, WINE, [], 1.15, .20)
    side = lambda a: (hexc("e8800e"), GOLD, HONEY) if abs(a) < .78 else (WINE, CRIM, hexc("f0431c"))
    main += coat(b, [(1.000, 15, 0), (.945, 17, .5), (.890, 18, 0), (.835, 18, .5), (.780, 17, 0), (.725, 16, .5), (.670, 14, 0)], lambda z: (0, np.interp(z, [.6, .75, .9, 1.], [.10, .05, -.005, -.02])), side, .088, .036)
    # 首の羽: 頭から胸へ流れる、長くとがったえり。先は金
    Q = path([(0, -.020, .985), (0, -.060, 1.100), (0, -.030, 1.240), (0, .020, 1.350), (0, -.010, 1.445)], 100)
    for i, (u, r, n, l, w) in enumerate(((.93, .050, 10, .105, .021), (.80, .052, 10, .115, .022), (.66, .055, 11, .125, .024), (.52, .062, 11, .135, .026), (.38, .073, 12, .150, .029), (.24, .088, 13, .165, .032), (.10, .110, 14, .175, .035))):
        k = int(u * 99)
        main += ruff(Q[k], Q[k] - Q[min(99, k + 2)], r, n, l, w, (WINE, CRIM, hexc("ff8a16")) if i % 2 else (hexc("a01222"), hexc("f0501a"), HONEY), .30, .5 * (i % 2), line=.7)
    # ---- 翼: 高くかかげ、少し後ろへ引いて、羽先を前へまわす
    for s in (1, -1):
        W = []
        arm = [A(p) * [s, 1, 1] for p in ((.095, .040, .985), (.255, .090, 1.060), (.390, .070, 1.250), (.455, -.010, 1.480))]
        n = 11                                                                  # 風切羽: 手首から大きく開く。先に五つの色
        u = np.linspace(0, 1, n)
        tip = lambda i, m_: (hexc("ffa31a"), hexc("ee3f18"), FIVE[[4, 0, 3, 1, 2][i % 5]])
        for i, g in enumerate(fan(arm, .70 + .30 * u, np.radians(np.interp(u, [0, .5, 1], [4, 46, 92])), np.interp(u, [0, .45, .85, 1], [.60, .76, .80, .70]), np.interp(u, [0, 1], [.057, .046]), tip, .036, .14, .9, s, n=17, m=8, at=(.34, .96))):
            W.append(g)
        n = 9                                                                   # 次列風切: ひじから下へ
        u = np.linspace(0, 1, n)
        W += fan(arm, .08 + .62 * u, np.radians(np.interp(u, [0, 1], [-78, -6])), np.interp(u, [0, .5, 1], [.38, .52, .60]), np.interp(u, [0, 1], [.050, .057]), (GOLD, hexc("ff7d14"), hexc("b8142a")), .022, .13, .6, s, n=15, at=(.30, .92))
        n = 13                                                                  # 雨おおい: 金、その上に深い赤
        u = np.linspace(0, 1, n)
        W += fan(arm, .08 + .92 * u, np.radians(np.interp(u, [0, .6, 1], [-74, 8, 88])), np.interp(u, [0, .5, 1], [.23, .34, .37]), np.interp(u, [0, 1], [.040, .042]), (hexc("e06c0c"), GOLD, HONEY), -.006, .13, .5, s, n=12, line=.75)
        u = np.linspace(0, 1, 13)
        W += fan(arm, .05 + .95 * u, np.radians(np.interp(u, [0, .6, 1], [-70, 14, 90])), np.interp(u, [0, .5, 1], [.15, .20, .22]), np.interp(u, [0, 1], [.034, .035]), (WINE, CRIM, hexc("ff7a1a")), -.032, .10, .3, s, n=10, line=.75)
        W += fan(arm, .08 + .92 * u, np.radians(np.interp(u, [0, .6, 1], [-72, 12, 89])), np.interp(u, [0, .5, 1], [.18, .27, .30]), np.interp(u, [0, 1], [.040, .040]), (WINE, CRIM, hexc("ff7a1a")), .064, .10, .3, s, n=11, line=.75)      # うしろ側
        r = [.080, .062, .050, .032]
        P, T = melt([tube(arm, r, n=34, m=24, exact=True), orb(arm[-1], (.034,) * 3, 12, 18)], .0065, 5, 1300, 10)
        W += paint(P, T, WINE, [], .9, .2)
        W += sleeve(arm, r, (.80, .25, -.35), 9, .088, .029, lambda j: ((WINE, CRIM, hexc("f4501c")), (hexc("a01222"), hexc("ec3a1c"), hexc("ff9a24")), (WINE, CRIM, hexc("ff8a1e")))[j], s)
        Q = path(arm, 100); c, d = Q[92], nrm(Q[95] - Q[89])                     # 手首の金の輪と、かぎ爪
        W.append(gem(tube([c - d * .020, c + d * .020], [.052, .050], n=6, m=26, exact=True), GOLD, .95, .42))
        W.append(gem(orb(c + [0, -.050, 0], (.018, .012, .022), 12, 18), FIVE[0] if s > 0 else FIVE[4], .7, .4))
        W.append(gem(tube([arm[-1], arm[-1] + [-.018 * s, -.035, .055], arm[-1] + [-.060 * s, -.075, .085]], [.026, .018, .001], n=16, m=14, exact=True), GOLD, .9, .4))
        wings.append(swing(W, A([.10 * s, .03, 0]), .34 * s))
    # ---- 足: 右は高くかまえ、左は下へ。もものふさ羽、金のすね、大きな爪
    TAL = (hexc("f3a312"), hexc("33202e"))
    for s, knee, ank, foot in ((1, (.130, -.150, .600), (.135, -.120, .420), (.10, -.90, .45)), (-1, (-.115, -.010, .560), (-.135, .045, .330), (-.10, -.85, -.30))):
        hip, knee, ank = A([.080 * s, .040, .735]), A(knee), A(ank)
        P, T = melt([tube([hip, hip * .5 + knee * .5 + [.014 * s, -.012, 0], knee], [.108, .096, .048], n=20, m=24)], .0066, 4, 1100, 10)
        main += paint(P, T, WINE, [], 1.0, .2)
        d = nrm(knee - hip)
        L = np.linalg.norm(knee - hip)
        for i, (u, r, n, l, w) in enumerate(((.10, .100, 13, .110, .034), (.38, .096, 13, .110, .033), (.66, .080, 11, .110, .029), (.88, .056, 9, .110, .025))):
            main += ruff(hip + d * L * u, d, r, n, l, w, (WINE, CRIM, hexc("f4501c")) if i < 3 else (hexc("e8780e"), GOLD, HONEY), .14, .5 * (i % 2), line=.7)
        main.append(gem(tube([knee, knee * .5 + ank * .5, ank], [.032, .024, .026], n=16, m=16, exact=True), TAL[0], .95, .3))
        e = nrm(ank - knee)
        main.append(gem(tube([knee * .4 + ank * .6 - e * .022, knee * .4 + ank * .6 + e * .022], [.035, .033], n=6, m=22, exact=True), CRIM, .9, .4))
        f = nrm(A(foot))
        main += claw(ank, f, nrm(-e - f * (-e @ f)), .0300, TAL, .66, .6 if s > 0 else .2, k=1.1, nail=(1.7, 1.2), edge=hexc("ff3a1c"))
    # ---- 尾: 五色のかざり羽が、大きく弧をえがく。根元は短い羽のすそ
    root = A([0, .200, .590])
    for i, (a, l, c) in enumerate(((-2.45, .30, 0), (-2.1, .36, 1), (-1.78, .42, 0), (-1.36, .42, 0), (-1.04, .36, 1), (-.69, .30, 0))):
        d = A([np.cos(a), .30, np.sin(a)])
        main.append(quill([root, root + d * l * .4, root + d * l * .75, root + d * l + [0, -.02, .02]], .060, [(WINE, CRIM, FLAME), (hexc("d8620e"), GOLD, HONEY)][c], n=15, m=10))
    for q, w in ((((-.10, .30, .47), (-.34, .44, .35), (-.60, .42, .40), (-.80, .26, .60)), 0), (((.10, .30, .47), (.36, .44, .36), (.62, .42, .43), (.80, .26, .66)), 4), (((-.06, .32, .43), (-.22, .50, .20), (-.48, .54, .08), (-.70, .40, .20)), 3), (((.06, .32, .43), (.24, .50, .22), (.50, .54, .11), (.72, .40, .24)), 1), (((.0, .34, .40), (-.04, .56, .15), (.06, .68, -.04), (.26, .60, -.08)), 2)):
        main += plume([root, *q], .0105, FIVE[w], .066, 13, .125)
    # ---- 頭: 前後に長いたかの頭。まゆの骨が深く、くちばしは大きくかぎ形
    c = A([0, -.080, 1.530])
    top, _ = frame(turn(.16, .16, .05), c, c + [0, -.010, .010], 1.30)
    B = []
    S = [orb(c + [0, .010, .004], (.060, .088, .056), 22, 32), orb(c + [0, -.056, -.010], (.043, .050, .038), 16, 24), orb(c + [0, .060, -.012], (.050, .060, .054), 16, 24), orb(c + [0, -.030, -.026], (.048, .055, .034), 16, 24)]
    for s in (1, -1):
        S += [tube([c + [.010 * s, -.092, .016], c + [.036 * s, -.076, .034], c + [.060 * s, -.030, .050], c + [.074 * s, .030, .066]], [.012, .015, .015, .003], n=20, m=14)]
    P, T = melt(S, .0036, 5, 5600, 12)
    h = bv(P, T)
    mask = lambda p: np.where(p[:, 1] < c[1] - .004, np.abs(p[:, 2] - c[2] + .004 - .42 * np.abs(p[:, 0])) - np.interp(np.abs(p[:, 0]), [0, .03, .06], [.030, .024, .012]), 1.)
    B += [grade(g, lambda p: (WINE, .6 * sm(c[1] + .00, c[1] + .09, p[:, 1]))) for g in paint(P, T, CRIM, [(mask, hexc("fff0cc"))], 1.05, .24)]
    up = [c + [0, -.080, .006], c + [0, -.128, .014], c + [0, -.172, -.004], c + [0, -.192, -.052]]
    B.append(grade(gem(tube(up, [.031, .029, .020, .0015], n=28, m=20, flat=.95, exact=True), GOLD, 1.0, .36), lambda p: (hexc("c84e0c"), sm(c[2] - .004, c[2] - .050, p[:, 2]))))
    B.append(gem(tube([c + [0, -.078, -.028], c + [0, -.116, -.036], c + [0, -.148, -.044]], [.025, .021, .002], n=16, m=16, exact=True), hexc("c84e0c"), .9, .3))
    B += [gem(orb(c + [.016 * s, -.132, .026], (.004, .008, .004), 8, 12), INK, 0, 0) for s in (1, -1)]
    eye, shut = raptor((P, T), c, .68, .004, c[2] + .006, 1.06, hexc("ffb516"), hexc("fff27a"), hexc("4a0d1c"))
    for s in (1, -1):                                                           # 目じりから後ろへ流れる、かざり羽
        o = c + [.052 * s, .010, -.004]
        for q, w, cc in (((.036, .150, .040), .015, (WINE, CRIM, FLAME)), ((.036, .150, -.018), .014, (hexc("e06c0c"), GOLD, HONEY))):
            e = A(q) * [s, 1, 1]
            B.append(quill([o, o + e * .45 + [.006 * s, 0, -.004], o + e, o + e * 1.55 + [.02 * s, 0, .030]], w, cc, face=(s, -.35, .2), n=12, line=.7))
    # 冠: 額の金の飾りから、五色の長い羽が、炎のように後ろへなびく
    B.append(gem(tube([c + [0, -.096, .022], c + [0, -.075, .054], c + [0, -.010, .066], c + [0, .055, .054]], [.012, .022, .024, .012], n=26, m=18, flat=.55, out=(0, -.5, 1), exact=True), GOLD, .9, .42))
    B.append(gem(orb(c + [0, -.084, .055], (.012, .012, .017), 12, 18), hexc("22b0e8"), .8, .42))
    B += crest(c + [0, .030, .052], ((-.95, .34, 0), (.95, .36, 4), (-.52, .42, 3), (.52, .43, 1), (0, .48, 2)), (hexc("b01022"), hexc("f0641a")))
    main += top(B)
    eye, shut = top(eye), top(shut)
    # 首かざり: 五色の玉
    neck = lambda a: A([.146 * np.sin(a), -.050 - .158 * np.cos(a), 1.012 - .046 * np.cos(a)])
    for i, a in enumerate((-.92, -.46, 0, .46, .92)):
        o = neck(a) + [0, -.020, -.028]
        main += [gem(orb(o, (.024, .018, .028) if a else (.032, .022, .038), 14, 20), GOLD, .85, .42), gem(orb(o + [.006 * np.sin(a), -.014, 0], (.015, .010, .019) if a else (.021, .013, .027), 12, 18), FIVE[i], 0, .35)]
    main.append(ringof(neck, .0135, GOLD, 60, 12, .95, .42))
    # ---- まわりにうかぶ、五色の火の玉
    curl = [(.1, 0, 1, .5, .7), (-.7, 0, .60, -.3, .45)]
    for i, (x, z) in enumerate(((-.40, .50), (.42, .52), (-.24, 1.92), (.40, 1.98), (.0, .10))):
        k = FIVE[i]
        fl += fire((x, -.14, z), .12, .032, curl, (k * .72, k, np.clip(k * .4 + .6, 0, 1)), faces=360, waves=3, line=.8)
    FINER[0] = False
    lift = lambda G: [(A(g[0], float) + [0, 0, .20], *g[1:]) for g in G]
    return {"houou": lift(main), "houou@eye": lift(eye), "houou@shut": lift(shut), "houou@float": lift(fl), "houou@wingL": lift(wings[0]), "houou@wingR": lift(wings[1])}
