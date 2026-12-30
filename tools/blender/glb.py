"""glb の読み込みと書き出し。座標はBlenderと同じ（前 -Y、上 +Z）で扱い、書き出すときだけ変換する。"""
import json
import struct

import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def to_z(p):
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def to_y(p):
    p = np.asarray(p)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)


class Glb:
    def __init__(self, path):
        b = open(path, "rb").read()
        n = struct.unpack("<I", b[12:16])[0]
        self.j, self.b = json.loads(b[20:20 + n]), b[28 + n:]

    def acc(self, i):
        a = self.j["accessors"][i]
        t, c = CT[a["componentType"]], NC[a["type"]]
        if "bufferView" in a:
            v = self.j["bufferViews"][a["bufferView"]]
            o, st = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride", 0)
            if st and st != c * t().itemsize:
                raw = np.frombuffer(self.b, np.uint8, st * (a["count"] - 1) + c * t().itemsize, o)
                idx = np.arange(a["count"])[:, None] * st + np.arange(c * t().itemsize)
                r = np.frombuffer(raw[idx].tobytes(), t).reshape(-1, c)
            else:
                r = np.frombuffer(self.b, t, a["count"] * c, o).reshape(-1, c)
        else:
            r = np.zeros((a["count"], c), t)
        if "sparse" in a:
            r, s = r.copy(), a["sparse"]
            vi, vv = (self.j["bufferViews"][s[k]["bufferView"]] for k in ("indices", "values"))
            ix = np.frombuffer(self.b, CT[s["indices"]["componentType"]], s["count"], vi.get("byteOffset", 0) + s["indices"].get("byteOffset", 0))
            r[ix] = np.frombuffer(self.b, t, s["count"] * c, vv.get("byteOffset", 0) + s["values"].get("byteOffset", 0)).reshape(-1, c)
        return r


class Writer:
    def __init__(self):
        self.j = {"asset": {"version": "2.0", "generator": "mawari-youroku"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
                  "materials": [], "accessors": [], "bufferViews": [], "buffers": [{}], "skins": [], "animations": [], "textures": [], "images": [], "samplers": []}
        self.b = bytearray()

    def view(self, data, target=None):
        self.b += b"\0" * (-len(self.b) % 4)
        v = {"buffer": 0, "byteOffset": len(self.b), "byteLength": len(data)}
        if target:
            v["target"] = target
        self.b += data
        self.j["bufferViews"].append(v)
        return len(self.j["bufferViews"]) - 1

    def acc(self, a, kind, norm=False, target=None):
        a = np.ascontiguousarray(a)
        ct = next(k for k, t in CT.items() if t == a.dtype.type)
        d = {"bufferView": self.view(a.tobytes(), target), "componentType": ct, "count": len(a), "type": kind}
        if norm:
            d["normalized"] = True
        if a.dtype == np.float32 and kind in ("VEC3", "SCALAR"):
            q = a.reshape(len(a), -1)
            d["min"], d["max"] = [float(x) for x in q.min(0)], [float(x) for x in q.max(0)]
        self.j["accessors"].append(d)
        return len(self.j["accessors"]) - 1

    def node(self, **k):
        self.j["nodes"].append(k)
        return len(self.j["nodes"]) - 1

    def image(self, png):
        self.j["images"].append({"bufferView": self.view(png), "mimeType": "image/png"})
        self.j["textures"].append({"source": len(self.j["images"]) - 1})
        return len(self.j["textures"]) - 1

    def material(self, name, **k):
        self.j["materials"].append({"name": name, **k})
        return len(self.j["materials"]) - 1

    def prim(self, pos, nor, tri, mat, col=None, uv=None, joints=None, weights=None):
        """col は線形RGB＋線の太さ(0〜1)。"""
        at = {"POSITION": self.acc(to_y(pos).astype(np.float32), "VEC3", target=34962), "NORMAL": self.acc(to_y(nor).astype(np.float32), "VEC3", target=34962)}
        if col is not None:
            at["COLOR_0"] = self.acc((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8), "VEC4", True, 34962)
        if uv is not None:
            at["TEXCOORD_0"] = self.acc(np.asarray(uv, np.float32), "VEC2", target=34962)
        if joints is not None:
            at["JOINTS_0"] = self.acc(joints.astype(np.uint8), "VEC4", target=34962)
            at["WEIGHTS_0"] = self.acc(weights.astype(np.float32), "VEC4", target=34962)
        t = np.asarray(tri).reshape(-1)
        return {"attributes": at, "indices": self.acc(t.astype(np.uint16 if len(pos) < 65536 else np.uint32), "SCALAR", target=34963), "material": mat}

    def save(self, path):
        self.j["buffers"][0]["byteLength"] = len(self.b)
        j = {k: v for k, v in self.j.items() if v != []}
        t = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode()
        t += b" " * (-len(t) % 4)
        self.b += b"\0" * (-len(self.b) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(self.b)))
            f.write(struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(self.b), b"BIN\0") + self.b)
