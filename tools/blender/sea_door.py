"""むすび扉: 野に立つ、遠い場所とつながる まるい石の扉。python world_build.py public/models/sea_door.glb sea_door"""
import numpy as np

import world_build_ref as ref
from sea_kit import key, lathe, stones


def setup(ns):
    global C, STONE, STONE2, STONE3, GOLD, CREAM, MOSS
    C = lambda h: np.array(ns["C"](h), float)
    ref.limb = ns["limb"]
    STONE, STONE2, STONE3, GOLD, CREAM, MOSS = C("cfc6d8"), C("a89cb8"), C("e8e2ee"), C("f2b93c"), C("fff6e2"), C("7cb860")
    for f in (dr_door, drl_door, dr_swirl):
        ns["asset"](f)


def dr_door(a):
    for i in range(3):
        lathe(a, [(2.9 - i * .5, 0), (2.9 - i * .5, .2), (2.84 - i * .5, .24)], stones(STONE, STONE2, STONE3, .3, .8), (0, 0, i * .2 - .1), n=44, sq=(1, .62))
    n = 22
    for i in range(n):                                                         # くさび石を ならべた輪
        t = -np.pi / 2 + (i + .5) / n * 2 * np.pi
        a.box((.66, .74, .56), (STONE, STONE3, STONE2)[i % 3], (1.86 * np.cos(t), 0, 2.35 + 1.86 * np.sin(t)), (0, -np.degrees(t), 0), .07)
    a.tube(1.52, .09, GOLD, (0, -.1, 2.35), (90, 0, 0), n=48, m=10)
    cols = [C("f0705a"), C("5ab0f0"), C("7cd06a"), C("f8cc4a"), C("b08af0"), C("fff0d0")]
    for i in range(6):                                                         # 六つの玉
        t = np.pi / 2 + i * np.pi / 3
        a.cyl(.30, .30, .16, GOLD, (1.86 * np.cos(t), -.34, 2.35 + 1.86 * np.sin(t)), (90, 0, 0), n=22, bevel=.03, line=.7)
        a.blob(.22, cols[i], (1.86 * np.cos(t), -.48, 2.35 + 1.86 * np.sin(t)), bump=0, sub=3, line=.7)
    for s in (-1, 1):
        lathe(a, [(.46, 0), (.46, .5), (.34, .62), (.30, 1.5), (.42, 1.66), (.42, 1.8)], stones(STONE, STONE2, STONE3, .36, .5), (s * 2.55, -.1, .1), n=20)
        a.blob(.30, GOLD, (s * 2.55, -.1, 2.12), bump=0, sub=3)
    for x, y, r, k in ((-1.9, -.9, .42, 1), (2.1, -.8, .34, 2), (1.0, .95, .4, 3), (-2.7, .4, .36, 4)):
        a.blob(r, MOSS, (x, y, .16), (1.3, 1, .5), .2, 3, k, line=.7)
    key(a, 0, -.42, 4.95, .62)


def drl_door(a):
    a.cyl(1.47, 1.47, .06, CREAM, (0, .05, 2.35), (90, 0, 0), n=48, line=0)


def dr_swirl(a):
    """扉の中で まわる光の うず"""
    for k in range(3):
        for j in range(9):
            u = j / 9
            t = k * 2.094 + u * 3.4
            r = .25 + u * 1.05
            a.cyl(.16 * (1 - u * .6), .16 * (1 - u * .6), .03, CREAM, (r * np.cos(t), 0, r * np.sin(t)), (90, 0, 0), n=12, line=0)
