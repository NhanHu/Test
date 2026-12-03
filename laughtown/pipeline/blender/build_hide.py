"""'Hide Day' kit -> out/hide_assets.glb. Everything from the Empty Hands kit, plus:
  Counter        the monster: tall, thin, very long arms, clock-face head (rig: CRoot > CTorso > CHead / CLArm / CRArm / CLLeg / CRLeg). Faces -Y.
                 The clock dial texture + hands are added in Three.js (Dial slot = plain disc, CHandH / CHandM pivot at dial centre).
  ClockTower     stone tower, clock faces on 4 sides (ClockDial slot), arched door at the front (-Y), pointed roof
  Shop           flat-roof two-storey shop with parapet (Zara can stand on the roof at z=9.2), awning, windows, door
  CardBox        big cardboard box with open flaps (Bo hides inside)
  TrashCan, Bed, Desk, DeskLamp, Flashlight, Phone (screen slot PhoneScreen), Chair
"""
import math
import random
import sys
from pathlib import Path

import bpy
import bmesh  # noqa: F401

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_forge as F  # noqa: E402

K.PALETTE.update({
    "CounterBody": "#2B2533", "CounterDark": "#1A1620", "Dial": "#F3EEDC", "Brass": "#B08A3E", "EyeRed": "#FF3B3B",
    "Stone2": "#B7AE9C", "StoneDark": "#8F8676", "RoofSlate": "#4A5160", "ClockDial": "#F3EEDC",
    "ShopWall": "#E9C9A0", "ShopTrim": "#FFFFFF", "Cardboard": "#C49A62", "CardboardDark": "#A87F4A", "Tape": "#D9C8A0",
    "CanMetal": "#7D8590", "Sheet": "#7FA7D9", "Pillow": "#FFFFFF", "Desk": "#9C6B3F", "LampShade": "#FFE7A8",
    "PhoneBody": "#202228", "PhoneScreen": "#000000", "FlashBody": "#E5533D", "FlashLens": "#FFF6D0",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def counter():
    rng = random.Random(3)
    root = link(bpy.data.objects.new("CounterMonster", None))
    torso = box("CTorso", (5.0, 2.6, 8.5), (0, 0, 14.6), "CounterBody", root, (0, 0, 10.2), 0.4)
    box("CRibs", (3.4, 0.3, 4.6), (0, -1.35, 15.4), "CounterDark", torso, bevel=0.15)
    head = link(bpy.data.objects.new("CHead", None), torso, pivot=(0, 0, 18.8))
    cyl("CNeck", 0.7, 1.6, (0, 0, 19.4), "CounterDark", head, verts=10)
    cyl("CRim", 4.3, 1.2, (0, 0.2, 24.2), "Brass", head, axis="Y", verts=40, bevel=0.15)
    cyl("CDial", 3.9, 1.25, (0, 0.15, 24.2), "Dial", head, axis="Y", verts=40)
    cyl("CBack", 4.0, 0.6, (0, 0.95, 24.2), "CounterDark", head, axis="Y", verts=40)
    for side, lab in ((1, "L"), (-1, "R")):
        arm = box(f"C{lab}Arm", (1.3, 1.3, 7.2), (side * 3.4, 0, 14.6), "CounterBody", torso, (side * 3.4, 0, 18.2), 0.3)
        fore = box(f"C{lab}Fore", (1.15, 1.15, 7.6), (side * 3.4, 0, 7.2), "CounterBody", arm, (side * 3.4, 0, 11.0), 0.3)
        box(f"C{lab}Hand", (1.5, 1.1, 1.2), (side * 3.4, 0, 2.9), "CounterDark", fore, bevel=0.2)
        for k, dx in enumerate((-0.45, 0.0, 0.45)):  # long fingers
            box(f"C{lab}Fing{k}", (0.28, 0.28, 2.2), (side * 3.4 + dx, -0.15, 1.3), "CounterDark", fore, bevel=0.08)
        leg = box(f"C{lab}Leg", (1.6, 1.6, 9.6), (side * 1.4, 0, 5.4), "CounterBody", torso, (side * 1.4, 0, 10.2), 0.3)
        box(f"C{lab}Foot", (1.9, 2.8, 0.8), (side * 1.4, -0.5, 0.4), "CounterDark", leg, bevel=0.2)
    return root


def clock_tower():
    r = link(bpy.data.objects.new("ClockTower", None))
    box("TBase", (11, 11, 3), (0, 0, 1.5), "StoneDark", r, bevel=0.2)
    box("TShaft", (9, 9, 26), (0, 0, 16), "Stone2", r, bevel=0.15)
    for z in (8, 15, 22):
        box(f"TBand{z}", (9.6, 9.6, 0.6), (0, 0, z), "StoneDark", r, bevel=0.1)
    box("THead", (11, 11, 9), (0, 0, 33.5), "Stone2", r, bevel=0.2)
    box("TCornice", (12, 12, 1.0), (0, 0, 38.5), "StoneDark", r, bevel=0.15)
    o = cyl("TRoof", 8.6, 10, (0, 0, 44), "RoofSlate", r, verts=4, r2=0.2, smooth=False); o.rotation_euler[2] = math.pi / 4
    cyl("TSpire", 0.25, 3, (0, 0, 50.5), "Brass", r, verts=6)
    for ang in range(4):  # clock faces on 4 sides (rings); dial planes added in Three.js
        a = ang * math.pi / 2; dx, dy = math.sin(a), -math.cos(a)
        o = cyl(f"TRing{ang}", 4.2, 0.6, (dx * 5.5, dy * 5.5, 33.5), "Brass", r, axis="Y", verts=40); o.rotation_euler[2] = a
    # front door (dark arch) at -Y
    box("TDoorFrame", (5.6, 0.6, 9.2), (0, -4.55, 7.6), "StoneDark", r, bevel=0.1)
    box("TDoor", (4.4, 0.5, 8.0), (0, -4.75, 7.0), "CounterDark", r, bevel=0.05)
    cyl("TDoorArch", 2.2, 0.5, (0, -4.75, 11.0), "CounterDark", r, axis="Y", verts=24)
    for k in range(3):  # steps
        box(f"TStep{k}", (8 - k, 2.2 - k * 0.5, 0.5), (0, -6.4 + k * 0.4, 0.25 + k * 0.5), "StoneDark", r, bevel=0.05)


def shop():
    r = link(bpy.data.objects.new("Shop", None))
    box("SBody", (14, 10, 9), (0, 0, 4.5), "ShopWall", r, bevel=0.1)
    box("SRoofSlab", (14.4, 10.4, 0.4), (0, 0, 9.0), "StoneDark", r, bevel=0.05)
    for sx in (-1, 1):
        box(f"SParaX{sx}", (0.5, 10.4, 1.0), (sx * 7.0, 0, 9.7), "ShopTrim", r, bevel=0.05)
    for sy in (-1, 1):
        box(f"SParaY{sy}", (14.4, 0.5, 1.0), (0, sy * 5.0, 9.7), "ShopTrim", r, bevel=0.05)
    box("SDoor", (2.6, 0.3, 4.4), (-3.5, -5.05, 2.2), "Door", r, bevel=0.05)
    box("SShopWin", (6.0, 0.3, 3.4), (2.6, -5.05, 2.6), "Window", r, bevel=0.05)
    box("SShopWinFrame", (6.4, 0.25, 3.8), (2.6, -5.0, 2.6), "ShopTrim", r, bevel=0.05)
    for x in (-4, 0, 4):
        box(f"SUpWin{x}", (2.4, 0.3, 2.2), (x, -5.05, 6.6), "Window", r, bevel=0.05)
        box(f"SUpWinF{x}", (2.8, 0.25, 2.6), (x, -5.0, 6.6), "ShopTrim", r, bevel=0.05)
    for i in range(7):
        o = box(f"SAwn{i}", (2.0, 2.2, 0.15), (-6 + i * 2, -6.0, 4.8), "Awning" if i % 2 == 0 else "AwningW", r)
        o.rotation_euler[0] = -0.3
    # ladder on the side wall (how Zara got up)
    for k in range(9):
        box(f"SLad{k}", (0.12, 1.4, 0.12), (7.15, 2.0, 0.6 + k * 1.05), "Metal", r)
    for dy in (1.35, 2.65):
        box(f"SLadR{dy}", (0.12, 0.12, 9.6), (7.15, dy, 4.8), "Metal", r)


def props():
    r = link(bpy.data.objects.new("CardBox", None))   # 3.2 x 3.0 x 3.6, open top with flaps; origin at floor centre
    box("CBBody", (3.2, 3.0, 3.6), (0, 0, 1.8), "Cardboard", r, bevel=0.04)
    box("CBTape", (3.25, 0.35, 0.05), (0, 0, 3.61), "Tape", r)
    for sx in (-1, 1):
        o = box(f"CBFlapX{sx}", (1.4, 2.9, 0.06), (sx * 2.15, 0, 3.75), "CardboardDark", r); o.rotation_euler[1] = sx * 0.5
    for i in range(3):
        box(f"CBLine{i}", (3.21, 0.02, 0.05), (0, -1.51, 1.0 + i * 0.9), "CardboardDark", r)

    r = link(bpy.data.objects.new("TrashCan", None))
    cyl("TCBody", 1.1, 2.8, (0, 0, 1.4), "CanMetal", r, verts=20, bevel=0.05)
    cyl("TCLid", 1.2, 0.25, (0, 0, 2.9), "CanMetal", r, verts=20, bevel=0.05)
    box("TCHandle", (0.8, 0.15, 0.25), (0, 0, 3.15), "Metal", r)

    r = link(bpy.data.objects.new("Bed", None))
    box("BFrame", (5, 8, 1.4), (0, 0, 0.7), "Desk", r, bevel=0.08)
    box("BMat", (4.8, 7.8, 0.8), (0, 0, 1.8), "Pillow", r, bevel=0.2)
    box("BSheet", (4.9, 5.4, 0.9), (0, 1.1, 1.9), "Sheet", r, bevel=0.2)
    box("BPillow", (3.4, 1.6, 0.7), (0, -2.9, 2.5), "Pillow", r, bevel=0.3)
    box("BHead", (5, 0.5, 3.6), (0, -4.1, 1.8), "Desk", r, bevel=0.08)

    r = link(bpy.data.objects.new("Desk", None))
    box("DTop", (6, 3, 0.3), (0, 0, 3.0), "Desk", r, bevel=0.05)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"DLeg{sx}{sy}", (0.3, 0.3, 2.9), (sx * 2.7, sy * 1.2, 1.45), "Desk", r)
    r = link(bpy.data.objects.new("DeskLamp", None))
    cyl("DLBase", 0.45, 0.15, (0, 0, 0.08), "Metal", r, verts=16)
    cyl("DLPole", 0.07, 1.4, (0, 0, 0.8), "Metal", r, verts=8)
    cyl("DLShade", 0.55, 0.6, (0, 0, 1.6), "LampShade", r, verts=16, r2=0.3)
    r = link(bpy.data.objects.new("Chair", None))
    box("ChSeat", (2.2, 2.2, 0.3), (0, 0, 2.0), "Desk", r, bevel=0.05)
    box("ChBack", (2.2, 0.3, 2.2), (0, 1.0, 3.1), "Desk", r, bevel=0.05)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"ChLeg{sx}{sy}", (0.25, 0.25, 2.0), (sx * 0.9, sy * 0.9, 1.0), "Desk", r)

    r = link(bpy.data.objects.new("Flashlight", None))   # grip at origin, beam along +Z
    cyl("FLBody", 0.2, 1.3, (0, 0, 0.3), "FlashBody", r, verts=12)
    cyl("FLHead", 0.32, 0.45, (0, 0, 1.15), "FlashBody", r, verts=12, r2=0.24)
    cyl("FLLens", 0.27, 0.05, (0, 0, 1.39), "FlashLens", r, verts=12)
    r = link(bpy.data.objects.new("Phone", None))         # grip at origin, screen faces -Y
    box("PHBody", (0.9, 0.12, 1.8), (0, 0, 0.6), "PhoneBody", r, bevel=0.05)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "out" / "hide_assets")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    F.character_adult(); K.accessories(); F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    F.weapons(); F.town_props()
    counter(); clock_tower(); shop(); props()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
