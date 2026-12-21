"""Split each whole-body layer into the parts seen from outside (loaded first) and the deep parts.

Copies the compressed parts as they are, so no shape changes. The export runs this itself; run it by hand after
scripts/find_outer_parts.py:

    python3 scripts/split_outer.py
"""

import json
import os
import struct

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(REPO, "public", "models", "body-rest")
MANIFEST = os.path.join(REPO, "src", "data", "generated", "body-manifest.json")
OUTER_PARTS = os.path.join(REPO, "scripts", "outer_parts.json")
JSON_CHUNK, BIN_CHUNK = 0x4E4F534A, 0x004E4942


def read_parts(path):
    """Return the file's glTF header and its parts, each with its own accessors and compressed block."""
    with open(path, "rb") as f:
        data = f.read()
    size = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + size])
    blob = data[28 + size :]
    parts = []
    for index in gltf["scenes"][0]["nodes"]:
        node = gltf["nodes"][index]
        mesh = gltf["meshes"][node["mesh"]]
        if "children" in node or len(mesh["primitives"]) != 1:
            raise SystemExit(f"Cannot split {path}: {node['name']} is not a single plain part")
        view = gltf["bufferViews"][mesh["primitives"][0]["extensions"]["KHR_draco_mesh_compression"]["bufferView"]]
        start = view.get("byteOffset", 0)
        parts.append((node, mesh, gltf["accessors"], blob[start : start + view["byteLength"]]))
    return gltf, parts


def write_parts(path, header, parts):
    out = {k: header[k] for k in ("asset", "extensionsUsed", "extensionsRequired", "scene")}
    out |= {"scenes": [{**header["scenes"][0], "nodes": list(range(len(parts)))}]}
    out |= {"nodes": [], "meshes": [], "accessors": [], "bufferViews": []}
    blob = bytearray()
    for i, (node, mesh, accessors, block) in enumerate(parts):
        def moved(accessor):
            out["accessors"].append(accessors[accessor])
            return len(out["accessors"]) - 1

        prim = mesh["primitives"][0]
        draco = prim["extensions"]["KHR_draco_mesh_compression"]
        prim = {
            **prim,
            "attributes": {name: moved(a) for name, a in prim["attributes"].items()},
            "indices": moved(prim["indices"]),
            "extensions": {"KHR_draco_mesh_compression": {**draco, "bufferView": i}},
        }
        out["nodes"].append({**node, "mesh": i})
        out["meshes"].append({**mesh, "primitives": [prim]})
        out["bufferViews"].append({"buffer": 0, "byteLength": len(block), "byteOffset": len(blob)})
        blob += block + b"\0" * (-len(block) % 4)
    out["buffers"] = [{"byteLength": len(blob)}]
    text = json.dumps(out, separators=(",", ":"), ensure_ascii=False).encode()
    text += b" " * (-len(text) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(blob)))
        f.write(struct.pack("<II", len(text), JSON_CHUNK) + text)
        f.write(struct.pack("<II", len(blob), BIN_CHUNK) + bytes(blob))
    return os.path.getsize(path)


def split(manifest):
    """Split every whole-body layer again and put the files and sizes in the manifest."""
    with open(OUTER_PARTS, encoding="utf-8") as f:
        outer_names = set(json.load(f))
    for layer, entry in manifest["tiers"]["body-rest"]["layers"].items():
        whole, outer, deep = (os.path.join(MODELS, f"{layer}{part}.glb") for part in ("", ".outer", ".deep"))
        if os.path.exists(whole):
            header, parts = read_parts(whole)
        else:
            header, parts = read_parts(outer)
            parts += read_parts(deep)[1]
        parts.sort(key=lambda part: part[0]["name"])
        is_outer = lambda part: part[0]["extras"]["originalName"] in outer_names
        entry["file"] = f"/models/body-rest/{layer}.outer.glb"
        entry["bytes"] = write_parts(outer, header, [p for p in parts if is_outer(p)])
        entry["deepFile"] = f"/models/body-rest/{layer}.deep.glb"
        entry["deepBytes"] = write_parts(deep, header, [p for p in parts if not is_outer(p)])
        if os.path.exists(whole):
            os.remove(whole)
        print(f"[{layer}] outer {entry['bytes'] / 1024:.0f} KB, deep {entry['deepBytes'] / 1024:.0f} KB", flush=True)
    for tier in manifest["tiers"].values():
        tier["totals"]["bytes"] = sum(e["bytes"] + e.get("deepBytes", 0) for e in tier["layers"].values())
    manifest["totals"]["bytes"] = (
        sum(t["totals"]["bytes"] for t in manifest["tiers"].values()) + manifest["attachments"]["bytes"]
    )


if __name__ == "__main__":
    with open(MANIFEST, encoding="utf-8") as f:
        manifest = json.load(f)
    split(manifest)
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))
