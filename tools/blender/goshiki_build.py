"""五色の鳥（レジェンド・A）。5体そろうと、鳳凰が解放される
赤=ホムラシャモ（軍鶏）、青=シズクサギ（鷺）、黄=ライズク（みみずく）、白=フブキダカ（鷹）、黒=ヨイノヤタ（三本足の烏）
体つき・翼のかまえ・冠を、一目で見分けられるように変える。前 -Y、上 +Z"""
import numpy as np

from chara_parts import INK, hexc
from chochi_build import brush, fire, grade, limb
from geo import A, nrm, path, sm
from houou_build import claw, coat, fan, plume, quill, raptor, ruff, sleeve, swing
from legend_build import ringof
from starters_build import bv
from tensei_build import frame, turn
from youkai_kit import FINER, decal, gem, melt, orb, oval, out, paint, tube

GOLD, HONEY = hexc("f7ad14"), hexc("ffd75a")
H = lambda s: tuple(hexc(c) for c in s.split())


def wing(s, arm, r, prim, sec, cov, small, yaw, base, band=GOLD, tilt=0.):
    """翼1枚。prim/sec/cov=(枚数, 向き3つ(度), 長さ3つ, 幅, 色)、small=二の腕の羽の色2組"""
    arm = [A(p, float) * [s, 1, 1] for p in arm]
    k3 = lambda v, n: np.interp(np.linspace(0, 1, n), [0, .5, 1], v)
    W = []
    n, a, l, w, c = prim
    W += fan(arm, k3([.70, .85, 1.], n), np.radians(k3(a, n)), k3(l, n), k3([w, w, w * .84], n), c, .034, .14, .8, s, n=15, m=8, at=(.34, .96))
    n, a, l, w, c = sec
    W += fan(arm, k3([.06, .38, .70], n), np.radians(k3(a, n)), k3(l, n), k3([w * .9, w, w], n), c, .020, .12, .5, s, n=13, at=(.30, .94))
    n, a, l, w, c = cov
    for y, k, cc in ((-.008, 1., c), (.056, .92, small[0])):                      # 表と裏
        W += fan(arm, k3([.06, .53, 1.], n), np.radians(k3(a, n)), k3(l, n) * k, k3([w] * 3, n), cc, y, .12, .4, s, n=11, line=.75)
    P, T = melt([tube(arm, r, n=30, m=22, exact=True), orb(arm[-1], (r[-1],) * 3, 12, 18)], .0065, 5, 1000, 10)
    W += paint(P, T, base, [], .9, .2) + sleeve(arm, r, (.75, .1, -.5), 7, .088, .031, lambda j: small[j % 2], s)
    Q = path(arm, 100)
    c, d = Q[90], nrm(Q[94] - Q[87])
    q = np.interp(.9, np.linspace(0, 1, len(r)), r)
    W.append(gem(tube([c - d * .017, c + d * .017], [q * 1.36, q * 1.30], n=6, m=24, exact=True), band, .95, .42))
    f, _ = frame(turn(yaw * s) @ turn(0, 0, tilt * s), arm[0], arm[0])           # yaw=後ろへ引く、tilt=上げる
    return f(W)


def leg(hip, knee, ank, foot, r, rows, base, tal, up=.2, shank=.024, toe=.022, band=None, **foot_):
    """ふさ羽のももと、かたいすね、つめ"""
    hip, knee, ank, foot = A(hip, float), A(knee, float), A(ank, float), nrm(A(foot, float))
    s = np.sign(hip[0]) or 1
    P, T = melt([tube([hip, hip * .5 + knee * .5 + [.012 * s, -.012, 0], knee], [r, r * .88, r * .42], n=18, m=22)], .0068, 4, 900, 10)
    R = paint(P, T, base, [], 1.0, .2)
    d, L = nrm(knee - hip), np.linalg.norm(knee - hip)
    for i, c in enumerate(rows):
        u = .10 + .78 * i / (len(rows) - 1)
        q = r * np.interp(u, [0, .5, 1], [.95, .92, .50])
        R += ruff(hip + d * L * u, d, q, int(8 + q * 45), .108, .030, c, .14, .5 * (i % 2), line=.7)
    e = nrm(ank - knee)
    R.append(gem(tube([knee, knee * .5 + ank * .5, ank], [shank * 1.25, shank * .92, shank], n=14, m=16, exact=True), tal[0], .95, .3))
    if band is not None:
        R.append(gem(tube([knee * .4 + ank * .6 - e * .020, knee * .4 + ank * .6 + e * .020], [shank * 1.36, shank * 1.3], n=6, m=22, exact=True), band, .9, .4))
    return R + claw(ank, foot, nrm(-e - foot * (-e @ foot)), toe, tal, .62, up, **foot_)


def neck_ruffs(Q, rows, cols, out_=.30):
    """首の羽。Q=首の道（下から上）、rows=(位置, 半径, 枚数, 長さ, 幅)"""
    R = []
    for i, (u, r, n, l, w) in enumerate(rows):
        k = int(u * 99)
        R += ruff(Q[k], Q[k] - Q[min(99, k + 2)], r, n, l, w, cols[i % len(cols)], out_, .5 * (i % 2), line=.7)
    return R


def skull(c, col, dark, face, size=(1, 1, 1), brow=1.0):
    """鳥の頭。(面, まゆの形つきの P,T)"""
    x, y, z = size
    S = [orb(c + [0, .010, .004], (.060 * x, .086 * y, .057 * z), 22, 32), orb(c + [0, -.054 * y, -.010], (.044 * x, .050, .040 * z), 16, 24), orb(c + [0, .055 * y, -.012], (.051 * x, .060, .054), 16, 24), orb(c + [0, -.030, -.026 * z], (.049 * x, .055, .034), 16, 24)]
    for s in (1, -1):
        S.append(tube([c + [.010 * s, -.090 * y, .016 * z], c + [.036 * s * x, -.076 * y, .034 * z], c + [.061 * s * x, -.030, .050 * z], c + [.076 * s * x, .030, .066 * z]], [.012 * brow, .015 * brow, .015 * brow, .003], n=20, m=14))
    P, T = melt(S, .0038, 5, 4600, 12)
    mask = lambda p: np.where(p[:, 1] < c[1] - .004, np.abs(p[:, 2] - c[2] + .004 - .42 * np.abs(p[:, 0])) - np.interp(np.abs(p[:, 0]), [0, .03, .06], [.030, .024, .012]), 1.)
    return [grade(g, lambda p: (dark, .6 * sm(c[1], c[1] + .09, p[:, 1]))) for g in paint(P, T, col, [(mask, face)], 1.05, .24)], (P, T)


def beak(c, L, w, col, tip, hook=1.0, gape=0.):
    """くちばし。L=長さ、hook=先のかぎの深さ"""
    b = c + [0, -.078, .004]
    q = [b, b + [0, -L * .42, .008 * hook], b + [0, -L * .82, -.010 * hook], b + [0, -L, -.056 * hook]]
    R = [grade(gem(tube(q, [w, w * .92, w * .60, .0015], n=26, m=18, flat=.95, exact=True), col, 1.0, .36), lambda p: (tip, sm(.35, 1.0, (b[1] - p[:, 1]) / L)))]
    e = b + [0, 0, -.030]
    R.append(gem(tube([e, e + [0, -L * .34, -.006 - gape * .4], e + [0, -L * .66, -.010 - gape]], [w * .78, w * .64, .002], n=16, m=14, exact=True), tip, .9, .3))
    return R + [gem(orb(b + [w * .5 * s, -L * .42, .008 + w * .70], (.0035, .007, .0035), 8, 12), INK, 0, 0) for s in (1, -1)]


def cheeks(c, rows, x=.052):
    R = []
    for s in (1, -1):
        for q, w, cc in rows:
            o, e = c + [x * s, .012, -.004], A(q) * [s, 1, 1]
            R.append(quill([o, o + e * .45 + [.006 * s, 0, -.004], o + e, o + e * 1.55 + [.015 * s, 0, .026]], w, cc, face=(s, -.35, .2), n=12, line=.7))
    return R


WG = []                                                          # 左右の翼。羽ばたけるように、体とは別の部品にする


def pose(yaw, lean, roll=0., up=0., piv=(0, 0, .65)):
    """体ごとの構え。足は、構えた後の腰の場所からのばす。(部品へ, 点へ)"""
    return frame(turn(yaw, lean, roll), piv, A(piv) + [0, 0, up])


def done(name, main, eye, shut, fl, z=0., act=None, still=()):
    """act=構え、still=構えに合わせて動かさない物（足・雲・日輪）"""
    FINER[0] = False
    l, r = WG
    WG.clear()
    if act:
        main, eye, shut, l, r = map(act, (main, eye, shut, l, r))
    main = [*main, *still]
    f = lambda G: [(A(g[0], float) + [0, 0, z], *g[1:]) for g in G]
    return {name: f(main), name + "@eye": f(eye), name + "@shut": f(shut), name + "@float": f(fl), name + "@wingL": f(l), name + "@wingR": f(r)}


CURL = [(.1, 0, 1, .5, .7), (-.7, 0, .60, -.3, .45)]


# ---- 赤: ホムラシャモ。しまった胴と長い足で、高く蹴りあげる軍鶏
def shamo():
    FINER[0] = True
    DARK, RED, FL, BASE = hexc("6d0f22"), hexc("d3202a"), hexc("ff6a1c"), hexc("7a1024")
    a, b_, g = (DARK, RED, FL), (hexc("a5141f"), hexc("f4511c"), HONEY), (hexc("e06c0c"), GOLD, HONEY)
    ink = (hexc("2a1428"), hexc("5a1230"), hexc("c21f2c"))
    breast = (hexc("4a0f22"), hexc("a8182a"), hexc("ff5a22"))
    S = [orb((0, -.030, .800), (.148, .160, .170), 24, 36), orb((0, .070, .660), (.108, .135, .130), 22, 32), tube([(0, -.02, .88), (0, -.075, 1.010), (0, -.050, 1.140), (0, -.060, 1.235)], [.112, .074, .052, .048], n=30, m=28), tube([(0, .10, .68), (0, .22, .73), (0, .30, .80)], [.090, .062, .032], n=18, m=22)]
    S += [orb((.066 * s, -.110, .830), (.080, .068, .100), 16, 24) for s in (1, -1)]
    P, T = melt(S, .0070, 6, 4200, 14)
    b = bv(P, T)
    main = paint(P, T, BASE, [], 1.15, .2)
    main += coat(b, [(.930, 13, 0), (.872, 15, .5), (.814, 16, 0), (.756, 16, .5), (.698, 14, 0), (.640, 12, .5), (.590, 10, 0)], lambda z: (0, np.interp(z, [.55, .7, .9], [.07, .03, -.02])), lambda q: breast if abs(q) < .85 else a, .102, .030)
    Q = path([(0, -.020, .900), (0, -.075, 1.010), (0, -.050, 1.140), (0, -.060, 1.230)], 100)
    main += neck_ruffs(Q, ((.95, .044, 9, .120, .019), (.75, .049, 10, .145, .021), (.52, .058, 11, .175, .024), (.28, .076, 13, .200, .027), (.06, .104, 14, .215, .030)), (b_, g), .30)
    act, at = pose(.46, -.44, .20, .24)
    legs = []
    for s in (1, -1):
        WG.append(wing(s, ((.115, .020, .880), (.275, .090, .950), (.420, .110, 1.075)), [.070, .052, .030], (9, (-30, 14, 56), (.42, .60, .62), .047, lambda i, n: (hexc("2a1428"), hexc("b0182a"), [FL, HONEY][i % 2])), (8, (-86, -60, -26), (.28, .40, .46), .045, (GOLD, FL, hexc("a5141f"))), (9, (-82, -30, 46), (.17, .23, .26), .034, g), (a, b_), .52, BASE, tilt=.40 if s > 0 else -.20))
    tal = (hexc("f0a01a"), hexc("2c1a2a"))
    legs += leg(at((.080, .010, .640)), (.300, -.270, .860), (.440, -.545, 1.000), (.10, -.15, 1.), .098, (a, a, b_, g), BASE, tal, .35, .030, .034, RED, k=1.18, nail=(1.75, 1.15), edge=hexc("8a7a90"))
    legs += leg(at((-.080, .040, .620)), (-.170, -.150, .500), (-.160, .070, .250), (-.12, -.62, -.72), .098, (a, a, b_, g), BASE, tal, -.1, .029, .032, RED, k=1.18, nail=(1.75, 1.15), edge=hexc("8a7a90"))
    for o, d in (((.400, -.465, .955), (.35, .35, -1.)), ((-.162, .010, .315), (0, 1., .42))):   # けづめ
        o, d = A(o), nrm(A(d))
        legs.append(gem(tube([o, o + d * .100, o + d * .215 + [0, -.02, .05]], [.023, .017, .001], n=14, m=12, exact=True), hexc("fff0c8"), .8, .3))
    r0 = A([0, .270, .760])                                                      # 尾: 炎のように立つ、かまの形の長い羽
    for i, (x, l, k) in enumerate(((-.50, .84, 0), (.50, .84, 0), (-.27, 1.04, 1), (.27, 1.06, 1), (0, 1.18, 2), (-.74, .58, 1), (.74, .58, 1), (-.14, .92, 2), (.14, .94, 2))):
        d = A([x * .75, .42, .82])
        e = A([x * 1.15, .75, -.10])
        q = [r0 + [x * .04, 0, 0], r0 + d * l * .45, r0 + d * l * .72 + e * l * .18, r0 + d * l * .74 + e * l * .55, r0 + d * l * .50 + e * l * .86]
        main.append(quill(q, .043, [ink, (DARK, RED, FL), (hexc("a5141f"), FL, HONEY)][k], face=(0, -1, .3), n=24, m=10, flat=.22, shape=(.5, .85, 1., .72, .02), at=(.30, .95)))
    c = A([0, -.105, 1.300])
    top, _ = frame(turn(-.30, .56, .02), c, c + [0, -.026, -.010], 1.20)
    B, ht = skull(c, RED, DARK, hexc("ffd9a0"), (.98, .92, 1.), 1.1)
    B += beak(c, .092, .030, GOLD, hexc("c84e0c"), .9)
    eye, shut = raptor(ht, c, .68, .004, c[2] + .006, 1.08, hexc("ffc21a"), hexc("fff58a"), hexc("3a0a18"))
    S = [tube([c + [0, -.070, .040], c + [0, -.020, .062], c + [0, .070, .046]], [.012, .018, .010], n=16, m=14)]       # とさかは炎
    for y, z, l in ((-.078, .036, .070), (-.042, .050, .120), (.000, .054, .165), (.042, .044, .185), (.076, .026, .165)):       # うしろへ流れる
        S.append(tube([c + [0, y, z], c + [.004, y + .020 + l * .16, z + l * .42], c + [0, y + .030 + l * .85, z + l * .80]], [.020, .017, .002], n=16, m=14, flat=.75))
    P, T = melt(S, .0044, 5, 1700, 10)
    B += [grade(g_, lambda p: (HONEY, .95 * sm(c[2] + .085, c[2] + .185, p[:, 2]))) for g_ in paint(P, T, hexc("f0321c"), [], 1.0, .28)]
    for s in (1, -1):                                                            # 肉ひげ
        B.append(gem(tube([c + [.018 * s, -.082, -.040], c + [.024 * s, -.094, -.074], c + [.022 * s, -.090, -.108]], [.009, .013, .004], n=14, m=14), hexc("f0321c"), .9, .32))
    B += cheeks(c, (((.034, .110, .020), .015, b_), ((.030, .100, -.035), .014, g)))
    main += top(B)
    fl = [x for p, l in (((-.46, -.20, .30), .13), ((.56, -.30, .56), .15), ((-.44, -.05, 1.30), .11), ((.06, -.10, .16), .13), ((.30, -.05, .24), .10)) for x in fire(p, l, l * .26, CURL, (hexc("e8360c"), hexc("ff9412"), hexc("ffee6a")), faces=360, waves=3, line=.8)]
    return done("shamo", main, top(eye), top(shut), fl, 0, act, legs)


# ---- 青: シズクサギ。長い首と一本足、しずくのかざり羽の、しずかな鷺
def sagi():
    FINER[0] = True
    NAVY, BLUE, SKY, ICE, BASE = hexc("123a86"), hexc("1f7fdc"), hexc("5cc4f6"), hexc("dff6ff"), hexc("1d4fa4")
    a, b_, g = (NAVY, BLUE, SKY), (hexc("2a78cc"), SKY, ICE), (hexc("9adcf8"), ICE, hexc("ffffff"))
    S = [orb((0, -.010, .800), (.138, .160, .165), 24, 34), orb((0, .110, .740), (.120, .165, .120), 20, 30), tube([(0, .10, .75), (0, .24, .68), (0, .32, .62)], [.100, .070, .035], n=18, m=22),
         tube([(0, -.030, .880), (0, -.115, .980), (0, -.110, 1.100), (0, -.010, 1.190), (0, .020, 1.290), (0, -.050, 1.375)], [.105, .076, .054, .048, .046, .048], n=44, m=26)]
    P, T = melt(S, .0070, 6, 4400, 14)
    b = bv(P, T)
    main = paint(P, T, BASE, [], 1.1, .2)
    main += coat(b, [(.905, 14, 0), (.850, 16, .5), (.795, 16, 0), (.740, 16, .5), (.685, 14, 0)], lambda z: (0, np.interp(z, [.6, .75, .9], [.09, .04, -.02])), lambda q: g if abs(q) < .75 else a, .088, .034)
    Q = path([(0, -.030, .880), (0, -.115, .980), (0, -.110, 1.100), (0, -.010, 1.190), (0, .020, 1.290), (0, -.045, 1.365)], 100)
    main += neck_ruffs(Q, ((.95, .042, 9, .095, .019), (.81, .043, 9, .100, .020), (.67, .045, 9, .110, .021), (.53, .049, 10, .115, .022), (.39, .056, 10, .125, .024), (.25, .068, 11, .140, .027)), (a, b_), .26)
    for i, (x, l) in enumerate(((-.075, .20), (.075, .20), (-.040, .27), (.040, .27), (0, .33))):       # 胸に長くたれる、かざり羽
        o = A([x, -.165, .915])
        main.append(quill([o, o + [x * .3, -.050, -l * .35], o + [x * .5, -.040, -l * .72], o + [x * .6, -.055, -l]], .024, g, n=16, m=8, line=.8))
    act, at = pose(.62, .04, .06)
    legs = []
    for s in (1, -1):
        WG.append(wing(s, ((.105, .030, .865), (.250, .090, 1.000), (.385, .070, 1.150), (.455, .010, 1.240)), [.074, .058, .044, .028], (9, (-48, 4, 58), (.44, .48, .46), .050, lambda i, n: (BLUE, NAVY, [SKY, ICE][i % 2])), (9, (-90, -82, -52), (.34, .46, .50), .048, (SKY, BLUE, NAVY)), (12, (-90, -50, 52), (.20, .28, .28), .037, b_), (a, b_), .30 if s > 0 else -.62, BASE, hexc("e9f4ff"), tilt=.36 if s > 0 else -.86))
    tal = (hexc("3a4a78"), hexc("1a1c3a"))
    legs += leg(at((.055, .060, .700)), (.030, .010, .480), (.020, .030, .050), (.25, -1, 0), .085, (a, b_, g), BASE, tal, .1, .019, .0165, hexc("e9f4ff"), k=2.1, nail=(1.2, .9), edge=hexc("7ad8ff"))
    legs += leg(at((-.065, .000, .700)), (.080, -.230, .600), (-.030, -.160, .420), (-.30, -.55, -.75), .085, (a, b_, g), BASE, tal, -.2, .019, .0155, hexc("e9f4ff"), k=1.9, nail=(1.2, .9), edge=hexc("7ad8ff"))
    r0 = A([0, .280, .660])
    for x, l, k in ((-.55, .36, 0), (.55, .36, 0), (-.28, .46, 1), (.28, .46, 1), (0, .54, 0)):
        d = A([x, .62, -.62])
        main.append(quill([r0, r0 + d * l * .4, r0 + d * l * .78 + [0, .02, .02], r0 + d * l + [x * .05, .06, .06]], .046, (a, b_)[k], n=15, m=9))
    c = A([0, -.110, 1.440])
    top, _ = frame(turn(-.34, .10, -.04), c, c + [0, -.006, 0], 1.24)
    B, ht = skull(c, hexc("e9f6ff"), SKY, hexc("ffffff"), (.90, 1.06, .92), .9)
    B += beak(c, .220, .0245, hexc("f2b63a"), hexc("d87416"), .35)
    eye, shut = raptor(ht, c, .74, .006, c[2] + .004, 1.0, hexc("22b8f0"), hexc("d4fbff"), NAVY)
    for s in (1, -1):                                                            # 目の上から後ろへ流れる、長いかざり羽
        for y, q, w in ((-.050, ((.052, -.020, .046), (.080, .090, .070), (.105, .220, .040), (.150, .350, .080), (.190, .440, .170)), .021), (.000, ((.050, .020, .024), (.080, .120, .020), (.110, .230, -.040), (.160, .330, -.030)), .017)):
            B.append(quill([c + [.030 * s, y - .020, .040 if y else .020]] + [c + A(p) * [s, 1, 1] for p in q], w, (NAVY, BLUE, SKY), face=(s * .5, -.4, 1), n=24, m=9, flat=.28, shape=(.4, .9, 1., .8, .02)))
    P, T = tube([c + [0, -.070, .036], c + [0, -.020, .056], c + [0, .060, .048], c + [0, .130, .070]], [.016, .028, .024, .003], n=24, m=18, flat=.7, out=(0, 0, 1), exact=True)
    B.append(gem((P, T), NAVY, .9, .3))
    B.append(gem(orb(c + [0, -.074, .046], (.012, .011, .016), 12, 18), hexc("7af0ff"), .8, .45))
    main += top(B)
    nk = lambda v: A([.118 * np.sin(v), -.060 - .130 * np.cos(v), .945 - .045 * np.cos(v)])
    main.append(ringof(nk, .010, hexc("e9f4ff"), 56, 10, .9, .4))
    from yo_parts import drop
    for v in (-.8, -.4, 0, .4, .8):
        main += drop(nk(v) + [0, -.014, -.030], .018 if v else .025, hexc("38c4f4"), hexc("ffffff"), 1.8, .8)
    fl = []
    for x, y, z, r in ((-.46, -.06, .42, .030), (.50, -.04, .50, .034), (-.40, -.02, 1.34, .026), (.42, -.02, 1.46, .030), (.28, -.16, .24, .022), (-.26, -.18, .20, .024)):
        fl += drop((x, y, z), r, hexc("38b4f0"), hexc("ffffff"), 2.1, .9)
    for r, w in ((.24, .010), (.36, .007)):                                      # 足もとの波紋
        fl.append(ringof(lambda v, r=r: A([.05 + r * np.sin(v), .02 - r * .82 * np.cos(v), .012]), w, hexc("8fe0ff"), 64, 8, .6, .1))
    return done("sagi", main, top(eye), top(shut), fl, 0, act, legs)


# ---- 黄: ライズク。まるい体と、いなずまの耳羽をもつ、みみずく
def raizuku():
    FINER[0] = True
    BRN, AMB, YEL, CRM, BASE = hexc("6a3414"), hexc("e8900c"), hexc("ffc51e"), hexc("fff0b0"), hexc("8a4a12")
    a, b_, g = (BRN, AMB, YEL), (hexc("c06a0c"), YEL, CRM), (hexc("f0b440"), CRM, hexc("fffdf0"))
    S = [orb((0, .010, .560), (.255, .225, .270), 28, 42), orb((0, .000, .800), (.225, .195, .175), 24, 38), orb((0, .110, .420), (.170, .150, .150), 20, 30)]
    P, T = melt(S, .0088, 8, 4600, 16)
    b = bv(P, T)
    main = paint(P, T, BASE, [], 1.15, .2)
    main += coat(b, [(.700, 20, 0), (.640, 21, .5), (.580, 22, 0), (.520, 22, .5), (.460, 21, 0), (.400, 19, .5), (.340, 16, 0)], lambda z: (0, .02), lambda q: g if abs(q) < .80 else a, .100, .042)
    bolt = A([(-.012, .070), (.034, .070), (.010, .016), (.042, .016), (-.026, -.080), (-.004, -.006), (-.036, -.006)])
    main += [decal(b, (x, z), bolt[::-1] * k, .036, hexc("e88a08"), rings=2) for x, z, k in ((0, .560, 1.25), (-.110, .600, .85), (.110, .600, .85))]
    for s in (1, -1):
        WG.append(wing(s, ((.205, .040, .690), (.335, .080, .800), (.450, .030, .910)), [.090, .068, .038], (9, (-30, 16, 66), (.36, .43, .40), .060, lambda i, n: (YEL, AMB, [BRN, CRM][i % 2])), (8, (-86, -66, -34), (.30, .38, .42), .058, (YEL, AMB, BRN)), (10, (-82, -28, 54), (.19, .25, .26), .044, b_), (a, b_), -.66, BASE, tilt=-.62))
    legs = []                                                                    # 雷雲にすわる
    C = [orb(c, (r * 1.15, r, r * .74), 16, 24) for *c, r in ((0, .02, .150, .240), (-.24, -.03, .130, .180), (.25, -.01, .135, .185), (-.40, .04, .110, .120), (.42, .06, .110, .130), (.10, -.18, .120, .150), (-.11, -.19, .115, .140), (.0, .24, .130, .180))]
    P, T = melt(C, .0100, 4, 3000, 12)
    legs += [grade(grade(q, lambda p: (hexc("2c2452"), .9 * sm(.16, .00, p[:, 2]))), lambda p: (hexc("b9b4e6"), .8 * sm(.20, .32, p[:, 2]))) for q in paint(P, T, hexc("6a60a8"), [], 1.1, .24)]
    from tensei_build import volute
    for x, y, z, r, s in ((-.34, -.16, .125, .085, 1), (.33, -.17, .125, .085, -1), (.0, -.33, .110, .075, -1)):
        legs.append(gem(volute((x, y, z), r, .032, s), hexc("8f86cc"), .95, .24))
    for x, y, l in ((-.22, -.16, 1.), (.20, -.14, 1.1), (.02, .10, .9)):             # 雲からおちる、いなずま
        q = A([(.0, .10), (-.035, -.005), (.020, .000), (-.012, -.10)]) * l
        for u, v, w in ((0, 1, (.010, .020)), (1, 2, (.018, .018)), (2, 3, (.020, .003))):
            legs.append(gem(tube([(x + q[u][0], y, .02 + q[u][1]), (x + q[v][0], y, .02 + q[v][1])], w, n=8, m=10, flat=.6, exact=True), hexc("ffe02e"), .8, .2))
    act, at = pose(.0, .16, .0, .06, (0, 0, .40))
    for s in (1, -1):
        legs += claw(at((.115 * s, -.200, .275)), nrm(A([.18 * s, -.9, -.25])), nrm(A([0, -.25, .95])), .050, (hexc("ffc21e"), hexc("33203a")), .58, .1, k=.72, nail=(1.55, 1.55), edge=hexc("ffe45a"))
    r0 = A([0, .200, .400])
    for x, l, k in ((-.60, .30, 0), (.60, .30, 0), (-.30, .36, 1), (.30, .36, 1), (0, .40, 0)):
        d = A([x, .66, -.55])
        main.append(quill([r0, r0 + d * l * .4, r0 + d * l * .78, r0 + d * l + [0, .02, .03]], .060, (a, b_)[k], n=14, m=9))
    back = coat(b, [(.930, 13, 0), (.880, 17, .5), (.820, 19, 0), (.760, 20, .5)], lambda z: (0, .0), lambda q: a, .095, .042, skip=lambda q, z: abs(q) < 1.15)
    # 顔: 目のまわりを、放射の羽がかこむ
    c = A([0, -.010, .830])
    top, _ = frame(turn(.10, -.08, .34), c, c + [.0, -.030, .020], 1.04)
    B = []
    for s in (1, -1):
        for j, (r, l, w, cc) in enumerate(((.048, .105, .021, b_), (.030, .076, .016, g))):
            n = 15
            for i in range(n):
                v = 2 * np.pi * i / n + .2 * j
                d = A([np.sin(v), 0, np.cos(v)])
                if d[0] * s < -.80:
                    continue
                o = A([.088 * s, 0, .012]) + c
                hit = lambda q: (lambda h: A(h[0]) if h[0] is not None else None)(b.ray_cast((q[0], -2, q[2]), (0, 1, 0)))
                q = [hit(o + d * (r + l * t)) for t in (0, .35, .7, 1.)]
                if any(p is None for p in q):
                    q = [hit(o + d * (r + l * .6 * t)) for t in (0, .35, .7, 1.)]
                    if any(p is None for p in q):
                        continue
                y = [.004, .018 - .003 * j, .018, .006]
                B.append(quill([p - [0, e + .010 * j, 0] for p, e in zip(q, y)], w, cc, face=(0, -1, 0), n=9, m=7, flat=.22, line=.6))
    disc = lambda s: decal(b, (.088 * s, c[2] + .012), oval(.066, .062), .024, hexc("3a1c18"), rings=3)
    B += [disc(1), disc(-1)]
    eye, shut = [], []
    for s in (1, -1):                                                            # 大きなまるい目。上まぶたがななめに切る
        o = (.088 * s, c[2] + .010)
        lid = lambda q, k=1.: np.c_[q[:, 0], np.minimum(q[:, 1], .026 * k + .42 * q[:, 0] * s)]
        eye += [decal(b, o, lid(oval(.052, .050)), .028, hexc("f08a00"), rings=3), decal(b, o, lid(oval(.045, .043)), .031, hexc("ffd21e"), rings=3), decal(b, (o[0], o[1] - .014), oval(.030, .022), .034, hexc("fff48a"), rings=2),
                decal(b, (o[0] - .004 * s, o[1] - .002), lid(oval(.019, .027), .9), .037, INK, rings=2), decal(b, (o[0] - .014, o[1] + .006), oval(.007, .007, 16), .041, hexc("ffffff"), rings=1)]
        brow = brush(b, o, [(-.060 * s, .000), (-.020 * s, .024), (.030 * s, .046), (.082 * s, .082)], [.004, .013, .013, .002], .040, hexc("3a1c18"), 31)
        eye.append(brow)
        shut += [brush(b, o, [(-.046 * s, -.004), (0, -.016), (.046 * s, .012)], [.003, .007, .002], .030, hexc("ffd21e"), 25), brow]
    h = A(b.ray_cast((0, -2, c[2] - .020), (0, 1, 0))[0])
    B += [gem(tube([h + [0, .020, .030], h + [0, -.034, .024], h + [0, -.062, -.006], h + [0, -.064, -.056]], [.020, .027, .021, .0015], n=24, m=18, exact=True), GOLD, 1., .36)]
    for s in (1, -1):                                                            # いなずまの形の耳羽
        o = c + [.110 * s, .010, .120]
        for k, (q, w, cc) in enumerate(((((.060, .00, .110), (.045, .01, .125), (.150, .02, .280)), .044, (BRN, AMB, YEL)), (((.040, -.02, .080), (.032, -.02, .095), (.100, -.02, .190)), .030, (hexc("e8900c"), YEL, CRM)))):
            B.append(quill([o + [0, -.020 * k, 0], *(o + A(p) * [s, 1, 1] - [0, .020 * k, 0] for p in q)], w, cc, n=20, m=10, flat=.30, shape=(.8, 1., .85, .66, .02)))
        for i in range(3):
            e = c + [.170 * s, .030, .060 - .055 * i]
            B.append(quill([e, e + [.040 * s, .02, .010], e + [.085 * s, .035, .012], e + [.125 * s, .05, .030]], .026, (a, b_, a)[i], face=(s * .3, -1, 0), n=11, line=.7))
    main += top(B)
    fl = []
    for x, y, z, k, v in ((-.50, -.12, .34, 1.0, .3), (.52, -.10, .38, 1.1, -.3), (-.42, -.04, 1.16, .9, .4), (.40, -.04, 1.22, .9, -.2)):       # うかぶ、いなずま
        q = A([(.030, .110), (-.030, .012), (.012, .004), (-.024, -.110)]) * k
        q = q @ A([[np.cos(v), np.sin(v)], [-np.sin(v), np.cos(v)]])
        P, T = melt([tube([(x + p[0], y, z + p[1]) for p in e], w, n=9, m=12, flat=.7) for e, w in ((q[:2], [.006, .024]), (q[1:3], [.022, .022]), (q[2:], [.024, .004]))], .0050, 2, 420, 6)
        fl += paint(P, T, hexc("ffe02e"), [], .9, .16)
    return done("raizuku", main + back, top(eye), top(shut), fl, 0, act, legs)


# ---- 白: フブキダカ。氷の岩から飛びたつ、まっ白な鷹
def fubuki():
    FINER[0] = True
    SLT, SIL, WHT, ICE, BASE = hexc("6f86b4"), hexc("c4d6ee"), hexc("fbfdff"), hexc("8fd8fa"), hexc("93a8cc")
    a, b_, g = (SLT, SIL, WHT), (hexc("a4bcdf"), WHT, hexc("ffffff")), (SIL, WHT, ICE)
    S = [orb((0, -.030, .700), (.158, .170, .185), 24, 36), orb((0, .070, .580), (.130, .150, .150), 22, 30), tube([(0, .05, .60), (0, .17, .500), (0, .26, .420)], [.115, .080, .040], n=18, m=22), tube([(0, -.030, .800), (0, -.065, .920), (0, -.090, 1.000)], [.125, .092, .074], n=22, m=26)]
    S += [orb((.072 * s, -.115, .730), (.090, .075, .105), 16, 24) for s in (1, -1)]
    P, T = melt(S, .0072, 6, 4200, 14)
    b = bv(P, T)
    main = paint(P, T, BASE, [], 1.1, .16)
    main += coat(b, [(.830, 15, 0), (.775, 16, .5), (.720, 17, 0), (.665, 17, .5), (.610, 16, 0), (.555, 14, .5)], lambda z: (0, np.interp(z, [.5, .6, .8], [.08, .04, -.03])), lambda q: b_ if abs(q) < .8 else a, .090, .037)
    Q = path([(0, -.030, .800), (0, -.065, .920), (0, -.088, .995)], 100)
    main += neck_ruffs(Q, ((.92, .064, 11, .110, .025), (.62, .076, 12, .125, .028), (.32, .096, 14, .145, .033), (.04, .122, 15, .160, .036)), (b_, a), .34)
    act, at = pose(.40, .98, .20, .20)
    legs = []
    for s in (1, -1):
        WG.append(wing(s, ((.110, .030, .800), (.270, .090, .890), (.410, .080, 1.060), (.470, .010, 1.250)), [.082, .064, .050, .030], (9, (4, 42, 84), (.42, .52, .52), .058, lambda i, n: (WHT, SIL, [hexc("3f62a8"), hexc("5aa8e4")][i % 2])), (8, (-80, -50, -14), (.32, .42, .48), .054, (WHT, SIL, hexc("5f86c4"))), (11, (-76, 0, 74), (.20, .28, .30), .042, g), (a, b_), .72, BASE, hexc("4cc2f2"), tilt=-.42))
    tal = (hexc("f4b832"), hexc("2a62b8"))
    legs += leg(at((.080, .000, .560)), (.190, -.060, .560), (.200, -.320, .440), (.15, -.35, .95), .100, (a, b_, b_), BASE, tal, .5, .028, .033, hexc("4cc2f2"), k=1.05, nail=(2.5, 1.25), edge=hexc("9cecff"))
    legs += leg(at((-.080, .000, .560)), (-.130, -.080, .500), (-.150, -.330, .350), (-.15, -.35, .95), .100, (a, b_, b_), BASE, tal, .5, .028, .033, hexc("4cc2f2"), k=1.05, nail=(2.5, 1.25), edge=hexc("9cecff"))
    r0 = A([0, .220, .450])
    for i, x in enumerate((-.66, .66, -.36, .36, -.12, .12)):
        l = .46 - .10 * abs(x)
        d = A([x, .62, -.42])
        main.append(quill([r0, r0 + d * l * .4, r0 + d * l * .78, r0 + d * l + [0, .02, .05]], .058, (WHT, SIL, hexc("4a72b8")), n=15, m=9, at=(.4, .98)))
    c = A([0, -.110, 1.075])
    top, _ = frame(turn(-.26, -.72, -.10), c, c + [0, -.012, .006], 1.42)
    B, ht = skull(c, WHT, SIL, hexc("7f98c8"), (1.02, .96, 1.), 1.12)
    B += beak(c, .100, .030, hexc("f6b92e"), hexc("2c3050"), 1.05)
    eye, shut = raptor(ht, c, .68, .004, c[2] + .006, 1.10, hexc("26b4f4"), hexc("d8fbff"), hexc("1c2a58"))
    for s in (1, -1):
        for j, (x, y, l, w) in enumerate(((.020, .010, .22, .022), (.040, .020, .19, .020), (.052, .034, .15, .018))):     # 後ろへ立つ、氷の冠羽
            o = c + [x * s, y, .054 - .012 * j]
            B.append(quill([o, o + [.018 * s * (j + .4), l * .30, l * .34], o + [.045 * s * (j + .4), l * .72, l * .52], o + [.080 * s * (j + .4), l * 1.05, l * .85]], w, (SIL, WHT, hexc("4cb8f0")), face=(s * .3, -.6, .8), n=15, m=8, flat=.28))
    B += cheeks(c, (((.036, .110, .012), .016, a), ((.034, .100, -.040), .015, b_)))
    B.append(gem(orb(c + [0, -.072, .046], (.013, .011, .018), 12, 18), hexc("38c8ff"), .8, .45))
    main += top(B)
    # 風になびく、青い首布
    nk = lambda u: A([.128 * np.sin(u), -.052 - .134 * np.cos(u), .868 - .030 * np.cos(u) + .008 * np.sin(3 * u)])
    main.append(gem(out(*tube([nk(u) for u in np.linspace(np.pi, 3 * np.pi, 60)], [.028, .032, .028], n=70, m=14, exact=True)), hexc("1f6fd0"), 1., .34))
    for q in ([(.04, .09, .90), (.20, .22, .90), (.36, .34, .98), (.54, .42, .90)], [(.03, .09, .88), (.14, .24, .80), (.30, .38, .84), (.44, .48, .74)]):
        main.append(grade(gem(out(*tube(q, [.018, .038, .044, .004], n=36, m=12, flat=.2, out=(0, -.5, 1), exact=True)), hexc("1f6fd0"), .95, .3), lambda p: (hexc("8fe4ff"), .8 * sm(.28, .54, p[:, 0]))))
    fl = []
    for x, y, z, r in ((-.46, -.10, .50, .044), (.50, -.08, .46, .050), (-.36, .0, 1.40, .038), (.36, .0, 1.46, .042)):                   # 雪の結晶
        for i in range(3):
            v = np.pi * i / 3 + x
            d = A([np.cos(v), 0, np.sin(v)]) * r
            fl.append(gem(tube([A([x, y, z]) - d, A([x, y, z]), A([x, y, z]) + d], [.007, .011, .007], n=7, m=9, exact=True), hexc("dff6ff"), .8, .1))
        fl.append(gem(orb((x, y, z), (r * .36, .012, r * .36), 10, 16), hexc("7ad4fa"), .6, .1))
    return done("fubuki", main, top(eye), top(shut), fl, 0, act, legs)


# ---- 黒: ヨイノヤタ。日輪をせおう、三本足の烏。翼をマントのようにたらす
def yata():
    FINER[0] = True
    INKY, VIO, LIL, BASE = hexc("1d1838"), hexc("3a2a78"), hexc("8a6ae0"), hexc("241d48")
    a, b_, g = (INKY, hexc("2e2460"), VIO), (hexc("241d48"), VIO, LIL), (hexc("e06c0c"), GOLD, HONEY)
    S = [orb((0, -.020, .720), (.160, .170, .195), 24, 36), orb((0, .070, .590), (.138, .150, .150), 22, 30), tube([(0, .06, .60), (0, .18, .490), (0, .26, .400)], [.115, .080, .040], n=18, m=22), tube([(0, -.030, .820), (0, -.060, .950), (0, -.085, 1.050)], [.128, .092, .076], n=24, m=26)]
    P, T = melt(S, .0072, 6, 4000, 14)
    b = bv(P, T)
    main = paint(P, T, BASE, [], 1.1, .22)
    main += coat(b, [(.860, 15, 0), (.800, 16, .5), (.740, 17, 0), (.680, 17, .5), (.620, 16, 0), (.560, 14, .5)], lambda z: (0, np.interp(z, [.5, .6, .8], [.08, .04, -.02])), lambda q: b_ if abs(q) < .8 else a, .094, .038)
    Q = path([(0, -.030, .820), (0, -.060, .950), (0, -.083, 1.045)], 100)
    main += neck_ruffs(Q, ((.94, .066, 11, .125, .026), (.66, .078, 12, .145, .030), (.36, .098, 14, .165, .035), (.06, .124, 15, .185, .039)), (b_, a), .46)
    act, at = pose(-.66, .05, -.04)
    legs = []
    for s in (1, -1):
        WG.append(wing(s, ((.120, .030, .850), (.300, .070, .960), (.440, .010, .900), (.500, -.050, .780)), [.084, .066, .054, .034], (8, (-88, -72, -46), (.52, .52, .40), .060, lambda i, n: (INKY, VIO, [LIL, hexc("f0a01a")][i % 2])), (9, (-96, -92, -86), (.44, .56, .60), .056, (hexc("2a2154"), INKY, LIL)), (11, (-94, -78, -40), (.22, .30, .24), .043, b_), (a, b_), .10 if s > 0 else -.95, BASE, tilt=.95 if s > 0 else -.02))
    tal = (hexc("f2a81c"), hexc("fff0c8"))
    legs += leg(at((.090, .030, .570)), (.170, -.100, .400), (.210, -.080, .055), (.45, -.90, 0), .102, (a, b_, g), BASE, tal, .1, .027, .026, VIO)
    legs += leg(at((-.090, .030, .570)), (-.130, .080, .400), (-.170, .170, .055), (-.55, -.80, 0), .102, (a, b_, g), BASE, tal, .1, .027, .026, VIO)
    legs += leg(at((.001, -.060, .540)), (-.030, -.270, .500), (-.040, -.310, .330), (-.12, -.80, .30), .086, (a, b_, g), BASE, (hexc("ffc42a"), hexc("fff0c8")), .7, .034, .042, VIO, k=1.05, nail=(1.9, 1.3), edge=hexc("ff5a1c"))       # 三本めの足は、前へかまえる
    r0 = A([0, .220, .430])
    for i, x in enumerate((-.62, .62, -.34, .34, 0)):
        l = .46 - .10 * abs(x)
        d = A([x, .60, -.66])
        main.append(quill([r0, r0 + d * l * .4, r0 + d * l * .78, r0 + d * l + [0, .04, .03]], .060, (INKY, VIO, LIL), n=15, m=9, at=(.4, .98)))
    # せおう日輪: 金の輪と、十六の光
    o = A([0, .200, 1.060])
    for r, w in ((.335, .017), (.270, .008)):
        legs.append(ringof(lambda v, r=r: o + [r * np.sin(v), 0, r * np.cos(v)], w, GOLD, 80, 12, .95, .42))
    for i in range(16):
        v = 2 * np.pi * i / 16
        d = A([np.sin(v), 0, np.cos(v)])
        l = .125 if i % 2 == 0 else .075
        legs.append(grade(gem(tube([o + d * .335, o + d * (.335 + l * .5), o + d * (.335 + l)], [.020, .017, .001], n=12, m=10, flat=.6, exact=True), hexc("f0561a") if i % 2 else GOLD, .85, .36), lambda p: (HONEY, .5 * sm(.38, .46, np.linalg.norm(p - o, axis=1)))))
    c = A([0, -.110, 1.125])
    top, _ = frame(turn(.84, .14, .06), c, c + [0, -.012, .006], 1.42)
    B, ht = skull(c, hexc("2e2562"), INKY, hexc("4e3c9c"), (1., 1.0, 1.), 1.1)
    B += beak(c, .150, .0315, hexc("4a4272"), hexc("1d1838"), .62)
    eye, shut = raptor(ht, c, .70, .005, c[2] + .006, 1.12, hexc("ff5a1c"), hexc("ffe25a"), INKY)
    for j, (x, y, l) in enumerate(((0, -.020, .20), (.024, .000, .19), (-.024, .000, .19), (.044, .024, .16), (-.044, .024, .16))):
        q = c + [x, y, .050 - abs(x) * .3]
        B.append(quill([q, q + [x * .6, l * .26, l * .40], q + [x * 1.6, l * .66, l * .60], q + [x * 2.6, l * 1.0, l * .92]], .021, (INKY, VIO, LIL), face=(0, -.7, .7), n=15, m=8, flat=.32))
    B += cheeks(c, (((.036, .115, .006), .016, b_), ((.034, .100, -.046), .015, a)))
    P, T = tube([c + [0, -.092, .020], c + [0, -.070, .050], c + [0, -.030, .060]], [.010, .019, .004], n=18, m=16, flat=.5, out=(0, -.5, 1), exact=True)
    B += [gem((P, T), GOLD, .85, .42), gem(orb(c + [0, -.080, .052], (.011, .011, .015), 12, 18), hexc("f03a2a"), .8, .45)]
    main += top(B)
    nk = lambda v: A([.152 * np.sin(v), -.050 - .162 * np.cos(v), .872 - .050 * np.cos(v)])       # 勾玉の首かざり
    for i, v in enumerate(np.linspace(-1.9, 1.9, 19)):
        main.append(gem(orb(nk(v) + [0, -.004, 0], (.0155,) * 3, 10, 14), [GOLD, hexc("8a6ae0")][i % 2], .7, .4))
    for v, k, cc in ((0, 1.35, hexc("f0482a")), (-.62, 1., hexc("3fc08a")), (.62, 1., hexc("3fc08a"))):
        e = nk(v) + [0, -.022, -.042 * k]
        t = np.linspace(-.6, 2.6, 12)
        main.append(gem(tube(np.c_[e[0] + .022 * k * np.sin(t) * 1., np.full(12, e[1]), e[2] + .024 * k * np.cos(t)], [.0175 * k, .0165 * k, .012 * k, .003], n=24, m=14), cc, .9, .42))
    fl = [x for p, l in (((-.52, -.12, .34), .12), ((.54, -.10, .40), .13), ((-.50, -.02, 1.34), .10), ((.50, -.02, 1.40), .10)) for x in fire(p, l, l * .26, CURL, (hexc("4a2aa8"), hexc("9a6af4"), hexc("ecdcff")), faces=360, waves=3, line=.8)]
    return done("yata", main, top(eye), top(shut), fl, 0, act, legs)
