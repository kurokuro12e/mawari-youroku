"""なめらかな面を作るための共通部品（補間・ロフト・スイープ）。"""
import numpy as np

A = np.array


def nrm(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def sm(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def gauss(x, s):
    return np.exp(-(np.asarray(x) / s) ** 2)


def spline(xs, ys, x):
    """Catmull-Rom風の滑らかな補間。ys はベクトルでもよい。xs は増加列。"""
    xs, ys, x = np.asarray(xs, float), np.asarray(ys, float), np.asarray(x, float)
    m = np.gradient(ys, xs, axis=0)
    i = np.clip(np.searchsorted(xs, x, side="right") - 1, 0, len(xs) - 2)
    h = xs[i + 1] - xs[i]
    t = np.clip((x - xs[i]) / h, 0, 1)
    if ys.ndim > 1:
        t, h = t[..., None], h[..., None]
    return ((2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * h * m[i]
            + (-2 * t**3 + 3 * t**2) * ys[i + 1] + (t**3 - t**2) * h * m[i + 1])


def path(points, n):
    """制御点を通る曲線を弧長で等間隔に n 点。"""
    p = np.asarray(points, float)
    k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    d = spline(k, p, np.linspace(0, k[-1], 300))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(d, axis=0), axis=1))]
    q = np.linspace(0, s[-1], n)
    return np.stack([np.interp(q, s, d[:, c]) for c in range(3)], 1)


class Part:
    """格子状の面。grid[i][j]。uv は長さに比例した局所座標。"""

    def __init__(self, name, grid, closed=True, uv=None, bone=None, density=1.0, solid=0, sub=0):
        self.name, self.grid, self.closed = name, np.asarray(grid, float), closed
        self.bone, self.density, self.solid, self.sub = bone, density, solid, sub
        g = self.grid
        n, m = g.shape[:2]
        if uv is None:
            gg = np.concatenate([g, g[:, :1]], 1) if closed else g
            w = np.linalg.norm(np.diff(gg, axis=1), axis=2)
            u = np.concatenate([np.zeros((n, 1)), np.cumsum(w, 1)], 1)
            u = u / np.maximum(u[:, -1:], 1e-9)
            width = w.sum(1).max()
            v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=2).mean(1))]
            uv = np.stack([u * width, np.repeat(v[:, None], u.shape[1], 1)], 2)
        self.uv = np.asarray(uv, float)

    def faces(self):
        n, m = self.grid.shape[:2]
        out = []
        for i in range(n - 1):
            for j in range(m if self.closed else m - 1):
                k = (j + 1) % m
                out.append(([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j],
                            [self.uv[i, j], self.uv[i, j + 1], self.uv[i + 1, j + 1], self.uv[i + 1, j]]))
        return out


def rings_z(zs, rx, ryf, ryb, m, cx=0.0, cy=0.0, p=2.0):
    """高さごとの断面を積む。前後で奥行きを変えられる。th=0 が背面（継ぎ目）。"""
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    s, c = np.sin(th), np.cos(th)
    e = 2.0 / p
    X = np.sign(s) * np.abs(s) ** e
    Y = np.sign(c) * np.abs(c) ** e
    zs, rx, ryf, ryb = map(np.asarray, (zs, rx, ryf, ryb))
    cx = np.broadcast_to(cx, zs.shape)
    cy = np.broadcast_to(cy, zs.shape)
    g = np.zeros((len(zs), m, 3))
    g[..., 0] = cx[:, None] - rx[:, None] * X
    g[..., 1] = cy[:, None] + np.where(Y > 0, ryb[:, None], ryf[:, None]) * Y
    g[..., 2] = zs[:, None]
    return g


def sweep(pts, out, width, thick, m=8, sect=None):
    """曲線に沿って平たい断面を動かす。out は外向き。両端は細める前提。"""
    pts = np.asarray(pts, float)
    n = len(pts)
    t = nrm(np.gradient(pts, axis=0))
    out = np.broadcast_to(np.asarray(out, float), pts.shape)
    out = nrm(out - (out * t).sum(1, keepdims=True) * t)
    b = np.cross(t, out)
    th = np.linspace(0, 2 * np.pi, m, endpoint=False) - np.pi / 2
    if sect is None:
        a, h = np.cos(th), np.sin(th)
    else:
        a, h = sect(th)
    w = np.broadcast_to(width, n)[:, None, None]
    k = np.broadcast_to(thick, n)[:, None, None]
    return pts[:, None] + b[:, None] * a[None, :, None] * w + out[:, None] * h[None, :, None] * k


def axis_loft(o, d, side, ss, ra, rb, m, off=None, twist=0.0):
    """軸 o+d*s に沿うロフト。side 方向の半径 ra、直交方向 rb。"""
    d = nrm(d)
    side = nrm(np.asarray(side) - np.dot(side, d) * d)
    up = np.cross(side, d)
    th = np.linspace(0, 2 * np.pi, m, endpoint=False) + twist
    c = np.asarray(o) + np.asarray(ss)[:, None] * d
    if off is not None:
        c = c + np.asarray(off)
    return (c[:, None] + side * (np.cos(th)[None, :, None] * np.asarray(ra)[:, None, None])
            + up * (np.sin(th)[None, :, None] * np.asarray(rb)[:, None, None]))
