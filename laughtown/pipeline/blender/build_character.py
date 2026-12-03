"""Build a blocky (R6-style) character in Blender and export it as GLB.

Usage:
    python3 build_character.py [config.json] [out_basename]

Every limb is its own object whose origin sits on its joint (neck, shoulders,
hips, waist), so Three.js can animate the character by rotating nodes:
    Root -> Torso -> Head, LeftArm, RightArm, LeftLeg, RightLeg
Blender is Z-up with the character facing -Y; the glTF exporter converts to
Three.js Y-up with the character facing +Z.
"""
import json
import sys
from pathlib import Path

import bpy  # must come first: it makes bmesh/mathutils importable
import bmesh
from mathutils import Matrix, Vector

DEFAULT = {
    "name": "Blocky",
    "colors": {
        "skin": "#E9B98C",
        "shirt": "#E5533D",
        "shirt_trim": "#F4E9D8",
        "pants": "#2B3A67",
        "shoes": "#F4E9D8",
        "hair": "#3B2418",
        "eyes": "#1B1B1F",
        "mouth": "#7A2E22",
    },
    "bevel": 0.06,
}


def hex_rgba(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


_mats = {}


def material(name, hex_color):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_rgba(hex_color)
    bsdf.inputs["Roughness"].default_value = 0.55
    _mats[name] = m
    return m


def empty(name, pivot, parent=None):
    o = bpy.data.objects.new(name, None)
    o.empty_display_size = 0.3
    bpy.context.collection.objects.link(o)
    set_world(o, pivot, parent)
    return o


def box(name, size, center, mat, parent=None, pivot=None, bevel=0.0):
    """Box of `size` centred at world `center`; object origin at world `pivot`."""
    pivot = Vector(pivot if pivot is not None else center)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    off = Vector(center) - pivot
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + off
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 3
        b.limit_method = "NONE"
    for p in me.polygons:
        p.use_smooth = True
    set_world(o, pivot, parent)
    return o


def set_world(o, pivot, parent):
    o.matrix_world = Matrix.Translation(Vector(pivot))
    if parent is not None:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()


def build(cfg):
    c = cfg["colors"]
    bv = cfg.get("bevel", 0.06)
    M = {k: material(k, v) for k, v in c.items()}

    root = empty("Root", (0, 0, 0))
    torso_pivot = (0, 0, 2.0)  # waist
    torso = box("Torso", (2, 1, 2), (0, 0, 3), M["shirt"], root, torso_pivot, bv)
    box("Collar", (1.0, 1.02, 0.12), (0, 0, 3.94), M["shirt_trim"], torso, bevel=0.03)
    box("Belt", (2.02, 1.02, 0.18), (0, 0, 2.09), M["pants"], torso, bevel=0.03)

    # Head: pivot at neck
    head = box("Head", (1.25, 1.15, 1.2), (0, 0, 4.62), M["skin"], torso, (0, 0, 4.0), 0.18)
    box("Hair", (1.33, 1.23, 0.38), (0, 0.04, 5.08), M["hair"], head, bevel=0.1)
    box("HairBack", (1.33, 0.4, 0.75), (0, 0.45, 4.8), M["hair"], head, bevel=0.1)
    fy = -0.585  # front face of head (Blender -Y is the front)
    for side in (-1, 1):
        box(f"Eye{'L' if side > 0 else 'R'}", (0.13, 0.04, 0.24),
            (side * 0.24, fy, 4.68), M["eyes"], head, bevel=0.03)
    box("Mouth", (0.34, 0.04, 0.08), (0, fy, 4.38), M["mouth"], head, bevel=0.02)

    for side, label in ((1, "Left"), (-1, "Right")):
        # Arms: pivot at shoulder, near the top of the arm
        sx = side * 1.5
        arm = box(f"{label}Arm", (1, 1, 1.0), (sx, 0, 3.5), M["shirt"], torso, (sx, 0, 3.5), bv)
        box(f"{label}Hand", (0.98, 0.98, 1.0), (sx, 0, 2.5), M["skin"], arm, bevel=bv)
        # Legs: pivot at hip
        lx = side * 0.5
        leg = box(f"{label}Leg", (1, 1, 1.6), (lx, 0, 1.2), M["pants"], torso, (lx, 0, 2.0), bv)
        box(f"{label}Shoe", (1.02, 1.1, 0.42), (lx, -0.05, 0.21), M["shoes"], leg, bevel=0.08)
    return root


def main():
    args = sys.argv[1:]
    cfg = dict(DEFAULT)
    if args and args[0].endswith(".json"):
        user = json.loads(Path(args.pop(0)).read_text())
        cfg["colors"] = {**DEFAULT["colors"], **user.get("colors", {})}
        cfg.update({k: v for k, v in user.items() if k != "colors"})
    out = Path(args[0] if args else Path(__file__).resolve().parent.parent / "out" / "character")
    out.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    build(cfg)
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(
        filepath=str(out.with_suffix(".glb")),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_animations=False,
    )
    print("wrote", out.with_suffix(".glb"), out.with_suffix(".blend"))


if __name__ == "__main__":
    main()
