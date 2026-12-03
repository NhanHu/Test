"""'Last Words' kit -> out/words_assets.glb. Hide Day kit (characters, hair, houses, trees, props) plus:
  Stage        speech stage: platform 26 x 12 x 2.2, steps at the front (-Y), backdrop frame (banner slot added in Three.js)
  Podium       wooden lectern with a slanted top and a gooseneck microphone (front faces -Y)
  Arch         wedding arch with flower clusters
  RadioDesk    studio desk with a big microphone, console and an ON AIR light box (OnAir slot)
  Couch, TV    living room (TV screen slot TVScreen, textured in Three.js)
  DinnerTable  long table with plates and cups
  Float        parade float on wheels with a giant flower and balloons
  Book         open picture book (grip at the spine)
  Menu         tall folded diner menu
  Crate        speaker crate / step box
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_forge as F  # noqa: E402
import build_hide as Hd  # noqa: E402

K.PALETTE.update({
    "StageWood": "#B9834F", "StageDark": "#7A5233", "StageSkirt": "#C0392B", "Backdrop": "#2F3E6E", "Frame": "#E8B931",
    "Podium": "#8A5A35", "MicBlack": "#202228", "MicGrille": "#9AA0A8", "Flower1": "#F4A7C0", "Flower2": "#FFFFFF",
    "Vine": "#4F8F3A", "ArchWhite": "#F4F1EA", "Console": "#3A3D44", "OnAir": "#FF3B3B", "Fabric": "#5B7DB1",
    "Cushion": "#6F8FC4", "TVBody": "#1E2026", "TVScreen": "#000000", "Cloth": "#F4EFE6", "Plate": "#FFFFFF",
    "Cup": "#E5533D", "FloatBase": "#3D7BF0", "FloatTrim": "#F2C230", "Petal": "#FF7FAF", "Balloon1": "#E5333D",
    "Balloon2": "#F2C230", "Balloon3": "#47B26B", "Page": "#FFF8E6", "BookCover": "#2F5D8A", "MenuRed": "#C0392B",
    "Wheel": "#2A2B30", "Crate": "#B98A52",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def stage():
    r = link(bpy.data.objects.new("Stage", None))
    box("STop", (26, 12, 0.4), (0, 0, 2.0), "StageWood", r, bevel=0.05)
    box("SBody", (25.6, 11.6, 1.8), (0, 0, 0.9), "StageDark", r)
    box("SSkirt", (25.8, 0.2, 1.7), (0, -5.95, 0.95), "StageSkirt", r)
    for i in range(12):
        box(f"SPlank{i}", (0.06, 11.8, 0.02), (-12 + i * 2.2, 0, 2.21), "StageDark", r)
    for k in range(3):
        box(f"SStep{k}", (5, 1.0, 0.7 * (k + 1)), (0, -6.5 - (2 - k) * 1.0, 0.35 * (k + 1)), "StageWood", r, bevel=0.03)
    box("SBack", (24, 0.6, 12), (0, 5.6, 8.2), "Backdrop", r)
    box("SFrameT", (24.6, 0.8, 0.6), (0, 5.4, 14.3), "Frame", r, bevel=0.06)
    for x in (-12.1, 12.1):
        box(f"SFrameS{x}", (0.6, 0.8, 12.4), (x, 5.4, 8.2), "Frame", r, bevel=0.06)
        cyl(f"SSpeaker{x}", 1.1, 3.2, (x * 1.12, -2, 3.8), "MicBlack", r, verts=16)
        box(f"SSpkBox{x}", (2.6, 2.2, 4.0), (x * 1.12, -2, 4.2), "MicBlack", r, bevel=0.1)
        cyl(f"SCone{x}", 0.8, 0.1, (x * 1.12, -3.12, 4.6), "MicGrille", r, axis="Y", verts=20)
    return r


def podium():
    r = link(bpy.data.objects.new("Podium", None))
    box("PBody", (2.8, 1.8, 3.4), (0, 0, 1.7), "Podium", r, bevel=0.08)
    top = box("PTop", (3.2, 2.2, 0.25), (0, 0, 3.55), "StageDark", r, bevel=0.05)
    top.rotation_euler[0] = -0.25
    box("PPanel", (2.2, 0.1, 2.2), (0, -0.92, 1.8), "Frame", r, bevel=0.04)
    cyl("PNeck", 0.06, 1.3, (0, -0.4, 4.2), "MicBlack", r, verts=8)
    o = cyl("PMicHead", 0.2, 0.5, (0, -0.65, 4.9), "MicGrille", r, verts=12)
    o.rotation_euler[0] = 1.0
    return r


def arch():
    r = link(bpy.data.objects.new("Arch", None))
    for x in (-3.4, 3.4):
        box(f"APost{x}", (0.5, 0.5, 7.5), (x, 0, 3.75), "ArchWhite", r, bevel=0.06)
    box("ATop", (7.6, 0.6, 0.5), (0, 0, 7.7), "ArchWhite", r, bevel=0.06)
    import random
    rng = random.Random(7)
    for i in range(26):
        x = -3.6 + i * 0.29
        z = 7.6 + rng.uniform(-0.3, 0.5)
        blob(f"AFl{i}", rng.uniform(0.35, 0.6), (x, rng.uniform(-0.4, 0.4), z), "Flower1" if i % 3 else "Flower2", r, subd=1)
        if i % 4 == 0:
            for side in (-3.4, 3.4):
                blob(f"AFs{i}{side}", 0.4, (side + rng.uniform(-0.2, 0.2), -0.3, 1.0 + i * 0.25), "Flower1" if i % 8 else "Vine", r, subd=1)
    return r


def radio_desk():
    r = link(bpy.data.objects.new("RadioDesk", None))
    box("RDTop", (7, 3, 0.3), (0, 0, 3.0), "Console", r, bevel=0.05)
    box("RDBody", (6.8, 2.8, 2.8), (0, 0.1, 1.45), "Console", r)
    box("RDBoard", (3.6, 1.4, 0.4), (0.8, 0.2, 3.35), "MicBlack", r, bevel=0.04)
    for i in range(8):
        box(f"RDFader{i}", (0.15, 0.5, 0.1), (-0.6 + i * 0.4, 0.2, 3.6), "MicGrille", r)
    cyl("RDArm", 0.06, 2.0, (-2.4, 0.4, 4.0), "MicBlack", r, verts=8)
    o = cyl("RDMic", 0.32, 1.0, (-2.4, -0.3, 4.9), "MicGrille", r, verts=14)
    o.rotation_euler[0] = 1.2
    box("RDOnAirBox", (2.8, 0.4, 1.1), (0, 1.6, 6.8), "MicBlack", r, bevel=0.05)
    box("RDOnAir", (2.5, 0.1, 0.8), (0, 1.38, 6.8), "OnAir", r)
    return r


def living():
    r = link(bpy.data.objects.new("Couch", None))
    box("CoSeat", (7, 3, 1.4), (0, 0, 1.2), "Fabric", r, bevel=0.15)
    box("CoBack", (7, 1.0, 2.6), (0, 1.3, 2.4), "Fabric", r, bevel=0.2)
    for x in (-3.7, 3.7):
        box(f"CoArm{x}", (0.8, 3, 2.2), (x, 0, 1.6), "Fabric", r, bevel=0.2)
    for x in (-1.7, 1.7):
        box(f"CoCush{x}", (3.2, 2.6, 0.5), (x, -0.1, 2.1), "Cushion", r, bevel=0.15)
    r = link(bpy.data.objects.new("TV", None))
    box("TVStand", (6, 2, 2.2), (0, 0, 1.1), "StageDark", r, bevel=0.05)
    box("TVBody", (6.4, 0.4, 3.8), (0, 0.1, 4.3), "TVBody", r, bevel=0.06)
    box("TVScreen", (5.9, 0.05, 3.3), (0, -0.12, 4.3), "TVScreen", r)


def dinner_table():
    r = link(bpy.data.objects.new("DinnerTable", None))
    box("DTTop", (9, 4, 0.3), (0, 0, 3.0), "Desk", r, bevel=0.05)
    box("DTCloth", (9.2, 4.2, 0.05), (0, 0, 3.17), "Cloth", r)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"DTLeg{sx}{sy}", (0.35, 0.35, 2.9), (sx * 4.1, sy * 1.6, 1.45), "Desk", r)
    for i, (x, y) in enumerate([(-2.8, -1.1), (0, -1.1), (2.8, -1.1), (-2.8, 1.1), (0, 1.1), (2.8, 1.1)]):
        cyl(f"DTPlate{i}", 0.6, 0.08, (x, y, 3.24), "Plate", r, verts=20)
        cyl(f"DTCup{i}", 0.2, 0.5, (x + 0.8, y * 0.7, 3.45), "Cup", r, verts=10)


def parade_float():
    r = link(bpy.data.objects.new("Float", None))
    box("FBase", (10, 5, 2.0), (0, 0, 1.6), "FloatBase", r, bevel=0.15)
    box("FTrim", (10.2, 5.2, 0.35), (0, 0, 2.7), "FloatTrim", r, bevel=0.08)
    for x in (-3.5, 3.5):
        for y in (-2.4, 2.4):
            cyl(f"FWheel{x}{y}", 0.8, 0.5, (x, y, 0.8), "Wheel", r, axis="X", verts=16)
    cyl("FStem", 0.2, 5.0, (3.2, 1.2, 5.3), "Vine", r, verts=8)
    blob("FCenter", 1.0, (3.2, 1.2, 8.0), "Balloon2", r, subd=2)
    for i in range(8):
        import math
        a = i / 8 * math.tau
        blob(f"FPetal{i}", 0.9, (3.2 + math.cos(a) * 1.5, 1.2, 8.0 + math.sin(a) * 1.5), "Petal", r, scale=(1, 0.4, 1), subd=1)
    for i, (x, col) in enumerate([(-4, "Balloon1"), (-3, "Balloon2"), (-2, "Balloon3")]):
        cyl(f"FStr{i}", 0.02, 4.0, (x, -1.5, 5.0), "Cloth", r, verts=4)
        blob(f"FBal{i}", 0.8, (x, -1.5, 7.4), col, r, scale=(1, 1, 1.2), subd=2)


def small_props():
    r = link(bpy.data.objects.new("Book", None))  # grip at origin, pages face -Y (towards the reader's face in Three.js after hold())
    box("BkL", (0.9, 0.06, 1.2), (-0.47, 0, 0.6), "BookCover", r, bevel=0.02)
    box("BkR", (0.9, 0.06, 1.2), (0.47, 0, 0.6), "BookCover", r, bevel=0.02)
    box("BkPL", (0.85, 0.08, 1.12), (-0.45, -0.05, 0.6), "Page", r)
    box("BkPR", (0.85, 0.08, 1.12), (0.45, -0.05, 0.6), "Page", r)
    r = link(bpy.data.objects.new("Menu", None))
    box("MnL", (0.9, 0.05, 1.5), (-0.46, 0, 0.75), "MenuRed", r, bevel=0.02)
    box("MnR", (0.9, 0.05, 1.5), (0.46, 0, 0.75), "MenuRed", r, bevel=0.02)
    box("MnP", (1.7, 0.07, 1.35), (0, -0.04, 0.75), "Page", r)
    r = link(bpy.data.objects.new("Crate", None))
    box("CrBody", (2.4, 2.4, 1.6), (0, 0, 0.8), "Crate", r, bevel=0.05)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "out" / "words_assets")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    K.character(); F.character_adult(); K.accessories(); F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    Hd.shop(); Hd.props()
    stage(); podium(); arch(); radio_desk(); living(); dinner_table(); parade_float(); small_props()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
