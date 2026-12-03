"""Scene asset kit for blocky-town shorts -> out/assets.glb (+ .blend).

Top-level objects (Three.js looks them up by name):
  Character  (Root > Torso > Head/LeftArm/RightArm/LeftLeg/RightLeg, joint pivots)
  Acc_*      hair/hats, origin at the neck pivot so they parent straight onto Head
  House_A, House_B, Tree, Pine, Bush, Lamp, Car, Mailbox, Cloud
Material names are recolour slots (Shirt, Pants, Skin, Hair, Wall, Trim, Roof ...).
Blender is Z-up, assets face -Y; glTF export converts to Y-up facing +Z.
"""
import math
import sys
from pathlib import Path

import bpy  # first: makes bmesh/mathutils importable
import bmesh
from mathutils import Matrix, Vector

PALETTE = {
    # character slots (defaults; Three.js recolours per instance)
    "Skin": "#F2C49B", "Shirt": "#3D7BF0", "ArmLower": "#F2C49B", "Pants": "#2E3A5C",
    "Shoes": "#2A2A30", "Hair": "#4A2E1E", "HatBand": "#FFFFFF",
    # world
    "Wall": "#9FC7B5", "Trim": "#FFFFFF", "Roof": "#5B6170", "Window": "#9FD3F5",
    "Door": "#B5533C", "Foundation": "#8E8A84", "Porch": "#C9B79C", "Metal": "#3A3D44",
    "Trunk": "#7A5233", "Leaves": "#5DB648", "PineLeaves": "#2F7A45", "Bush": "#4FA43F",
    "CarBody": "#E24A3B", "Tyre": "#1E1F24", "Hub": "#C8CCD2", "Lamp": "#FFF4C8",
    "Brick": "#A9553F", "Marble": "#F1EEE6", "Copper": "#5FA38F", "Gold": "#E8B931", "Water": "#5EC4F0", "Glass": "#DDF3FF", "Wood": "#8A5A35", "Fur": "#D9A35B", "FurLight": "#F6E6CC", "Nose": "#1E1A1A", "NetMesh": "#F4F4F4", "SignBoard": "#FFFFFF", "Cardboard": "#C89A63", "Cheese": "#FFC93C", "Crust": "#D98E3A", "Pepperoni": "#C9372C", "Cloud": "#FFFFFF", "Mailbox": "#3E4C66", "Flag": "#E53B2F",
}

_mats = {}


def hex_lin(h):
    h = h.lstrip("#")
    s = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in s) + (1.0,)


def mat(name):
    if name not in _mats:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = hex_lin(PALETTE[name])
        b.inputs["Roughness"].default_value = 0.2 if name == "Window" else 0.65
        if name == "Lamp":
            b.inputs["Emission Color"].default_value = hex_lin(PALETTE[name])
            b.inputs["Emission Strength"].default_value = 2.0
        _mats[name] = m
    return _mats[name]


def link(o, parent=None, pivot=(0, 0, 0)):
    bpy.context.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(Vector(pivot))
    if parent is not None:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def finish(o, material, bevel, smooth=True, segs=3):
    o.data.materials.append(mat(material))
    for p in o.data.polygons:
        p.use_smooth = smooth
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = segs
        b.limit_method = "ANGLE"
        b.harden_normals = True
    return o


def from_bm(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return bpy.data.objects.new(name, me)


def box(name, size, center, material, parent=None, pivot=None, bevel=0.0, rot_z=0.0):
    pivot = Vector(pivot if pivot is not None else center)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    off = Vector(center) - pivot
    R = Matrix.Rotation(rot_z, 3, "Z")
    for v in bm.verts:
        v.co = R @ Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + off
    o = from_bm(name, bm)
    link(o, parent, pivot)
    return finish(o, material, bevel)


def cyl(name, r, h, center, material, parent=None, verts=12, axis="Z", bevel=0.0, r2=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif axis == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    o = from_bm(name, bm)
    link(o, parent, center)
    return finish(o, material, bevel, smooth)


def blob(name, r, center, material, parent=None, scale=(1, 1, 1), subd=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subd, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    o = from_bm(name, bm)
    link(o, parent, center)
    return finish(o, material, 0, smooth=False)


def prism(name, w, d, h, base_z, material, parent=None, overhang=0.6, axis="X", y=0.0):
    """Gable roof: ridge runs along `axis`. Slabs (thickness 0.35) so it reads as a roof."""
    bm = bmesh.new()
    t = 0.35
    if axis == "X":
        L, S = w / 2 + overhang, d / 2 + overhang
        for side in (-1, 1):
            q = [(-L, side * S, base_z - 0.25), (L, side * S, base_z - 0.25), (L, 0, base_z + h), (-L, 0, base_z + h)]
            _slab(bm, q, t)
    else:
        L, S = d / 2 + overhang, w / 2 + overhang
        for side in (-1, 1):
            q = [(side * S, -L + y, base_z - 0.25), (side * S, L + y, base_z - 0.25), (0, L + y, base_z + h), (0, -L + y, base_z + h)]
            _slab(bm, q, t)
    o = from_bm(name, bm)
    link(o, parent, (0, 0, 0))
    return finish(o, material, 0.06, segs=2)


def _slab(bm, quad, t):
    v = [bm.verts.new(p) for p in quad]
    up = [bm.verts.new((p[0], p[1], p[2] + t)) for p in quad]
    faces = [v[::-1], up, [v[0], v[1], up[1], up[0]], [v[1], v[2], up[2], up[1]],
             [v[2], v[3], up[3], up[2]], [v[3], v[0], up[0], up[3]]]
    for f in faces:
        try:
            bm.faces.new(f)
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def gable_fill(name, w, h, base_z, y, material, parent):
    """Triangle wall between eaves and ridge on a face at depth y (front/back gable)."""
    bm = bmesh.new()
    a = [bm.verts.new(p) for p in [(-w / 2, y, base_z), (w / 2, y, base_z), (0, y, base_z + h)]]
    b = [bm.verts.new((p.co.x, p.co.y + (0.3 if y < 0 else -0.3), p.co.z)) for p in a]
    for f in (a, b[::-1], [a[0], a[1], b[1], b[0]], [a[1], a[2], b[2], b[1]], [a[2], a[0], b[0], b[2]]):
        bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(name, bm)
    link(o, parent)
    return finish(o, material, 0, smooth=False)


# ---------------------------------------------------------------- character
def character():
    root = link(bpy.data.objects.new("Character", None))
    torso = box("Torso", (2, 1, 2), (0, 0, 3), "Shirt", root, (0, 0, 2), 0.08)
    box("Head", (1.45, 1.3, 1.3), (0, 0, 4.7), "Skin", torso, (0, 0, 4.0), 0.3)
    box("Neck", (0.7, 0.6, 0.2), (0, 0, 4.0), "Skin", torso, bevel=0.05)
    for side, lab in ((1, "Left"), (-1, "Right")):
        arm = box(f"{lab}Arm", (1, 1, 0.95), (side * 1.5, 0, 3.52), "Shirt", torso, (side * 1.5, 0, 3.6), 0.08)
        box(f"{lab}ArmLower", (0.96, 0.96, 1.08), (side * 1.5, 0, 2.5), "ArmLower", arm, bevel=0.08)
        leg = box(f"{lab}Leg", (1, 1, 1.72), (side * 0.5, 0, 1.14), "Pants", torso, (side * 0.5, 0, 2.0), 0.08)
        box(f"{lab}Shoe", (1.02, 1.12, 0.32), (side * 0.5, -0.05, 0.16), "Shoes", leg, bevel=0.1)
    return root


def accessories():
    """Hair/hats. Origin = neck pivot (0,0,4); head spans x±0.725, y±0.65, z 4.05..5.35."""
    P = (0, 0, 4.0)
    a = link(bpy.data.objects.new("Acc_Short", None), pivot=P)
    box("Short_top", (1.6, 1.45, 0.42), (0, 0.04, 5.3), "Hair", a, bevel=0.15)
    box("Short_back", (1.6, 0.42, 0.95), (0, 0.55, 4.95), "Hair", a, bevel=0.15)
    box("Short_fringe", (0.9, 0.3, 0.32), (-0.28, -0.6, 5.12), "Hair", a, bevel=0.1, rot_z=0.15)
    for s in (-1, 1):
        box(f"Short_side{s}", (0.2, 1.0, 0.6), (s * 0.78, 0.15, 5.0), "Hair", a, bevel=0.08)

    a = link(bpy.data.objects.new("Acc_Spiky", None), pivot=P)
    box("Spiky_base", (1.58, 1.42, 0.35), (0, 0.03, 5.28), "Hair", a, bevel=0.12)
    box("Spiky_back", (1.58, 0.4, 0.9), (0, 0.55, 4.95), "Hair", a, bevel=0.12)
    for i, (x, y, rz) in enumerate([(-0.5, -0.4, 0.3), (0, -0.45, 0), (0.5, -0.4, -0.3), (-0.35, 0.2, 0.5), (0.35, 0.25, -0.4), (0, 0.1, 0.1)]):
        o = cyl(f"Spike{i}", 0.32, 0.65, (x, y, 5.6), "Hair", a, verts=4, r2=0.02, smooth=False)
        o.rotation_euler = (0.35 if y < 0 else -0.3, rz, 0.6)

    a = link(bpy.data.objects.new("Acc_Bob", None), pivot=P)
    box("Bob_top", (1.62, 1.48, 0.45), (0, 0.04, 5.3), "Hair", a, bevel=0.18)
    box("Bob_back", (1.62, 0.45, 1.45), (0, 0.55, 4.7), "Hair", a, bevel=0.18)
    for s in (-1, 1):
        box(f"Bob_side{s}", (0.26, 1.2, 1.35), (s * 0.8, 0.12, 4.72), "Hair", a, bevel=0.12)
    box("Bob_band", (1.66, 0.25, 0.14), (0, -0.25, 5.45), "HatBand", a, bevel=0.05)

    a = link(bpy.data.objects.new("Acc_Bun", None), pivot=P)
    box("Bun_top", (1.58, 1.44, 0.36), (0, 0.04, 5.28), "Hair", a, bevel=0.15)
    box("Bun_back", (1.58, 0.4, 0.8), (0, 0.55, 5.0), "Hair", a, bevel=0.15)
    blob("Bun_ball", 0.42, (0, 0.35, 5.6), "Hair", a, subd=2)

    a = link(bpy.data.objects.new("Acc_Beanie", None), pivot=P)
    box("Beanie_cap", (1.62, 1.46, 0.75), (0, 0.02, 5.32), "Hair", a, bevel=0.32)
    box("Beanie_fold", (1.68, 1.52, 0.3), (0, 0.02, 5.05), "HatBand", a, bevel=0.12)

    a = link(bpy.data.objects.new("Acc_Cap", None), pivot=P)
    box("Cap_crown", (1.6, 1.45, 0.5), (0, 0.04, 5.33), "Hair", a, bevel=0.22)
    box("Cap_brim", (1.3, 0.75, 0.1), (0, -0.92, 5.12), "HatBand", a, bevel=0.05)

    a = link(bpy.data.objects.new("Acc_ChefHat", None), pivot=P)
    cyl("Chef_band", 0.72, 0.4, (0, 0, 5.45), "HatBand", a, verts=24, bevel=0.05)
    blob("Chef_puff", 0.8, (0, 0, 6.05), "HatBand", a, scale=(1, 1, 0.7), subd=2)
    for i, x in enumerate((-0.4, 0.4)):
        blob(f"Chef_puff{i}", 0.5, (x, 0, 6.0), "HatBand", a, subd=2)


# ---------------------------------------------------------------- props
def window(parent, x, z, w, h, y):
    t = 0.14
    box("Glass", (w, 0.1, h), (x, y + 0.02, z), "Window", parent)
    for dz in (-1, 1):
        box("Frame", (w + 2 * t, 0.22, t), (x, y - 0.06, z + dz * (h / 2 + t / 2)), "Trim", parent, bevel=0.03)
    for dx in (-1, 1):
        box("Frame", (t, 0.22, h), (x + dx * (w / 2 + t / 2), y - 0.06, z), "Trim", parent, bevel=0.03)
    box("Mullion", (0.08, 0.14, h), (x, y - 0.03, z), "Trim", parent)
    box("Mullion", (w, 0.14, 0.08), (x, y - 0.03, z), "Trim", parent)
    box("Sill", (w + 0.5, 0.4, 0.14), (x, y - 0.15, z - h / 2 - 0.16), "Trim", parent, bevel=0.03)


def siding(parent, w, d, h, z0, front=True, step=0.42):
    n = int(h / step)
    for i in range(n):
        z = z0 + step * (i + 0.5)
        if front:
            box("Board", (w + 0.04, 0.05, step * 0.82), (0, -d / 2 - 0.02, z), "Wall", parent)
        for s in (-1, 1):
            box("Board", (0.05, d, step * 0.82), (s * (w / 2 + 0.02), 0, z), "Wall", parent)


def house_a():
    W, D, H = 12, 9, 7.6
    root = link(bpy.data.objects.new("House_A", None))
    box("Foundation", (W + 0.3, D + 0.3, 0.7), (0, 0, 0.35), "Foundation", root, bevel=0.05)
    box("Body", (W, D, H), (0, 0, 0.7 + H / 2), "Wall", root)
    siding(root, W, D, H - 0.2, 0.8)
    for x in (-W / 2, W / 2):
        for y in (-D / 2, D / 2):
            box("Corner", (0.35, 0.35, H), (x, y, 0.7 + H / 2), "Trim", root, bevel=0.04)
    box("Fascia", (W + 0.4, D + 0.4, 0.35), (0, 0, 0.7 + H), "Trim", root, bevel=0.04)
    prism("Roof", W, D, 3.6, 0.7 + H + 0.1, "Roof", root, axis="X")
    for y in (-D / 2, D / 2):
        pass
    fy = -D / 2 - 0.05
    for x in (-3.6, 3.6):
        window(root, x, 6.3, 1.9, 1.9, fy)
    window(root, 0, 6.3, 1.4, 1.6, fy)
    window(root, 3.6, 2.9, 2.4, 2.0, fy)
    # door + porch
    box("Door", (1.5, 0.2, 2.8), (-2.4, fy + 0.05, 2.1), "Door", root, bevel=0.04)
    box("DoorFrame", (2.0, 0.25, 0.2), (-2.4, fy - 0.02, 3.6), "Trim", root, bevel=0.03)
    for dx in (-1, 1):
        box("DoorFrame", (0.2, 0.25, 2.9), (-2.4 + dx * 0.9, fy - 0.02, 2.15), "Trim", root, bevel=0.03)
    cyl("Knob", 0.08, 0.15, (-1.9, fy - 0.12, 2.1), "Hub", root, axis="Y", verts=8)
    box("PorchDeck", (5.2, 2.8, 0.45), (-2.4, fy - 1.4, 0.48), "Porch", root, bevel=0.05)
    for i in range(2):
        box("Step", (2.2, 0.55, 0.22), (-2.4, fy - 3.0 - i * 0.5, 0.42 - i * 0.2), "Porch", root, bevel=0.04)
    for dx in (-2.3, 2.3):
        box("Column", (0.32, 0.32, 3.4), (-2.4 + dx, fy - 2.55, 2.4), "Trim", root, bevel=0.04)
    box("PorchRoof", (5.8, 3.2, 0.3), (-2.4, fy - 1.4, 4.2), "Roof", root, bevel=0.05)
    box("PorchFascia", (5.8, 0.2, 0.35), (-2.4, fy - 3.0, 4.05), "Trim", root, bevel=0.03)
    box("Chimney", (1.2, 1.2, 4.2), (3.8, 1.5, 0.7 + H + 2.4), "Brick", root, bevel=0.05)
    box("ChimneyCap", (1.45, 1.45, 0.25), (3.8, 1.5, 0.7 + H + 4.5), "Foundation", root, bevel=0.04)
    return root


def house_b():
    W, D, H = 9, 10, 7.2
    root = link(bpy.data.objects.new("House_B", None))
    box("Foundation", (W + 0.3, D + 0.3, 0.7), (0, 0, 0.35), "Foundation", root, bevel=0.05)
    box("Body", (W, D, H), (0, 0, 0.7 + H / 2), "Wall", root)
    siding(root, W, D, H - 0.2, 0.8)
    for x in (-W / 2, W / 2):
        for y in (-D / 2, D / 2):
            box("Corner", (0.35, 0.35, H), (x, y, 0.7 + H / 2), "Trim", root, bevel=0.04)
    box("Fascia", (W + 0.4, D + 0.4, 0.35), (0, 0, 0.7 + H), "Trim", root, bevel=0.04)
    gable_fill("Gable", W, 4.0, 0.7 + H + 0.1, -D / 2, "Wall", root)
    gable_fill("GableBack", W, 4.0, 0.7 + H + 0.1, D / 2, "Wall", root)
    prism("Roof", W, D, 4.0, 0.7 + H + 0.1, "Roof", root, axis="Y")
    fy = -D / 2 - 0.05
    window(root, 0, 0.7 + H + 1.3, 1.3, 1.3, fy)
    for x in (-2.4, 2.4):
        window(root, x, 6.0, 1.7, 1.8, fy)
    window(root, 2.3, 2.9, 2.2, 2.0, fy)
    box("Door", (1.5, 0.2, 2.8), (-2.2, fy + 0.05, 2.1), "Door", root, bevel=0.04)
    for dx in (-1, 1):
        box("DoorFrame", (0.2, 0.25, 2.9), (-2.2 + dx * 0.9, fy - 0.02, 2.15), "Trim", root, bevel=0.03)
    box("DoorFrame", (2.0, 0.25, 0.2), (-2.2, fy - 0.02, 3.6), "Trim", root, bevel=0.03)
    box("Awning", (2.6, 1.3, 0.2), (-2.2, fy - 0.6, 4.0), "Roof", root, bevel=0.05)
    box("Stoop", (2.8, 1.8, 0.45), (-2.2, fy - 0.9, 0.48), "Porch", root, bevel=0.05)
    box("Step", (2.0, 0.55, 0.22), (-2.2, fy - 2.0, 0.2), "Porch", root, bevel=0.04)
    return root


def tree():
    root = link(bpy.data.objects.new("Tree", None))
    cyl("Trunk", 0.32, 4.2, (0, 0, 2.1), "Trunk", root, verts=7, r2=0.22, smooth=False)
    for i, (x, y, z, r) in enumerate([(0, 0, 4.9, 1.9), (0.9, 0.3, 4.3, 1.3), (-0.9, -0.2, 4.4, 1.35), (0.1, -0.5, 5.9, 1.2), (-0.2, 0.7, 5.2, 1.2)]):
        blob(f"Leaf{i}", r, (x, y, z), "Leaves", root)
    return root


def pine():
    root = link(bpy.data.objects.new("Pine", None))
    cyl("Trunk", 0.3, 2.0, (0, 0, 1.0), "Trunk", root, verts=6, smooth=False)
    for i, (z, r, h) in enumerate([(3.0, 2.4, 3.4), (4.8, 1.9, 3.0), (6.4, 1.3, 2.6)]):
        cyl(f"Cone{i}", r, h, (0, 0, z), "PineLeaves", root, verts=8, r2=0.05, smooth=False)
    return root


def bush():
    root = link(bpy.data.objects.new("Bush", None))
    for i, (x, r) in enumerate([(-0.6, 0.9), (0.5, 1.0), (0, 0.8)]):
        blob(f"B{i}", r, (x, 0.1 * i, 0.6 + 0.1 * i), "Bush", root, scale=(1, 1, 0.85))
    return root


def lamp():
    root = link(bpy.data.objects.new("Lamp", None))
    cyl("Base", 0.3, 0.5, (0, 0, 0.25), "Metal", root, verts=10)
    cyl("Pole", 0.12, 8.5, (0, 0, 4.5), "Metal", root, verts=10)
    box("Arm", (0.16, 2.0, 0.16), (0, -0.95, 8.65), "Metal", root)
    box("Head", (0.6, 1.1, 0.25), (0, -1.9, 8.55), "Metal", root, bevel=0.06)
    box("Bulb", (0.45, 0.9, 0.06), (0, -1.9, 8.41), "Lamp", root)
    return root


def car():
    root = link(bpy.data.objects.new("Car", None))
    box("Body", (2.6, 5.4, 1.1), (0, 0, 1.05), "CarBody", root, bevel=0.3)
    box("Cabin", (2.3, 2.8, 1.0), (0, 0.4, 1.95), "CarBody", root, bevel=0.3)
    box("Glass", (2.34, 2.5, 0.7), (0, 0.4, 2.0), "Window", root, bevel=0.15)
    for x in (-1.2, 1.2):
        for y in (-1.7, 1.75):
            cyl("Tyre", 0.5, 0.45, (x, y, 0.5), "Tyre", root, axis="X", verts=16, bevel=0.08)
            cyl("Hub", 0.25, 0.47, (x, y, 0.5), "Hub", root, axis="X", verts=12)
    for x in (-0.85, 0.85):
        box("Headlight", (0.5, 0.1, 0.25), (x, -2.7, 1.2), "Lamp", root, bevel=0.05)
    return root


def mailbox():
    root = link(bpy.data.objects.new("Mailbox", None))
    box("Post", (0.25, 0.25, 2.2), (0, 0, 1.1), "Porch", root, bevel=0.03)
    box("Box", (0.7, 1.3, 0.7), (0, 0, 2.5), "Mailbox", root, bevel=0.25)
    box("Flag", (0.06, 0.12, 0.6), (0.38, 0.3, 2.75), "Flag", root)
    return root


def cloud():
    root = link(bpy.data.objects.new("Cloud", None))
    for i, (x, z, r) in enumerate([(-2.2, 0, 1.7), (0, 0.6, 2.4), (2.3, 0.1, 1.8), (1.0, -0.3, 1.6), (-1.0, -0.3, 1.6)]):
        blob(f"C{i}", r, (x, 0, z), "Cloud", root, scale=(1, 0.8, 0.85), subd=2)
    return root


def pizza():
    """Slice lying flat, tip toward -Y, about 1.8 long."""
    root = link(bpy.data.objects.new("Pizza", None))
    bm = bmesh.new()
    pts = [(-0.75, 0.6), (0.75, 0.6), (0, -1.2)]
    lo = [bm.verts.new((x, y, 0)) for x, y in pts]
    hi = [bm.verts.new((x, y, 0.14)) for x, y in pts]
    for f in (lo[::-1], hi, [lo[0], lo[1], hi[1], hi[0]], [lo[1], lo[2], hi[2], hi[1]], [lo[2], lo[0], hi[0], hi[2]]):
        bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = link(from_bm("Cheese", bm), root)
    finish(o, "Cheese", 0.03, smooth=False, segs=1)
    box("Crust", (1.7, 0.32, 0.3), (0, 0.68, 0.12), "Crust", root, bevel=0.12)
    for i, (x, y) in enumerate([(-0.3, 0.2), (0.3, 0.15), (0, -0.45)]):
        cyl(f"Pep{i}", 0.17, 0.05, (x, y, 0.16), "Pepperoni", root, verts=12)
    return root

def city_hall():
    root = link(bpy.data.objects.new("CityHall", None))
    W, D, H = 30, 16, 10
    box("Plinth", (W + 1, D + 1, 1.2), (0, 0, 0.6), "Foundation", root, bevel=0.05)
    box("Body", (W, D, H), (0, 0, 1.2 + H / 2), "Marble", root, bevel=0.05)
    box("Cornice", (W + 1.2, D + 1.2, 0.8), (0, 0, 1.2 + H + 0.4), "Trim", root, bevel=0.1)
    box("Attic", (W - 2, D - 2, 1.6), (0, 0, 1.2 + H + 1.6), "Marble", root, bevel=0.05)
    fy = -D / 2
    for i in range(5):  # steps
        box("Step", (20 - i * 0.6, 1.0, 0.24), (0, fy - 6.4 + i * 0.9, 0.12 + i * 0.24), "Marble", root, bevel=0.04)
    box("PorchFloor", (20, 5.2, 1.2), (0, fy - 2.6, 0.6), "Marble", root, bevel=0.05)
    for i in range(6):
        x = -8.5 + i * 3.4
        cyl("Column", 0.6, 8.6, (x, fy - 4.4, 1.2 + 4.3), "Marble", root, verts=16)
        box("ColBase", (1.5, 1.5, 0.4), (x, fy - 4.4, 1.4), "Trim", root, bevel=0.05)
        box("ColCap", (1.5, 1.5, 0.4), (x, fy - 4.4, 9.6), "Trim", root, bevel=0.05)
    box("Entablature", (21, 5.6, 1.2), (0, fy - 2.6, 10.4), "Trim", root, bevel=0.06)
    gable_fill("Pediment", 21, 3.4, 11.0, fy - 5.3, "Marble", root)
    prism("PedRoof", 21, 5.6, 3.4, 11.0, "Copper", root, overhang=0.4, axis="Y", y=-2.6 + fy)
    for x in (-12, 12):
        for z in (4.2, 8.4):
            window(root, x, z, 2.2, 2.6, fy - 0.05)
    box("DoorL", (1.8, 0.2, 4.6), (-0.95, fy - 0.05, 3.5), "Door", root, bevel=0.04)
    box("DoorR", (1.8, 0.2, 4.6), (0.95, fy - 0.05, 3.5), "Door", root, bevel=0.04)
    box("DoorFrame", (4.4, 0.3, 0.4), (0, fy - 0.1, 6.0), "Gold", root, bevel=0.05)
    # clock tower
    box("Tower", (6.5, 6.5, 8), (0, 1, 1.2 + H + 2.4 + 4), "Marble", root, bevel=0.05)
    box("TowerCornice", (7.3, 7.3, 0.6), (0, 1, 1.2 + H + 2.4 + 8.2), "Trim", root, bevel=0.06)
    cyl("TowerRoof", 5.0, 5.0, (0, 1, 1.2 + H + 2.4 + 11), "Copper", root, verts=4, r2=0.05, smooth=False).rotation_euler[2] = math.pi / 4
    cyl("Spire", 0.15, 2.0, (0, 1, 1.2 + H + 2.4 + 14.3), "Gold", root, verts=8)
    cyl("ClockRim", 2.3, 0.4, (0, 1 - 3.3, 1.2 + H + 2.4 + 4.2), "Gold", root, axis="Y", verts=32, bevel=0.08)
    return root


def fountain():
    root = link(bpy.data.objects.new("Fountain", None))
    cyl("Basin", 4.2, 1.0, (0, 0, 0.5), "Marble", root, verts=32, bevel=0.15)
    cyl("Water", 3.75, 0.1, (0, 0, 0.92), "Water", root, verts=32)
    cyl("Pillar", 0.5, 2.6, (0, 0, 2.1), "Marble", root, verts=16)
    cyl("Bowl", 1.6, 0.4, (0, 0, 3.4), "Marble", root, verts=24, r2=1.1, bevel=0.08)
    cyl("Water2", 1.4, 0.06, (0, 0, 3.62), "Water", root, verts=24)
    return root


def jar():
    root = link(bpy.data.objects.new("Jar", None))
    cyl("Glass", 0.45, 1.0, (0, 0, 0.5), "Glass", root, verts=20, bevel=0.12)
    cyl("Neck", 0.36, 0.14, (0, 0, 1.06), "Glass", root, verts=20)
    cyl("Lid", 0.42, 0.2, (0, 0, 1.2), "Gold", root, verts=20, bevel=0.06)
    return root


def shelf():
    root = link(bpy.data.objects.new("Shelf", None))
    for x in (-6, 6):
        box("Upright", (0.4, 1.6, 12), (x, 0, 6), "Wood", root, bevel=0.05)
    for i in range(6):
        box("Board", (12.4, 1.6, 0.25), (0, 0, 0.3 + i * 2.2), "Wood", root, bevel=0.04)
    box("Back", (12, 0.15, 12), (0, 0.75, 6), "Wood", root)
    return root


def dog():
    root = link(bpy.data.objects.new("Dog", None))
    body = box("DogBody", (1.4, 2.4, 1.3), (0, 0, 1.7), "Fur", root, (0, 0, 1.7), 0.25)
    box("Belly", (1.2, 1.8, 0.3), (0, 0, 1.08), "FurLight", body, bevel=0.1)
    head = box("DogHead", (1.3, 1.2, 1.2), (0, -1.6, 2.75), "Fur", body, (0, -1.0, 2.2), 0.3)
    box("Snout", (0.8, 0.7, 0.55), (0, -2.35, 2.5), "FurLight", head, bevel=0.15)
    box("Nose", (0.32, 0.2, 0.22), (0, -2.72, 2.68), "Nose", head, bevel=0.06)
    for s in (-1, 1):
        box(f"Ear{s}", (0.3, 0.5, 0.7), (s * 0.6, -1.4, 3.05), "Nose", head, bevel=0.1)
        box(f"Eye{s}", (0.16, 0.06, 0.22), (s * 0.3, -2.21, 2.95), "Nose", head, bevel=0.03)
    for i, (x, y) in enumerate([(-0.45, -0.8), (0.45, -0.8), (-0.45, 0.8), (0.45, 0.8)]):
        box(f"DogLeg{i}", (0.42, 0.42, 1.15), (x, y, 0.58), "Fur", body, (x, y, 1.15), 0.1)
    tail = box("DogTail", (0.25, 0.25, 0.9), (0, 1.3, 2.6), "Fur", body, (0, 1.15, 2.2), 0.08)
    tail.rotation_euler[0] = -0.5
    return root


def extra_acc():
    P = (0, 0, 4.0)
    a = link(bpy.data.objects.new("Acc_TopHat", None), pivot=P)
    box("Hair_sides", (1.55, 1.4, 0.35), (0, 0.1, 5.2), "HatBand", a, bevel=0.12)
    cyl("Brim", 1.15, 0.12, (0, 0, 5.42), "Hair", a, verts=32, bevel=0.04)
    cyl("Crown", 0.75, 1.5, (0, 0, 6.2), "Hair", a, verts=32, bevel=0.06)
    cyl("Band", 0.77, 0.28, (0, 0, 5.62), "HatBand", a, verts=32)


def net():
    root = link(bpy.data.objects.new("Net", None))
    cyl("Handle", 0.09, 4.2, (0, 0, 2.0), "Wood", root, verts=8)
    n = 20
    for i in range(n):
        a = 2 * math.pi * i / n
        box(f"Hoop{i}", (0.12, 0.42, 0.12), (math.cos(a) * 0.95, 0, 4.95 + math.sin(a) * 0.95), "Metal", root, rot_z=0)
        bpy.context.object if False else None
    o = cyl("Bag", 0.95, 1.6, (0, 0.8, 4.95), "NetMesh", root, axis="Y", verts=16, r2=0.1, smooth=False)
    return root


def sign():
    root = link(bpy.data.objects.new("Sign", None))
    for x in (-2.2, 2.2):
        box("Post", (0.3, 0.3, 5.5), (x, 0.1, 2.75), "Wood", root, bevel=0.04)
    box("Board", (5.6, 0.25, 3.0), (0, 0, 4.2), "SignBoard", root, bevel=0.08)
    return root


def cardboard():
    root = link(bpy.data.objects.new("MovingBox", None))
    box("Carton", (1.6, 1.6, 1.3), (0, 0, 0.65), "Cardboard", root, bevel=0.05)
    box("Tape", (0.3, 1.62, 0.02), (0, 0, 1.31), "FurLight", root)
    return root


def sock_cloud():
    root = link(bpy.data.objects.new("SockCloud", None))
    for i, (x, z, r) in enumerate([(-1.6, 4.2, 1.4), (-1.6, 2.6, 1.45), (-1.5, 1.0, 1.5), (0.2, 0.0, 1.5), (1.9, -0.1, 1.35), (3.2, 0.1, 1.05), (-1.6, 5.4, 1.2)]):
        blob(f"S{i}", r, (x, 0, z), "Cloud", root, scale=(1, 0.8, 0.9), subd=2)
    return root

def gold_key():
    """Golden clock key, lying along -Y (tip), bow at +Y. ~1.6 long."""
    root = link(bpy.data.objects.new("GoldKey", None))
    cyl("Bow", 0.36, 0.14, (0, 0.55, 0), "Gold", root, axis="Z", verts=24, bevel=0.04)
    cyl("BowHole", 0.16, 0.16, (0, 0.55, 0), "Metal", root, axis="Z", verts=16)
    box("Shaft", (0.13, 1.1, 0.13), (0, -0.25, 0), "Gold", root, bevel=0.03)
    box("Tooth1", (0.32, 0.12, 0.12), (0.18, -0.68, 0), "Gold", root, bevel=0.02)
    box("Tooth2", (0.24, 0.1, 0.12), (0.14, -0.48, 0), "Gold", root, bevel=0.02)
    return root


def gear():
    """Clockwork gear, axis along Y (faces -Y), radius ~1."""
    root = link(bpy.data.objects.new("Gear", None))
    cyl("Disc", 0.85, 0.22, (0, 0, 0), "Gold", root, axis="Y", verts=32, bevel=0.04)
    cyl("Hub", 0.22, 0.32, (0, 0, 0), "Metal", root, axis="Y", verts=16)
    for i in range(12):
        a = 2 * math.pi * i / 12
        o = box(f"T{i}", (0.26, 0.22, 0.3), (math.cos(a) * 0.95, 0, math.sin(a) * 0.95), "Gold", root, bevel=0.03)
        o.rotation_euler[1] = -a
    for i in range(4):
        a = 2 * math.pi * i / 4 + 0.4
        cyl(f"Hole{i}", 0.17, 0.24, (math.cos(a) * 0.5, 0, math.sin(a) * 0.5), "Metal", root, axis="Y", verts=12)
    return root


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "out" / "assets")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    character(); accessories()
    house_a(); house_b(); tree(); pine(); bush(); lamp(); car(); mailbox(); cloud(); pizza()
    city_hall(); fountain(); jar(); shelf(); dog(); extra_acc(); net(); sign(); cardboard(); sock_cloud(); gold_key(); gear()
    # spread assets out in the .blend so they're easy to browse (export resets roots to origin anyway)
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB",
                              export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
