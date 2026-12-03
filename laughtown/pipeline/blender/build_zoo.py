"""'Follower Zoo' kit -> out/zoo_assets.glb. The Wish kit plus:
  Bunny, Penguin, Panda, Fox, Turtle, Elephant   blocky creatures, front -Y (+Z in three.js), feet at origin
  GoldDragon   legendary dragon; wings are children DragonWingL / DragonWingR with pivots at the shoulders
  Habitat      10x10 fenced pen with grass, a rock and a sign post (board front -Y; name drawn in three.js)
  Aquarium     glass tank building with water and fish
  Dino         blocky T-rex
  MysteryCage  big black barred cage with a gold padlock
  ZooGate      entrance arch (banner drawn in three.js)
  SkyIsland    floating rock island with grass and a little temple
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_power as Pw  # noqa: E402
import build_wish as Wh  # noqa: E402

K.PALETTE.update({
    "Fur": "#F4F1EA", "FurPink": "#F7B6C8", "Eye": "#15151A", "PengBlack": "#24262E", "PengWhite": "#F6F6F2", "Beak": "#F29A2E",
    "Panda": "#F7F7F2", "PandaBlack": "#1E1F24", "FoxOrange": "#E8742A", "FoxWhite": "#FBF3E6", "ShellGreen": "#4E9A4A", "ShellDark": "#2F6B33",
    "TurtleSkin": "#9BC46A", "EleGrey": "#9AA3AE", "EleDark": "#6F7782", "Tusk": "#F4EBD8",
    "DragonGold": "#F5C431", "DragonDeep": "#D9961C", "DragonWing": "#FFD86B", "Horn": "#FFF1C4",
    "Fence": "#A0703F", "FenceDark": "#7A5230", "Grass2": "#6CC24A", "Rock": "#8C8C94", "Board": "#F4E6C4",
    "AqGlass": "#9FE3FF", "AqWater": "#2F8FD8", "AqFrame": "#E8EEF4", "FishA": "#FF8C42", "FishB": "#F2C230", "FishC": "#E05AA0",
    "DinoGreen": "#5FAE4E", "DinoBelly": "#C9E39A", "Tooth": "#FFFFFF",
    "CageBlack": "#1A1A22", "CageBar": "#2C2C36",
    "GateStone": "#E9DCC2", "GateRed": "#C8402E", "GateGreen": "#3E8E4E",
    "IslandRock": "#8A6E58", "IslandDark": "#6A5242", "Marble": "#F2EEE6",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def eyes(r, x, y, z, s=0.32, gap=0.5):
    for sx in (-1, 1):
        box("Eye", (s, 0.1, s * 1.25), (x + sx * gap, y, z), "Eye", r)
        box("EyeHi", (s * 0.35, 0.12, s * 0.35), (x + sx * gap + 0.07, y - 0.02, z + 0.1), "PengWhite", r)


def legs(r, mat, xs=(-0.6, 0.6), ys=(-0.4, 0.4), h=0.8, w=0.6):
    for x in xs:
        for y in ys:
            box("Leg", (w, w, h), (x, y, h / 2), mat, r, bevel=0.06)


def bunny():
    r = link(bpy.data.objects.new("Bunny", None))
    box("Body", (1.8, 1.6, 1.6), (0, 0, 1.1), "Fur", r, bevel=0.25)
    box("Head", (1.5, 1.3, 1.3), (0, -0.5, 2.4), "Fur", r, bevel=0.25)
    for sx in (-1, 1):
        box("Ear", (0.38, 0.25, 1.5), (sx * 0.38, -0.35, 3.6), "Fur", r, bevel=0.1)
        box("EarIn", (0.2, 0.05, 1.1), (sx * 0.38, -0.49, 3.55), "FurPink", r)
    eyes(r, 0, -1.16, 2.55, 0.26, 0.38)
    box("Nose", (0.22, 0.1, 0.16), (0, -1.17, 2.25), "FurPink", r)
    blob("Tail", 0.4, (0, 0.85, 1.2), "Fur", r)
    for x in (-0.55, 0.55):
        box("Foot", (0.5, 0.9, 0.35), (x, -0.4, 0.18), "Fur", r, bevel=0.08)


def penguin():
    r = link(bpy.data.objects.new("Penguin", None))
    box("Body", (1.8, 1.5, 2.6), (0, 0, 1.5), "PengBlack", r, bevel=0.3)
    box("Belly", (1.3, 0.2, 2.0), (0, -0.7, 1.35), "PengWhite", r, bevel=0.15)
    box("Head", (1.5, 1.3, 1.2), (0, -0.05, 3.3), "PengBlack", r, bevel=0.3)
    box("Face", (1.1, 0.15, 0.8), (0, -0.68, 3.25), "PengWhite", r, bevel=0.1)
    eyes(r, 0, -0.78, 3.38, 0.22, 0.28)
    box("Beak", (0.4, 0.5, 0.25), (0, -0.95, 3.05), "Beak", r, bevel=0.05)
    for sx in (-1, 1):
        box("Flipper", (0.25, 0.8, 1.6), (sx * 1.0, 0, 1.7), "PengBlack", r, bevel=0.08)
        box("Foot", (0.55, 0.8, 0.22), (sx * 0.45, -0.45, 0.11), "Beak", r, bevel=0.05)


def panda():
    r = link(bpy.data.objects.new("Panda", None))
    legs(r, "PandaBlack", h=0.9, w=0.75)
    box("Body", (2.4, 2.8, 1.9), (0, 0.2, 1.8), "Panda", r, bevel=0.3)
    box("Band", (2.45, 0.9, 1.95), (0, -0.8, 1.8), "PandaBlack", r, bevel=0.3)
    box("Head", (1.9, 1.6, 1.6), (0, -1.6, 2.9), "Panda", r, bevel=0.3)
    for sx in (-1, 1):
        blob("Ear", 0.38, (sx * 0.8, -1.5, 3.8), "PandaBlack", r)
        box("Patch", (0.55, 0.1, 0.65), (sx * 0.42, -2.42, 3.0), "PandaBlack", r, bevel=0.08)
        box("Eye", (0.18, 0.1, 0.22), (sx * 0.42, -2.47, 3.05), "PengWhite", r)
    box("Nose", (0.35, 0.1, 0.22), (0, -2.43, 2.55), "PandaBlack", r)


def fox():
    r = link(bpy.data.objects.new("Fox", None))
    legs(r, "PengBlack", h=0.8, w=0.45)
    box("Body", (1.5, 2.6, 1.3), (0, 0.2, 1.4), "FoxOrange", r, bevel=0.2)
    box("Chest", (1.0, 0.3, 0.9), (0, -1.1, 1.3), "FoxWhite", r, bevel=0.1)
    box("Head", (1.5, 1.3, 1.3), (0, -1.3, 2.4), "FoxOrange", r, bevel=0.2)
    box("Snout", (0.7, 0.8, 0.5), (0, -2.1, 2.15), "FoxWhite", r, bevel=0.1)
    box("Nose", (0.22, 0.1, 0.18), (0, -2.52, 2.3), "Eye", r)
    for sx in (-1, 1):
        cyl("Ear", 0.38, 0.9, (sx * 0.45, -1.2, 3.35), "FoxOrange", r, verts=4, r2=0.02, smooth=False)
    eyes(r, 0, -1.97, 2.6, 0.2, 0.35)
    box("Tail", (0.8, 1.8, 0.8), (0, 1.9, 1.9), "FoxOrange", r, bevel=0.25)
    box("TailTip", (0.82, 0.6, 0.82), (0, 2.7, 2.05), "FoxWhite", r, bevel=0.2)


def turtle():
    r = link(bpy.data.objects.new("Turtle", None))
    legs(r, "TurtleSkin", xs=(-0.9, 0.9), ys=(-0.8, 0.8), h=0.6, w=0.55)
    blob("Shell", 1.6, (0, 0.1, 1.0), "ShellGreen", r, scale=(1, 1.15, 0.6), subd=2)
    for i, (x, y) in enumerate([(0, 0.1), (-0.7, -0.5), (0.7, -0.5), (-0.7, 0.7), (0.7, 0.7)]):
        box("Plate", (0.55, 0.55, 0.12), (x, y, 1.9 - 0.25 * abs(x) - 0.1 * abs(y)), "ShellDark", r, bevel=0.05)
    box("Head", (0.9, 1.0, 0.85), (0, -1.9, 1.0), "TurtleSkin", r, bevel=0.2)
    eyes(r, 0, -2.42, 1.15, 0.18, 0.25)


def elephant():
    r = link(bpy.data.objects.new("Elephant", None))
    legs(r, "EleGrey", xs=(-0.9, 0.9), ys=(-0.9, 1.0), h=1.6, w=0.9)
    box("Body", (2.8, 3.6, 2.6), (0, 0.1, 2.9), "EleGrey", r, bevel=0.4)
    box("Head", (2.2, 1.8, 2.0), (0, -2.1, 3.6), "EleGrey", r, bevel=0.35)
    for sx in (-1, 1):
        box("Ear", (0.25, 1.8, 2.0), (sx * 1.45, -1.7, 3.7), "EleDark", r, bevel=0.15, rot_z=sx * 0.5)
        box("Tusk", (0.22, 0.8, 0.22), (sx * 0.55, -3.1, 2.75), "Tusk", r, bevel=0.06)
    box("Trunk1", (0.6, 0.6, 1.2), (0, -3.1, 3.0), "EleGrey", r, bevel=0.12)
    box("Trunk2", (0.5, 0.5, 1.0), (0, -3.25, 2.1), "EleGrey", r, bevel=0.1)
    eyes(r, 0, -3.02, 4.0, 0.22, 0.6)


def gold_dragon():
    r = link(bpy.data.objects.new("GoldDragon", None))
    for x in (-1.3, 1.3):
        for y in (-1.6, 1.8):
            box("Leg", (1.0, 1.1, 2.2), (x, y, 1.1), "DragonDeep", r, bevel=0.15)
            box("Claw", (1.2, 1.4, 0.4), (x, y - 0.25, 0.2), "Horn", r, bevel=0.08)
    box("Body", (3.2, 5.0, 2.8), (0, 0, 3.3), "DragonGold", r, bevel=0.45)
    box("Belly", (2.2, 3.6, 0.4), (0, -0.3, 1.95), "Horn", r, bevel=0.12)
    box("Neck1", (1.6, 1.6, 2.2), (0, -2.6, 4.9), "DragonGold", r, bevel=0.3)
    box("Neck2", (1.4, 1.4, 1.8), (0, -3.2, 6.4), "DragonGold", r, bevel=0.3)
    box("Head", (2.2, 2.6, 1.8), (0, -4.0, 7.6), "DragonGold", r, bevel=0.35)
    box("Snout", (1.6, 1.6, 1.1), (0, -5.5, 7.3), "DragonGold", r, bevel=0.25)
    for sx in (-1, 1):
        box("Nostril", (0.25, 0.1, 0.2), (sx * 0.4, -6.32, 7.5), "DragonDeep", r)
        cyl("Horn", 0.3, 1.6, (sx * 0.65, -3.4, 8.9), "Horn", r, verts=6, r2=0.04, smooth=False)
        box("Brow", (0.8, 0.4, 0.3), (sx * 0.62, -5.0, 8.35), "DragonDeep", r, bevel=0.06)
    eyes(r, 0, -5.32, 8.0, 0.42, 0.62)
    for i in range(5):
        box("Spike", (0.5, 0.6, 0.8), (0, -1.6 + i * 1.0, 4.9 - abs(i - 1) * 0.08), "DragonDeep", r, bevel=0.08)
    for i in range(5):
        s = 1.4 - i * 0.22
        box("Tail", (s, 1.6, s), (0, 2.9 + i * 1.45, 3.0 - i * 0.35 + (0.4 if i > 2 else 0)), "DragonGold", r, bevel=0.15)
    cyl("TailTip", 0.7, 1.4, (0, 10.4, 2.8), "DragonDeep", r, verts=4, axis="Y", r2=0.02, smooth=False)
    for nm, sx in (("DragonWingL", 1), ("DragonWingR", -1)):
        w = link(bpy.data.objects.new(nm, None), r, (sx * 1.5, -0.6, 4.4))
        box(nm + "Bone", (5.2, 0.4, 0.4), (sx * 4.1, -0.6, 5.2), "DragonDeep", w, bevel=0.08)
        box(nm + "Mem", (5.0, 2.8, 0.15), (sx * 4.0, 0.9, 4.9), "DragonWing", w, bevel=0.04)
        box(nm + "Mem2", (3.2, 1.6, 0.14), (sx * 3.2, 2.6, 4.75), "DragonWing", w, bevel=0.04)


def habitat():
    r = link(bpy.data.objects.new("Habitat", None))
    box("Grass", (10, 10, 0.3), (0, 0, 0.15), "Grass2", r, bevel=0.08)
    for i in range(6):
        t = -5 + i * 2
        for (x, y) in ((t, -5), (t, 5), (-5, t), (5, t)):
            if abs(x) < 1.2 and y == -5:
                continue
            box("Post", (0.35, 0.35, 1.6), (x, y, 0.95), "FenceDark", r, bevel=0.04)
    for (cx, cy, sx, sy) in ((-3.0, -5, 3.9, 0.22), (3.0, -5, 3.9, 0.22), (0, 5, 10, 0.22), (-5, 0, 0.22, 10), (5, 0, 0.22, 10)):
        for z in (0.8, 1.4):
            box("Rail", (sx, sy, 0.2), (cx, cy, z), "Fence", r, bevel=0.03)
    blob("Rock", 0.9, (3.0, 2.8, 0.6), "Rock", r, scale=(1.3, 1, 0.7))
    box("SignPost", (0.3, 0.3, 3.4), (-1.6, -5.6, 1.7), "FenceDark", r, bevel=0.04)
    box("SignPost2", (0.3, 0.3, 3.4), (1.6, -5.6, 1.7), "FenceDark", r, bevel=0.04)
    box("SignBoard", (4.2, 0.25, 1.4), (0, -5.6, 3.0), "Board", r, bevel=0.06)


def aquarium():
    r = link(bpy.data.objects.new("Aquarium", None))
    box("Base", (22, 14, 1.2), (0, 0, 0.6), "AqFrame", r, bevel=0.2)
    box("Water", (20, 12, 9.0), (0, 0, 5.7), "AqWater", r, bevel=0.3)
    for (x, y) in ((-10.2, -6.2), (10.2, -6.2), (-10.2, 6.2), (10.2, 6.2)):
        box("Pillar", (0.8, 0.8, 10.4), (x, y, 5.6), "AqFrame", r, bevel=0.1)
    box("Roof", (23, 15, 0.9), (0, 0, 10.8), "AqFrame", r, bevel=0.2)
    blob("Dome", 5.0, (0, 0, 11.2), "AqGlass", r, scale=(1.3, 1, 0.6), subd=2)
    for i in range(14):
        x = -8 + (i * 37 % 160) / 10
        z = 2.5 + (i * 23 % 60) / 10
        m = ("FishA", "FishB", "FishC")[i % 3]
        f = box("Fish", (1.0, 0.25, 0.6), (x, -6.05, z), m, r, bevel=0.08)
        box("FishTail", (0.4, 0.25, 0.5), (x + 0.65, -6.05, z), m, r)
    for i in range(5):
        cyl("Weed", 0.25, 3 + i % 3, (-8 + i * 4, -6.05, 2.7), "GateGreen", r, verts=6)
    box("Sign", (8, 0.3, 1.6), (0, -7.2, 12.4), "AqWater", r, bevel=0.1)


def dino():
    r = link(bpy.data.objects.new("Dino", None))
    for sx in (-1, 1):
        box("Thigh", (1.6, 2.2, 3.2), (sx * 1.3, 0.6, 3.2), "DinoGreen", r, bevel=0.3)
        box("Shin", (1.1, 1.2, 2.6), (sx * 1.3, 1.0, 1.3), "DinoGreen", r, bevel=0.2)
        box("Foot", (1.4, 2.2, 0.6), (sx * 1.3, 0.2, 0.3), "DinoGreen", r, bevel=0.15)
        box("Arm", (0.5, 1.2, 0.5), (sx * 1.2, -2.4, 6.2), "DinoGreen", r, bevel=0.1)
    box("Body", (3.6, 5.0, 3.6), (0, -0.4, 6.0), "DinoGreen", r, bevel=0.5)
    box("Belly", (2.4, 3.0, 0.4), (0, -1.6, 4.3), "DinoBelly", r, bevel=0.1)
    box("Neck", (2.4, 2.0, 2.6), (0, -2.4, 8.2), "DinoGreen", r, bevel=0.4)
    box("Head", (3.0, 4.2, 2.4), (0, -3.6, 10.0), "DinoGreen", r, bevel=0.4)
    box("Jaw", (2.6, 3.6, 0.8), (0, -4.0, 8.6), "DinoGreen", r, bevel=0.2)
    for i in range(5):
        box("Tooth", (0.25, 0.25, 0.45), (-1.0 + i * 0.5, -5.7, 9.0), "Tooth", r)
    eyes(r, 0, -5.72, 10.6, 0.36, 0.9)
    for i in range(5):
        s = 2.6 - i * 0.45
        box("Tail", (s, 2.0, s), (0, 2.6 + i * 1.8, 5.8 - i * 0.7), "DinoGreen", r, bevel=0.25)
    for i in range(6):
        box("Plate", (0.4, 0.9, 0.9), (0, -1.8 + i * 1.3, 8.0 - max(0, i - 2) * 0.6), "DinoBelly", r, bevel=0.08)


def mystery_cage():
    r = link(bpy.data.objects.new("MysteryCage", None))
    cyl("Base", 7.0, 1.2, (0, 0, 0.6), "CageBlack", r, verts=24, bevel=0.15)
    cyl("Top", 7.0, 0.9, (0, 0, 13.0), "CageBlack", r, verts=24, bevel=0.15)
    blob("Dome", 6.8, (0, 0, 13.3), "CageBlack", r, scale=(1, 1, 0.45), subd=2)
    for i in range(28):
        a = i / 28 * math.tau
        cyl("Bar", 0.2, 12.0, (math.cos(a) * 6.6, math.sin(a) * 6.6, 6.9), "CageBar", r, verts=6)
    for z in (4.5, 8.8):
        cyl("Ring", 6.75, 0.35, (0, 0, z), "CageBar", r, verts=28)
    box("Lock", (2.0, 0.8, 2.2), (0, -7.0, 6.0), "Gold", r, bevel=0.15)
    cyl("Shackle", 0.7, 0.3, (0, -7.0, 7.5), "Gold", r, axis="Y", verts=14)


def zoo_gate():
    r = link(bpy.data.objects.new("ZooGate", None))
    for sx in (-1, 1):
        box("Pillar", (2.4, 2.4, 11.0), (sx * 8.0, 0, 5.5), "GateStone", r, bevel=0.2)
        box("Cap", (3.0, 3.0, 0.8), (sx * 8.0, 0, 11.4), "GateRed", r, bevel=0.15)
        blob("Ball", 0.9, (sx * 8.0, 0, 12.5), "Gold", r)
    box("Beam", (19.0, 2.0, 2.6), (0, 0, 12.0), "GateGreen", r, bevel=0.25)
    box("Banner", (14.0, 0.3, 2.2), (0, -1.1, 12.0), "Board", r, bevel=0.08)
    for i, x in enumerate((-4.5, 0, 4.5)):
        cyl("Flag", 0.12, 3.0, (x, 0, 14.6), "Metal", r, verts=6)
        box("FlagCloth", (1.6, 0.1, 1.0), (x + 0.85, 0, 15.6), ("GateRed", "Gold", "GateRed")[i], r)


def sky_island():
    r = link(bpy.data.objects.new("SkyIsland", None))
    cyl("Rock", 11.0, 9.0, (0, 0, -4.5), "IslandRock", r, verts=10, r2=2.0, smooth=False)
    cyl("Rock2", 6.0, 5.0, (3.0, 2.0, -9.5), "IslandDark", r, verts=8, r2=0.5, smooth=False)
    cyl("Grass", 11.2, 1.0, (0, 0, 0.3), "Grass2", r, verts=10, smooth=False)
    box("Plinth", (8.0, 8.0, 0.8), (0, 1.5, 1.2), "Marble", r, bevel=0.1)
    for (x, y) in ((-3.3, -1.8), (3.3, -1.8), (-3.3, 4.8), (3.3, 4.8)):
        cyl("Col", 0.5, 6.0, (x, y, 4.6), "Marble", r, verts=12)
    box("Roof", (8.6, 8.6, 0.8), (0, 1.5, 8.0), "Gold", r, bevel=0.15)
    blob("Tree", 1.8, (-7.0, -3.0, 2.6), "Leaves", r)
    blob("Tree2", 1.4, (7.2, 4.0, 2.2), "Leaves", r)


def main():
    out = Path(__file__).resolve().parent.parent / "out" / "zoo_assets"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    K.character(); Pw.F.character_adult(); K.accessories(); Pw.F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    K.car(); K.city_hall(); K.fountain()
    Pw.Hd.shop(); Pw.Hd.props()
    Pw.Wd.stage(); Pw.Wd.podium(); Pw.Wd.living(); Pw.Wd.small_props()
    Pw.Dk.airplane(); Pw.Dk.small()
    Pw.truck(); Pw.scroll()
    Wh.wish_machine(); Wh.coin(); Wh.ice_cream(); Wh.door_slab()
    bunny(); penguin(); panda(); fox(); turtle(); elephant(); gold_dragon()
    habitat(); aquarium(); dino(); mystery_cage(); zoo_gate(); sky_island()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
