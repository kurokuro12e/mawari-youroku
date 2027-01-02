"""部品を一つだけ 差しかえる（もとに無い部品なら、うしろに足す）。ほかの部品は 1バイトも変えない。python -I graft.py もと.glb 新しい.glb 部品名 出力.glb"""
import json
import struct
import sys


def read(f):
    d = open(f, "rb").read()
    n = struct.unpack("<I", d[12:16])[0]
    return json.loads(d[20:20 + n]), d[28 + n:]


def main(old, new, name, out):
    (j, b), (k, c) = read(old), read(new)
    views = [b[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in j["bufferViews"]]
    if not any(m["name"] == name for m in j["meshes"]):                        # もとに無い: からの置き場を足してから 差しこむ
        q = next(m for m in k["meshes"] if m["name"] == name)["primitives"][0]
        n = len(j["accessors"])
        for i in range(len(q["attributes"]) + 1):
            j["accessors"].append({"bufferView": len(views)})
            j["bufferViews"].append({"buffer": 0})
            views.append(b"")
        at = {a: n + i for i, a in enumerate(q["attributes"])}
        j["meshes"].append({"name": name, "primitives": [{"attributes": at, "indices": n + len(at), "material": 0}]})
        j["nodes"].append({"name": name, "mesh": len(j["meshes"]) - 1})
        j["scenes"][0]["nodes"].append(len(j["nodes"]) - 1)
    p, q = (next(m for m in d["meshes"] if m["name"] == name)["primitives"][0] for d in (j, k))
    assert sorted(p["attributes"]) == sorted(q["attributes"])
    for x, y in [(p["attributes"][a], q["attributes"][a]) for a in p["attributes"]] + [(p["indices"], q["indices"])]:
        A, v = k["accessors"][y], k["bufferViews"][k["accessors"][y]["bufferView"]]
        i = j["accessors"][x]["bufferView"]
        j["accessors"][x] = {**A, "bufferView": i}
        o = v.get("byteOffset", 0)
        views[i] = c[o:o + v["byteLength"]]
        j["bufferViews"][i] = {**v, "byteLength": v["byteLength"]}
    data = b""
    for v, x in zip(j["bufferViews"], views):
        v["byteOffset"] = len(data)
        data += x + b"\0" * (-len(x) % 4)
    j["buffers"][0]["byteLength"] = len(data)
    s = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode()
    s += b" " * (-len(s) % 4)
    with open(out, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(s) + len(data)) + struct.pack("<II", len(s), 0x4E4F534A) + s + struct.pack("<II", len(data), 0x004E4942) + data)


main(*sys.argv[1:])
