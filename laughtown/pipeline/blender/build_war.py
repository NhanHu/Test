"""'Three Kingdoms' kit -> out/war_assets.glb. The Zoo kit plus:
  Castle      keep + 4 towers + crenellations + gate; recolour slots CastleWall, CastleRoof, CastleBanner
  Soldier     small blocky soldier (tunic slot Tunic, helmet, spear, shield) ~3.2 tall, front -Y
  KShield     big heater shield (slot Tunic for the face) for the forge close-up
  Anvil       anvil on a stump + forge brazier
  Catapult    wooden catapult on wheels; arm is child CatapultArm (pivot at axle)
  Tumbleweed  scraggly brown ball
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_zoo as Z  # noqa: E402

K.PALETTE.update({
    "CastleWall": "#B9B2A6", "CastleRoof": "#C0392B", "CastleBanner": "#E53935", "CastleDark": "#6E675C", "GateWood": "#5A3A22",
    "Tunic": "#E53935", "Helmet": "#B8C0C8", "SoldierSkin": "#F2C49B", "Spear": "#7A5230", "SpearTip": "#D8DEE4",
    "AnvilIron": "#3A3D44", "Stump": "#7A5230", "Ember": "#FF7A2A", "Wood": "#9A6A3A", "WoodDark": "#6A4422", "Rope": "#C9A66B",
    "Weed": "#9A7A48",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def castle():
    r = link(bpy.data.objects.new("Castle", None))
    box("Keep", (14, 12, 16), (0, 2, 8), "CastleWall", r, bevel=0.2)
    for i in range(7):
        box("KeepMerlon", (1.4, 1.4, 1.4), (-6.3 + i * 2.1, -4.0, 16.7), "CastleWall", r, bevel=0.06)
    cyl("KeepRoof", 7.0, 6.0, (0, 2, 19.0), "CastleRoof", r, verts=4, r2=0.2, smooth=False)
    for (x, y) in ((-11, -8), (11, -8), (-11, 10), (11, 10)):
        cyl("Tower", 3.2, 20, (x, y, 10), "CastleWall", r, verts=12)
        for k in range(8):
            a = k / 8 * math.tau
            box("TMerlon", (1.0, 1.0, 1.2), (x + math.cos(a) * 2.9, y + math.sin(a) * 2.9, 20.6), "CastleWall", r, bevel=0.05)
        cyl("TRoof", 3.8, 6.5, (x, y, 23.6), "CastleRoof", r, verts=12, r2=0.1)
        cyl("Pole", 0.12, 3.0, (x, y, 28.2), "Metal", r, verts=6)
        box("Banner", (2.0, 0.1, 1.3), (x + 1.05, y, 29.0), "CastleBanner", r)
    for (cx, cy, sx, sy) in ((0, -8, 19, 2), (-11, 1, 2, 16), (11, 1, 2, 16), (0, 10, 19, 2)):
        box("Wall", (sx, sy, 9), (cx, cy, 4.5), "CastleWall", r, bevel=0.1)
    for i in range(9):
        box("WMerlon", (1.2, 2.2, 1.2), (-8 + i * 2.0, -8, 9.6), "CastleWall", r, bevel=0.05)
    box("Gate", (5.0, 0.6, 6.5), (0, -9.05, 3.25), "GateWood", r, bevel=0.1)
    box("GateArch", (6.4, 0.7, 1.0), (0, -9.1, 6.9), "CastleDark", r, bevel=0.1)
    for sx in (-1, 1):
        box("WallBanner", (2.2, 0.12, 4.0), (sx * 5.0, -9.15, 6.0), "CastleBanner", r)
        box("Win", (1.2, 0.2, 2.0), (sx * 3.6, -4.05, 12.5), "CastleDark", r)


def soldier():
    r = link(bpy.data.objects.new("Soldier", None))
    for x in (-0.32, 0.32):
        box("Leg", (0.5, 0.55, 1.1), (x, 0, 0.55), "PengBlack", r, bevel=0.05)
    box("Body", (1.4, 0.9, 1.4), (0, 0, 1.8), "Tunic", r, bevel=0.1)
    box("Belt", (1.45, 0.95, 0.2), (0, 0, 1.2), "Stump", r)
    box("Head", (1.0, 0.95, 0.95), (0, 0, 3.0), "SoldierSkin", r, bevel=0.12)
    box("EyeL", (0.14, 0.05, 0.2), (-0.22, -0.48, 3.05), "Eye", r)
    box("EyeR", (0.14, 0.05, 0.2), (0.22, -0.48, 3.05), "Eye", r)
    box("Helmet", (1.12, 1.07, 0.5), (0, 0, 3.5), "Helmet", r, bevel=0.12)
    box("Nasal", (0.12, 0.08, 0.5), (0, -0.55, 3.2), "Helmet", r)
    for sx in (-1, 1):
        box("Arm", (0.4, 0.45, 1.2), (sx * 0.9, -0.1, 1.85), "Tunic", r, bevel=0.05)
    cyl("Spear", 0.08, 4.4, (0.95, -0.35, 2.4), "Spear", r, verts=6)
    cyl("Tip", 0.18, 0.6, (0.95, -0.35, 4.9), "SpearTip", r, verts=4, r2=0.01, smooth=False)
    box("Shield", (0.15, 1.1, 1.3), (-1.15, -0.15, 1.9), "Tunic", r, bevel=0.06)
    box("ShieldBoss", (0.2, 0.35, 0.35), (-1.25, -0.15, 1.9), "Helmet", r, bevel=0.05)


def kshield():
    r = link(bpy.data.objects.new("KShield", None))
    box("Face", (2.4, 0.3, 2.2), (0, 0, 1.6), "Tunic", r, bevel=0.15)
    cyl("Point", 1.25, 1.4, (0, 0, 0.3), "Tunic", r, verts=4, r2=0.02, axis="Z", smooth=False)
    box("Rim", (2.6, 0.2, 0.25), (0, -0.05, 2.75), "Gold", r, bevel=0.05)
    box("Cross", (0.35, 0.36, 2.0), (0, -0.05, 1.5), "Gold", r)
    box("CrossH", (1.8, 0.36, 0.35), (0, -0.05, 1.9), "Gold", r)


def anvil():
    r = link(bpy.data.objects.new("Anvil", None))
    cyl("Stump", 1.2, 1.6, (0, 0, 0.8), "Stump", r, verts=10)
    box("Foot", (1.6, 1.0, 0.5), (0, 0, 1.85), "AnvilIron", r, bevel=0.05)
    box("Waist", (0.9, 0.7, 0.6), (0, 0, 2.4), "AnvilIron", r, bevel=0.05)
    box("Top", (2.6, 1.0, 0.6), (0.2, 0, 2.95), "AnvilIron", r, bevel=0.06)
    cyl("Horn", 0.45, 1.2, (-1.65, 0, 2.95), "AnvilIron", r, verts=8, r2=0.05, axis="X")
    cyl("Brazier", 1.3, 1.4, (3.5, 1.2, 0.7), "AnvilIron", r, verts=10, r2=1.0)
    blob("Coals", 1.1, (3.5, 1.2, 1.5), "Ember", r, scale=(1, 1, 0.35))


def catapult():
    r = link(bpy.data.objects.new("Catapult", None))
    for sx in (-1, 1):
        box("Rail", (0.5, 7.0, 0.6), (sx * 1.6, 0, 1.5), "Wood", r, bevel=0.06)
        for y in (-2.6, 2.6):
            cyl("Wheel", 1.1, 0.4, (sx * 2.05, y, 1.1), "WoodDark", r, axis="X", verts=12)
        box("Upright", (0.5, 0.5, 3.6), (sx * 1.6, 0.4, 3.3), "Wood", r, bevel=0.05)
    box("Cross", (3.7, 0.5, 0.5), (0, -2.8, 1.5), "Wood", r)
    box("Cross2", (3.7, 0.5, 0.5), (0, 2.8, 1.5), "Wood", r)
    box("Stop", (3.7, 0.6, 0.6), (0, 0.4, 4.9), "WoodDark", r)
    arm = link(bpy.data.objects.new("CatapultArm", None), r, (0, 0.6, 2.4))
    box("Arm", (0.5, 7.0, 0.5), (0, -2.2, 2.6), "WoodDark", arm, bevel=0.05)
    box("Bucket", (1.6, 1.4, 0.7), (0, -5.6, 2.9), "Wood", arm, bevel=0.08)
    blob("Boulder", 0.75, (0, -5.6, 3.6), "Rock", arm)
    box("Counter", (1.6, 1.2, 1.4), (0, 1.2, 2.2), "AnvilIron", arm, bevel=0.1)


def tumbleweed():
    r = link(bpy.data.objects.new("Tumbleweed", None))
    for i in range(7):
        a = i * 0.9
        blob("Twig", 0.75, (math.cos(a) * 0.35, math.sin(a * 1.3) * 0.35, 0.9 + math.sin(a) * 0.3), "Weed", r, scale=(1, 0.8, 0.9))


def main():
    out = Path(__file__).resolve().parent.parent / "out" / "war_assets"
    real_export = bpy.ops.export_scene.gltf
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    # build the zoo kit content without exporting it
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
    castle(); soldier(); kshield(); anvil(); catapult(); tumbleweed()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    real_export(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
