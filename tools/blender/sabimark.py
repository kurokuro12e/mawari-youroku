"""サビ団のマーク「とじ目の鍵穴」（オリジナル）。輪かくが 大きな鍵穴。中に とじた片目、腰のところを さびのたれる太い かんぬきが ななめに ふさぐ
高さ およそ2・正面から見た形（よこ 右が+, たて 上が+）。人物（chara_sabi.py）と 物（gang.py）が同じ形を使う。画面の絵は src/sabimark.js（形の数字は同じ）
みがき団になると、BAR は金・DRIP は INK に染めかえる（sabidan.js の CLEAN）ので、色は この形だけで使うこと"""
import numpy as np

RIM, INK, EYE, BAR, DRIP, CAP = "fff3d6", "241e34", "fff1cf", "ff7d24", "e2601a", "ffb04e"
TILT, BY = np.radians(17), -.47
HEAD, SKIRT = (0, .36, .70), [(-.34, .0), (-.72, -1.02), (.72, -1.02), (.34, .0)]


def circ(x, y, r, n=32):
    return [(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]


def turn(P):
    c, s = np.cos(TILT), np.sin(TILT)
    return [(x * c - y * s, x * s + y * c + BY) for x, y in P]


def box(x0, x1, h):
    return turn([(x0, -h), (x1, -h), (x1, h), (x0, h)])


def drip(x, l, w=.085):
    """棒の下のふちから たれる さび"""
    y = BY + x * np.tan(TILT) - .08
    return [(x - w, y), (x - w, y - l)] + [(x + w * np.cos(t), y - l + w * np.sin(t)) for t in np.linspace(np.pi, 2 * np.pi, 9)][1:-1] + [(x + w, y - l), (x + w, y)]


def lid(r=.46, w=.085, cy=.74, n=7):
    """とじた目。下にふくらむ弓と、まつげ3本"""
    a = np.radians(np.linspace(212, 328, n + 1))
    p = lambda q, k: (k * np.cos(q), cy + k * np.sin(q))
    P = [[p(u, r + w), p(v, r + w), p(v, r - w), p(u, r - w)] for u, v in zip(a, a[1:])]
    for d in (228, 270, 312):
        q = np.radians(d)
        P.append([p(q - .10, r + .04), p(q, r + .25), p(q + .10, r + .04)])
    return P


x, y, r = HEAD
# (形, 色, 重なりの段)
SHAPES = [(circ(x, y, r + .13, 40), RIM, 0), ([(-.44, .0), (-.90, -1.16), (.90, -1.16), (.44, .0)], RIM, 0), (circ(x, y, r, 36), INK, 1), (SKIRT, INK, 1)] + [(P, EYE, 2) for P in lid()] + [
    (box(-1.24, 1.24, .215), INK, 3), (drip(-.44, .24), DRIP, 4), (drip(.34, .42), DRIP, 4), (box(-1.17, 1.17, .14), BAR, 5), (box(-1.22, -.98, .25), CAP, 6), (box(.98, 1.22, .25), CAP, 6)]
