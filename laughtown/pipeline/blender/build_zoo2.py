"""Zoo Update kit -> out/zoo2_assets.glb. The Zoo kit plus the creatures followers asked for:
  EgyptCat   slim tan cat with a gold collar and ear cuffs
  Frenchie   French bulldog (batwing ears) - gilded in three.js
  Dog        friendly brown dog with floppy ears
  Kitsune    white fox with nine flame-tipped tails
  Bear       brown bear
  Yutyrannus feathered T-rex with a crest
All front -Y (+Z in three.js), feet at origin.
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_zoo as Z  # noqa: E402

K.PALETTE.update({
    "CatTan": "#D9B47A", "CatDark": "#B8915A", "Collar": "#2F6FE0", "Bulldog": "#C9A27A", "BullDark": "#8A6A4A",
    "DogBrown": "#A0703F", "DogLight": "#E8D2B0", "DogEar": "#6A4422", "Tongue": "#E0607A",
    "KitWhite": "#FAF6F0", "Flame": "#FF7A3A", "FlameTip": "#FFD24A", "KitRed": "#D8344A",
    "BearBrown": "#7A5232", "BearLight": "#C9A27A", "YutGreen": "#4F8A6A", "Feather": "#D8C27A", "FeatherRed": "#C8503A",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link
eyes, legs = Z.eyes, Z.legs


def egypt_cat():
    r = link(bpy.data.objects.new("EgyptCat", None))
    legs(r, "CatTan", xs=(-0.45, 0.45), ys=(-0.6, 0.7), h=1.2, w=0.4)
    box("Body", (1.3, 2.6, 1.1), (0, 0.1, 1.7), "CatTan", r, bevel=0.2)
    box("Neck", (0.8, 0.8, 1.0), (0, -1.1, 2.5), "CatTan", r, bevel=0.15)
    box("Collar", (0.95, 0.95, 0.25), (0, -1.1, 2.4), "Gold", r, bevel=0.06)
    box("Gem", (0.25, 0.1, 0.25), (0, -1.6, 2.3), "Collar", r)
    box("Head", (1.2, 1.1, 1.0), (0, -1.5, 3.2), "CatTan", r, bevel=0.2)
    for sx in (-1, 1):
        cyl("Ear", 0.32, 1.1, (sx * 0.38, -1.4, 4.1), "CatTan", r, verts=4, r2=0.02, smooth=False)
        box("Cuff", (0.3, 0.12, 0.25), (sx * 0.4, -1.55, 3.85), "Gold", r)
    eyes(r, 0, -2.07, 3.3, 0.2, 0.3)
    box("Nose", (0.16, 0.08, 0.12), (0, -2.08, 3.05), "FurPink", r)
    for i in range(4):
        box("Tail", (0.25, 0.25, 0.7), (0, 1.4 + i * 0.15, 1.8 + i * 0.6), "CatDark", r, bevel=0.05)


def frenchie():
    r = link(bpy.data.objects.new("Frenchie", None))
    legs(r, "Bulldog", xs=(-0.55, 0.55), ys=(-0.6, 0.6), h=0.7, w=0.5)
    box("Body", (1.6, 2.2, 1.2), (0, 0.1, 1.2), "Bulldog", r, bevel=0.25)
    box("Head", (1.6, 1.3, 1.3), (0, -1.3, 1.9), "Bulldog", r, bevel=0.3)
    box("Muzzle", (0.9, 0.4, 0.55), (0, -2.0, 1.6), "BullDark", r, bevel=0.12)
    for sx in (-1, 1):
        box("Ear", (0.55, 0.2, 0.75), (sx * 0.55, -1.1, 2.85), "Bulldog", r, bevel=0.1, rot_z=sx * 0.2)
    eyes(r, 0, -1.97, 2.1, 0.22, 0.42)
    box("Nose", (0.3, 0.1, 0.18), (0, -2.22, 1.78), "Eye", r)


def dog():
    r = link(bpy.data.objects.new("Dog", None))
    legs(r, "DogBrown", xs=(-0.5, 0.5), ys=(-0.7, 0.8), h=1.0, w=0.45)
    box("Body", (1.4, 2.6, 1.2), (0, 0.1, 1.6), "DogBrown", r, bevel=0.22)
    box("Chest", (1.0, 0.3, 0.9), (0, -1.15, 1.6), "DogLight", r, bevel=0.1)
    box("Head", (1.3, 1.3, 1.2), (0, -1.4, 2.6), "DogBrown", r, bevel=0.25)
    box("Snout", (0.75, 0.8, 0.55), (0, -2.2, 2.35), "DogLight", r, bevel=0.12)
    box("Nose", (0.3, 0.1, 0.22), (0, -2.62, 2.55), "Eye", r)
    box("Tongue", (0.3, 0.2, 0.35), (0, -2.45, 2.0), "Tongue", r, bevel=0.06)
    for sx in (-1, 1):
        box("Ear", (0.3, 0.6, 1.0), (sx * 0.72, -1.3, 2.5), "DogEar", r, bevel=0.1)
    eyes(r, 0, -2.07, 2.85, 0.2, 0.32)
    box("Tail", (0.25, 1.1, 0.25), (0, 1.8, 2.3), "DogBrown", r, bevel=0.06)


def kitsune():
    r = link(bpy.data.objects.new("Kitsune", None))
    legs(r, "KitWhite", h=0.9, w=0.45)
    box("Body", (1.5, 2.6, 1.3), (0, 0.2, 1.5), "KitWhite", r, bevel=0.2)
    box("Head", (1.5, 1.3, 1.3), (0, -1.3, 2.5), "KitWhite", r, bevel=0.2)
    box("Snout", (0.7, 0.8, 0.5), (0, -2.1, 2.25), "KitWhite", r, bevel=0.1)
    box("Nose", (0.22, 0.1, 0.18), (0, -2.52, 2.4), "Eye", r)
    box("Mark", (0.15, 0.06, 0.5), (0, -1.96, 2.95), "KitRed", r)
    for sx in (-1, 1):
        cyl("Ear", 0.38, 0.9, (sx * 0.45, -1.2, 3.45), "KitWhite", r, verts=4, r2=0.02, smooth=False)
        cyl("EarTip", 0.2, 0.4, (sx * 0.45, -1.2, 3.75), "KitRed", r, verts=4, r2=0.02, smooth=False)
    eyes(r, 0, -1.97, 2.7, 0.2, 0.35)
    for i in range(9):
        a = (i - 4) * 0.32
        x, z = math.sin(a) * 1.6, 2.2 + math.cos(a) * 1.4
        tl = box("Tail", (0.5, 0.5, 1.8), (x * 0.7, 1.7, z), "KitWhite", r, bevel=0.15); tl.rotation_euler.y = a
        blob("Flame", 0.38, (x * 1.15, 1.8, z + math.cos(a) * 0.9 + 0.2), "Flame", r)


def bear():
    r = link(bpy.data.objects.new("Bear", None))
    legs(r, "BearBrown", xs=(-0.8, 0.8), ys=(-0.8, 0.9), h=1.1, w=0.8)
    box("Body", (2.4, 3.2, 2.0), (0, 0.1, 2.1), "BearBrown", r, bevel=0.35)
    box("Head", (1.8, 1.6, 1.6), (0, -1.9, 3.0), "BearBrown", r, bevel=0.35)
    box("Snout", (0.9, 0.7, 0.7), (0, -2.85, 2.7), "BearLight", r, bevel=0.15)
    box("Nose", (0.35, 0.1, 0.25), (0, -3.22, 2.95), "Eye", r)
    for sx in (-1, 1):
        blob("Ear", 0.38, (sx * 0.75, -1.8, 3.95), "BearBrown", r)
    eyes(r, 0, -2.72, 3.35, 0.22, 0.45)


def yutyrannus():
    r = link(bpy.data.objects.new("Yutyrannus", None))
    for sx in (-1, 1):
        box("Thigh", (1.1, 1.6, 2.2), (sx * 0.9, 0.4, 2.3), "YutGreen", r, bevel=0.2)
        box("Shin", (0.7, 0.8, 1.8), (sx * 0.9, 0.7, 0.9), "YutGreen", r, bevel=0.15)
        box("Foot", (1.0, 1.5, 0.4), (sx * 0.9, 0.2, 0.2), "YutGreen", r, bevel=0.1)
        box("Arm", (0.35, 0.9, 0.35), (sx * 0.9, -1.7, 4.0), "YutGreen", r, bevel=0.06)
        box("ArmFeather", (0.15, 0.9, 0.6), (sx * 1.1, -1.6, 3.8), "Feather", r)
    box("Body", (2.4, 3.6, 2.4), (0, -0.3, 3.9), "YutGreen", r, bevel=0.35)
    box("Neck", (1.6, 1.4, 1.8), (0, -1.8, 5.4), "YutGreen", r, bevel=0.3)
    box("Head", (2.0, 2.8, 1.6), (0, -2.6, 6.6), "YutGreen", r, bevel=0.3)
    box("Jaw", (1.7, 2.4, 0.5), (0, -2.9, 5.7), "YutGreen", r, bevel=0.15)
    for i in range(4):
        box("Tooth", (0.18, 0.18, 0.3), (-0.6 + i * 0.4, -4.05, 5.95), "Tooth", r)
    eyes(r, 0, -4.02, 7.0, 0.28, 0.6)
    for i in range(5):
        box("Crest", (0.25, 0.5, 0.6 + 0.15 * (2 - abs(i - 2))), (0, -3.6 + i * 0.5, 7.6), "FeatherRed", r, bevel=0.05)
    for i in range(9):
        box("Fluff", (2.6 - i * 0.12, 0.6, 0.6), (0, -1.6 + i * 0.6, 5.2 - i * 0.12), "Feather", r, bevel=0.12)
    for i in range(5):
        s = 1.8 - i * 0.3
        box("Tail", (s, 1.6, s), (0, 2.0 + i * 1.4, 3.8 - i * 0.5), "YutGreen", r, bevel=0.2)
        box("TailFeather", (s + 0.3, 1.0, 0.3), (0, 2.0 + i * 1.4, 3.8 - i * 0.5 + s / 2), "Feather", r)


def main():
    out = Path(__file__).resolve().parent.parent / "out" / "zoo2_assets"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    import build_power as Pw, build_wish as Wh  # noqa: E401
    K.character(); Pw.F.character_adult(); K.accessories(); Pw.F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    K.car(); K.city_hall(); K.fountain()
    Pw.Hd.shop(); Pw.Hd.props()
    Pw.Wd.stage(); Pw.Wd.podium(); Pw.Wd.living(); Pw.Wd.small_props()
    Pw.Dk.airplane(); Pw.Dk.small()
    Pw.truck(); Pw.scroll()
    Wh.wish_machine(); Wh.coin(); Wh.ice_cream(); Wh.door_slab()
    Z.bunny(); Z.penguin(); Z.panda(); Z.fox(); Z.turtle(); Z.elephant(); Z.gold_dragon()
    Z.habitat(); Z.aquarium(); Z.dino(); Z.mystery_cage(); Z.zoo_gate(); Z.sky_island()
    egypt_cat(); frenchie(); dog(); kitsune(); bear(); yutyrannus()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
