"""'Empty Hands' kit -> out/forge_assets.glb (+ .blend).

Adds to the base kit (build_assets.py helpers):
  CharacterAdult   taller 20-year-old body (same head + joint layout, so clips, faces and Acc_* fit)
  Acc_Messy        Kai: messy tufts + one silver streak (HatBand slot = streak)
  Acc_Buzz         Rex: buzz cut
  Acc_TallBun      Elder Odette: tall stacked bun
  Acc_SpaceBuns    Juno: two space buns
  ForgeStone       stepped plinth + rough monolith + glowing rune ring (Rune slot is emissive)
  Hammer, Sword, Bow, Pan, Staff   held props: grip at origin, item extends along +Z (Blender)
"""
import math
import random
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402

K.PALETTE.update({
    "Rock": "#8C8F96", "RockDark": "#6A6D75", "Plinth": "#B9B2A4", "Rune": "#FF9A2E", "Steel": "#C9CED6",
    "HammerHead": "#4B5260", "Grip": "#5A3A22", "Crystal": "#7FE3FF", "String": "#EDE6D6", "PanBlack": "#2A2B30",
    "Moss": "#5E8C3A", "GolemStone": "#8B8F86", "GolemDark": "#6C7068", "Eye": "#FFB23A", "Rust": "#8A4B2A", "RustDark": "#5E3420",
    "Straw": "#E2C46B", "TargetRed": "#D23B2E", "Awning": "#E5533D", "AwningW": "#FFFFFF", "Crate": "#B98A52", "Apple": "#D83A2E",
    "Cloth": "#F4EFE6", "Cake": "#F6D7E2", "Ribbon": "#E5533D", "WallStone": "#A9A397", "GateWood": "#7A5233",
})
box, cyl, blob, link, finish, from_bm, mat = K.box, K.cyl, K.blob, K.link, K.finish, K.from_bm, K.mat


def character_adult():
    root = link(bpy.data.objects.new("CharacterAdult", None))
    torso = box("Torso", (2, 1, 2.3), (0, 0, 3.65), "Shirt", root, (0, 0, 2.5), 0.08)
    box("Head", (1.45, 1.3, 1.3), (0, 0, 5.5), "Skin", torso, (0, 0, 4.8), 0.3)
    box("Neck", (0.7, 0.6, 0.2), (0, 0, 4.8), "Skin", torso, bevel=0.05)
    for side, lab in ((1, "Left"), (-1, "Right")):
        arm = box(f"{lab}Arm", (1, 1, 1.1), (side * 1.5, 0, 4.3), "Shirt", torso, (side * 1.5, 0, 4.4), 0.08)
        box(f"{lab}ArmLower", (0.96, 0.96, 1.3), (side * 1.5, 0, 3.1), "ArmLower", arm, bevel=0.08)
        leg = box(f"{lab}Leg", (1, 1, 2.2), (side * 0.5, 0, 1.4), "Pants", torso, (side * 0.5, 0, 2.5), 0.08)
        box(f"{lab}Shoe", (1.04, 1.16, 0.34), (side * 0.5, -0.06, 0.17), "Shoes", leg, bevel=0.1)
    return root


def hair():
    P = (0, 0, 4.0)
    a = link(bpy.data.objects.new("Acc_Messy", None), pivot=P)
    box("Messy_top", (1.6, 1.45, 0.4), (0, 0.04, 5.3), "Hair", a, bevel=0.15)
    box("Messy_back", (1.6, 0.42, 0.9), (0, 0.55, 4.95), "Hair", a, bevel=0.15)
    for s in (-1, 1):
        box(f"Messy_side{s}", (0.2, 1.0, 0.55), (s * 0.78, 0.15, 5.02), "Hair", a, bevel=0.08)
    for i, (x, y, rx, ry, rz, h) in enumerate([(-0.45, -0.35, 0.5, -0.3, 0.2, 0.6), (0.05, -0.45, 0.6, 0.1, -0.1, 0.7),
                                                (0.5, -0.3, 0.45, 0.35, -0.3, 0.55), (-0.3, 0.2, -0.35, -0.3, 0.4, 0.55),
                                                (0.35, 0.25, -0.4, 0.3, -0.2, 0.6), (0.0, 0.0, 0.1, 0.0, 0.6, 0.5)]):
        o = box(f"Tuft{i}", (0.55, 0.5, h), (x, y, 5.55), "Hair", a, bevel=0.12)
        o.rotation_euler = (rx, ry, rz)
    o = box("Streak", (0.26, 0.5, 0.62), (-0.42, -0.5, 5.5), "HatBand", a, bevel=0.08)  # silver streak, front-left
    o.rotation_euler = (0.55, -0.32, 0.2)
    box("Fringe", (0.95, 0.3, 0.34), (0.25, -0.6, 5.12), "Hair", a, bevel=0.1, rot_z=-0.18)

    a = link(bpy.data.objects.new("Acc_Buzz", None), pivot=P)
    box("Buzz_top", (1.52, 1.38, 0.18), (0, 0.02, 5.3), "Hair", a, bevel=0.08)
    box("Buzz_back", (1.52, 0.2, 0.55), (0, 0.6, 5.05), "Hair", a, bevel=0.06)
    for s in (-1, 1):
        box(f"Buzz_side{s}", (0.1, 0.9, 0.4), (s * 0.74, 0.18, 5.1), "Hair", a, bevel=0.04)

    a = link(bpy.data.objects.new("Acc_TallBun", None), pivot=P)
    box("TB_top", (1.58, 1.44, 0.36), (0, 0.04, 5.28), "Hair", a, bevel=0.15)
    box("TB_back", (1.58, 0.4, 0.95), (0, 0.55, 4.95), "Hair", a, bevel=0.15)
    cyl("TB_stem", 0.42, 0.6, (0, 0.05, 5.7), "Hair", a, verts=20, bevel=0.06)
    blob("TB_bun1", 0.52, (0, 0.05, 6.2), "Hair", a, subd=2)
    blob("TB_bun2", 0.38, (0, 0.05, 6.75), "Hair", a, subd=2)
    cyl("TB_pin", 0.05, 1.5, (0, 0.05, 6.3), "HatBand", a, verts=6, axis="X")

    a = link(bpy.data.objects.new("Acc_SpaceBuns", None), pivot=P)
    box("SB_top", (1.58, 1.44, 0.34), (0, 0.04, 5.28), "Hair", a, bevel=0.15)
    box("SB_back", (1.58, 0.4, 0.85), (0, 0.55, 4.98), "Hair", a, bevel=0.15)
    for s in (-1, 1):
        blob(f"SB_bun{s}", 0.36, (s * 0.62, 0.15, 5.6), "Hair", a, subd=2)


def forge_stone():
    rng = random.Random(11)
    root = link(bpy.data.objects.new("ForgeStone", None))
    cyl("Step0", 4.6, 0.5, (0, 0, 0.25), "Plinth", root, verts=8, bevel=0.08, smooth=False)
    cyl("Step1", 3.6, 0.5, (0, 0, 0.75), "Plinth", root, verts=8, bevel=0.08, smooth=False)
    cyl("Step2", 2.7, 0.45, (0, 0, 1.22), "Plinth", root, verts=8, bevel=0.06, smooth=False)
    # monolith: jittered, faceted icosphere
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in bm.verts:
        j = 1 + rng.uniform(-0.07, 0.07)
        v.co = Vector((v.co.x * 1.7 * j, v.co.y * 1.3 * j, (v.co.z * 2.6 + 2.2 + 1.45) * 1.0))
        if v.co.z < 1.45: v.co.z = 1.45
    o = from_bm("Monolith", bm); link(o, root); finish(o, "Rock", 0, smooth=False)
    # rune ring: glowing glyph blocks around the waist of the stone
    for i in range(14):
        a = 2 * math.pi * i / 14
        z = 5.0 + (0.25 if i % 2 else -0.1)
        r = 1.0 / math.sqrt((math.cos(a) / 1.7) ** 2 + (math.sin(a) / 1.3) ** 2)
        ob = box(f"Rune{i}", (0.18, 0.12, 0.55 if i % 3 else 0.8), (math.cos(a) * (r * 0.93 + 0.04), math.sin(a) * (r * 0.93 + 0.04), z), "Rune", root, rot_z=a + math.pi / 2)
    # hand print slab on the front (faces -Y), glowing outline
    box("HandSlab", (1.15, 0.5, 1.35), (0, -1.35, 3.6), "RockDark", root, bevel=0.06)
    box("HandRune", (0.75, 0.06, 0.09), (0, -1.62, 4.12), "Rune", root)
    box("HandRune2", (0.75, 0.06, 0.09), (0, -1.62, 3.08), "Rune", root)
    for s in (-1, 1):
        box(f"HandRuneV{s}", (0.09, 0.06, 0.95), (s * 0.43, -1.62, 3.6), "Rune", root)
    for k in range(5):  # moss clumps on the steps
        blob(f"Moss{k}", rng.uniform(0.3, 0.5), (rng.uniform(-3, 3), rng.uniform(-3, 3), 1.0), "Moss", root, scale=(1, 1, 0.45))
    return root


def weapons():
    r = link(bpy.data.objects.new("Hammer", None))
    cyl("Handle", 0.15, 3.6, (0, 0, 1.2), "Grip", r, verts=10, bevel=0.03)
    box("Head", (1.7, 1.05, 1.05), (0, 0, 3.25), "HammerHead", r, bevel=0.14)
    for s in (-1, 1):
        box(f"Band{s}", (0.18, 1.12, 1.12), (s * 0.55, 0, 3.25), "Rune", r, bevel=0.04)
        box(f"Face{s}", (0.14, 0.85, 0.85), (s * 0.9, 0, 3.25), "Steel", r, bevel=0.06)
    cyl("Pommel", 0.24, 0.3, (0, 0, -0.55), "HammerHead", r, verts=10, bevel=0.05)

    r = link(bpy.data.objects.new("Sword", None))
    cyl("Grip", 0.11, 0.75, (0, 0, 0.05), "Grip", r, verts=8)
    blob("Pommel", 0.17, (0, 0, -0.38), "Gold", r, subd=1)
    box("Guard", (0.95, 0.24, 0.16), (0, 0, 0.48), "Gold", r, bevel=0.05)
    box("Blade", (0.3, 0.08, 2.2), (0, 0, 1.66), "Steel", r, bevel=0.02)
    cyl("Tip", 0.21, 0.42, (0, 0, 2.96), "Steel", r, verts=4, r2=0.01, smooth=False).scale = (1, 0.38, 1)

    r = link(bpy.data.objects.new("Bow", None))
    n = 9
    for i in range(n):
        a = math.radians(-60 + 120 * i / (n - 1))
        o = box(f"Limb{i}", (0.16, 0.16, 0.42), (-math.cos(a) * 1.6 + 1.6, 0, math.sin(a) * 1.6), "Wood", r, bevel=0.03)
        o.rotation_euler[1] = -a
    box("BowGrip", (0.22, 0.22, 0.4), (0, 0, 0), "Grip", r, bevel=0.04)
    box("String", (0.03, 0.03, 2.75), (0.8, 0, 0), "String", r)

    r = link(bpy.data.objects.new("Pan", None))
    cyl("PanHandle", 0.09, 1.3, (0, 0, 0.3), "Grip", r, verts=8)
    cyl("PanBody", 0.75, 0.2, (0, 0, 1.6), "PanBlack", r, axis="Y", verts=24, bevel=0.05)
    cyl("PanRim", 0.78, 0.08, (0, -0.1, 1.6), "Steel", r, axis="Y", verts=24)

    r = link(bpy.data.objects.new("Staff", None))
    cyl("StaffPole", 0.11, 5.6, (0, 0, 1.4), "Wood", r, verts=8, bevel=0.03)
    for z in (3.9, 4.15):
        cyl("StaffBand", 0.15, 0.1, (0, 0, z), "Gold", r, verts=8)
    o = cyl("Crystal", 0.32, 0.9, (0, 0, 4.75), "Crystal", r, verts=6, r2=0.02, smooth=False)
    cyl("CrystalBase", 0.32, 0.35, (0, 0, 4.15 + 0.12), "Crystal", r, verts=6, r2=0.32, smooth=False)


def golem():
    """Rig: Golem (root at hips) > GTorso (pivot z=14) > GHead (pivot z=27), GLArm/GRArm (pivot z=25.5), GLLeg/GRLeg (pivot z=14). Faces -Y."""
    rng = random.Random(5)
    root = link(bpy.data.objects.new("Golem", None))
    torso = box("GTorso", (15, 9, 13), (0, 0, 20.5), "GolemStone", root, (0, 0, 14), 0.9)
    box("GBelly", (10, 1.2, 7), (0, -4.6, 19), "GolemDark", torso, bevel=0.5)
    head = box("GHead", (8.5, 7.5, 7.5), (0, -0.8, 31), "GolemStone", torso, (0, 0, 27), 0.8)
    box("GBrow", (8.8, 1.6, 1.6), (0, -4.6, 32.6), "GolemDark", head, bevel=0.4)
    for sx in (-1, 1):
        box(f"GEye{sx}", (1.7, 0.4, 1.1), (sx * 2.0, -4.6, 31.0), "Eye", head, bevel=0.15)
    box("GJaw", (6.0, 1.0, 1.6), (0, -4.6, 28.4), "GolemDark", head, bevel=0.3)
    box("GMouth", (4.0, 0.4, 0.7), (0, -5.05, 28.6), "Eye", head, bevel=0.1)
    for side, lab in ((1, "L"), (-1, "R")):
        arm = box(f"G{lab}Arm", (5.5, 6, 15), (side * 10.3, 0, 18.5), "GolemStone", torso, (side * 10.3, 0, 25.5), 0.8)
        box(f"G{lab}Fist", (6.5, 6.8, 5.5), (side * 10.3, -0.3, 9.8), "GolemDark", arm, bevel=0.8)
        leg = box(f"G{lab}Leg", (6, 6.5, 12.5), (side * 4.2, 0, 7.8), "GolemStone", torso, (side * 4.2, 0, 14), 0.8)
        box(f"G{lab}Foot", (7, 10, 3.2), (side * 4.2, -1.8, 1.6), "GolemDark", leg, bevel=0.7)
    for i in range(10):  # moss patches on shoulders/head
        tgt = [torso, head][i % 2]
        blob(f"GMoss{i}", rng.uniform(1.0, 1.8), (rng.uniform(-6, 6), rng.uniform(-3, 3), 27 if tgt is torso else 34.8), "Moss", tgt, scale=(1, 1, 0.4))
    # rusty sword stuck in the right foot (top surface), tilted
    rs = link(bpy.data.objects.new("GStuckSword", None), pivot=(-4.2, -6.0, 3.2))
    rs.parent = root
    cyl("SGrip", 0.16, 1.1, (-4.2, -6.0, 5.6), "RustDark", rs, verts=8)
    box("SGuard", (1.4, 0.34, 0.24), (-4.2, -6.0, 5.0), "Rust", rs, bevel=0.06)
    box("SBlade", (0.42, 0.12, 2.6), (-4.2, -6.0, 3.7), "Rust", rs, bevel=0.03)
    blob("SPommel", 0.26, (-4.2, -6.0, 6.25), "RustDark", rs, subd=1)
    rs.rotation_euler = (0.3, -0.25, 0)
    return root


def town_props():
    r = link(bpy.data.objects.new("RustySword", None))   # loose copy for Kai to hold (grip at origin, +Z)
    cyl("RGrip", 0.16, 1.1, (0, 0, 0), "RustDark", r, verts=8)
    box("RGuard", (1.4, 0.34, 0.24), (0, 0, 0.62), "Rust", r, bevel=0.06)
    box("RBlade", (0.42, 0.12, 2.6), (0, 0, 2.0), "Rust", r, bevel=0.03)
    blob("RPommel", 0.26, (0, 0, -0.62), "RustDark", r, subd=1)

    r = link(bpy.data.objects.new("SwordBent", None))
    cyl("Grip", 0.11, 0.75, (0, 0, 0.05), "Grip", r, verts=8)
    box("Guard", (0.95, 0.24, 0.16), (0, 0, 0.48), "Gold", r, bevel=0.05)
    box("Blade1", (0.3, 0.08, 1.1), (0, 0, 1.1), "Steel", r, bevel=0.02)
    o = box("Blade2", (0.3, 0.08, 1.3), (0.5, 0, 2.05), "Steel", r, bevel=0.02); o.rotation_euler[1] = 0.9

    r = link(bpy.data.objects.new("Arrow", None))       # along +Z, tip at +Z
    cyl("Shaft", 0.05, 2.2, (0, 0, 0), "Wood", r, verts=6)
    cyl("Tip", 0.14, 0.35, (0, 0, 1.27), "Steel", r, verts=4, r2=0.01, smooth=False)
    for k in range(3):
        o = box(f"Fl{k}", (0.03, 0.3, 0.45), (0, 0, -0.9), "TargetRed", r); o.rotation_euler[2] = k * 2.09

    r = link(bpy.data.objects.new("Target", None))      # straw disc facing -Y, carry handle on back
    cyl("Disc", 1.3, 0.35, (0, 0, 0), "Straw", r, axis="Y", verts=28, bevel=0.06)
    cyl("Ring1", 0.95, 0.37, (0, -0.01, 0), "TargetRed", r, axis="Y", verts=28)
    cyl("Ring2", 0.65, 0.39, (0, -0.02, 0), "Straw", r, axis="Y", verts=28)
    cyl("Bull", 0.32, 0.41, (0, -0.03, 0), "TargetRed", r, axis="Y", verts=20)

    r = link(bpy.data.objects.new("TargetStand", None))
    cyl("TPost", 0.18, 4.0, (0, 0, 2.0), "Wood", r, verts=8)
    cyl("TDisc", 1.6, 0.4, (0, 0, 4.3), "Straw", r, axis="Y", verts=28, bevel=0.06)
    cyl("TRing1", 1.15, 0.42, (0, -0.01, 4.3), "TargetRed", r, axis="Y", verts=28)
    cyl("TRing2", 0.8, 0.44, (0, -0.02, 4.3), "Straw", r, axis="Y", verts=28)
    cyl("TBull", 0.4, 0.46, (0, -0.03, 4.3), "TargetRed", r, axis="Y", verts=20)

    r = link(bpy.data.objects.new("Fence", None))       # 8-long fence segment along X
    for x in (-4, 0, 4):
        box("FPost", (0.4, 0.4, 2.6), (x, 0, 1.3), "Wood", r, bevel=0.05)
    for z in (0.9, 1.9):
        box("FRail", (8.4, 0.25, 0.35), (0, 0, z), "Wood", r, bevel=0.04)

    r = link(bpy.data.objects.new("Stall", None))       # market stall facing -Y
    box("Counter", (6, 2.4, 2.4), (0, 0, 1.2), "Crate", r, bevel=0.08)
    for x in (-2.8, 2.8):
        for y in (-1.0, 1.0):
            box("SPost", (0.25, 0.25, 5.2), (x, y, 2.6), "Wood", r, bevel=0.03)
    for i in range(6):
        box(f"Aw{i}", (1.0, 3.4, 0.2), (-2.5 + i, -0.4, 5.3), "Awning" if i % 2 == 0 else "AwningW", r, bevel=0.03)
    for i in range(7):
        blob(f"Ap{i}", 0.32, (-2.2 + i * 0.7, -0.4, 2.65), "Apple", r, subd=1)

    r = link(bpy.data.objects.new("PartyTable", None))
    box("Top", (9, 3.2, 0.3), (0, 0, 2.6), "Cloth", r, bevel=0.05)
    box("Skirt", (8.9, 3.1, 2.4), (0, 0, 1.3), "Cloth", r, bevel=0.05)
    cyl("Cake", 0.9, 1.0, (0, 0, 3.25), "Cake", r, verts=24, bevel=0.1)
    cyl("Cake2", 0.6, 0.7, (0, 0, 4.1), "Cake", r, verts=24, bevel=0.08)
    for x in (-3.2, -2.2, 2.2, 3.2):
        cyl("Cup", 0.25, 0.5, (x, -0.6, 3.0), "Ribbon", r, verts=12)

    r = link(bpy.data.objects.new("Stick", None))       # gift stick with a bow, grip at origin, +Z
    cyl("StickBody", 0.1, 2.0, (0, 0, 0.7), "Wood", r, verts=6, r2=0.07, smooth=False)
    o = cyl("Twig", 0.05, 0.6, (0.18, 0, 1.3), "Wood", r, verts=5); o.rotation_euler[1] = 0.6
    for sx in (-1, 1):
        o = box(f"Loop{sx}", (0.45, 0.12, 0.28), (sx * 0.28, 0, 1.1), "Ribbon", r, bevel=0.06); o.rotation_euler[1] = sx * 0.4
    box("Knot", (0.18, 0.16, 0.2), (0, 0, 1.1), "Ribbon", r, bevel=0.04)

    r = link(bpy.data.objects.new("TownWall", None))    # 24-long wall segment, faces -Y
    box("WBody", (24, 3, 11), (0, 0, 5.5), "WallStone", r, bevel=0.15)
    for i in range(6):
        box(f"Crenel{i}", (2.4, 3.2, 1.6), (-10 + i * 4, 0, 11.8), "WallStone", r, bevel=0.1)

    r = link(bpy.data.objects.new("Gate", None))        # gate house, 18 wide opening 9x12
    for x in (-8, 8):
        box("Tower", (6, 6, 18), (x, 0, 9), "WallStone", r, bevel=0.15)
        box("TCap", (6.8, 6.8, 1.2), (x, 0, 18.6), "GolemDark", r, bevel=0.1)
    box("Lintel", (10.5, 4, 4), (0, 0, 15), "WallStone", r, bevel=0.15)
    for s in (-1, 1):  # doors swung open (inward)
        o = box(f"Door{s}", (5, 0.6, 12), (s * 4.6, -2.5, 6), "GateWood", r, bevel=0.06)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "out" / "forge_assets")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    character_adult(); K.accessories(); hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    forge_stone(); weapons(); golem(); town_props(); K.character(); K.accessories.__doc__
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB",
                              export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
